"""Pick a model for each message, and fall back when one fails.

Routing is deliberately boring: a cheap heuristic decides whether a message is
"complex" (code, long or analytical) and that decides the order in which tiers are
tried. The interesting part is failover:

* A provider that fails before sending its first chunk is skipped and the next one
  is tried. The user only sees a short delay.
* A provider that failed is put on cooldown, so the next messages do not wait for
  the same timeout again.
* A provider that fails halfway through an answer is not silently replaced: the
  partial answer is already on screen, so the error is reported instead.
"""
from __future__ import annotations

import logging
import re
import time
from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass, field

from .base import LLMProvider, Msg

log = logging.getLogger("ally.llm.router")

TIERS = ("strong", "fast", "local")

_CODE = re.compile(r"```|\b(def|class|function|import|select|sql|regex|traceback|stack trace)\b", re.I)
_DEEP = re.compile(
    r"\b(explain why|explain how|compare|trade-?offs?|design|architecture|analy[sz]e|prove|"
    r"объясни|сравни|архитектур|проанализ|спроектируй|поясни|порівняй|vergleiche|erkläre)", re.I)


def classify(history: list[Msg]) -> str:
    """'complex' or 'simple', from the last user message and recent context length."""
    last = history[-1]["content"] if history else ""
    recent = sum(len(m["content"]) for m in history[-4:])
    if _CODE.search(last) or _DEEP.search(last) or len(last) > 220 or recent > 800:
        return "complex"
    return "simple"


class AllProvidersFailed(RuntimeError):
    def __init__(self, attempts: list[tuple[str, str]]):
        self.attempts = attempts
        detail = "; ".join(f"{name}: {err}" for name, err in attempts) or "no providers configured"
        super().__init__(f"all providers failed ({detail})")


@dataclass
class _Health:
    failures: int = 0
    cooldown_until: float = 0.0
    ttft: float | None = None  # smoothed time to first token, seconds


@dataclass
class Route:
    provider: str
    reason: str
    tried: list[tuple[str, str]] = field(default_factory=list)


class LLMRouter:
    def __init__(
        self,
        providers: dict[str, tuple[LLMProvider, str]],
        cooldown: float = 60.0,
        clock: Callable[[], float] = time.monotonic,
    ):
        """`providers` maps a name to (provider, tier); tier is strong, fast or local."""
        for name, (_, tier) in providers.items():
            if tier not in TIERS:
                raise ValueError(f"{name}: unknown tier {tier!r}")
        self.providers = dict(providers)
        self.cooldown = cooldown
        self._clock = clock
        self._health: dict[str, _Health] = {n: _Health() for n in providers}

    def add(self, name: str, provider: LLMProvider, tier: str) -> None:
        if tier not in TIERS:
            raise ValueError(f"unknown tier {tier!r}")
        self.providers[name] = (provider, tier)
        self._health[name] = _Health()

    def names(self) -> list[str]:
        return list(self.providers)

    def status(self) -> dict[str, dict]:
        now = self._clock()
        return {
            n: {
                "tier": self.providers[n][1],
                "model": self.providers[n][0].model,
                "available": h.cooldown_until <= now,
                "ttft_ms": round(h.ttft * 1000) if h.ttft is not None else None,
            }
            for n, h in self._health.items()
        }

    def plan(self, history: list[Msg], preferred: str | None = None) -> tuple[list[str], str]:
        """Order in which providers will be tried, and why."""
        kind = classify(history)
        tier_order = ("strong", "fast", "local") if kind == "complex" else ("fast", "strong", "local")
        now = self._clock()

        def key(name: str):
            h = self._health[name]
            cooling = h.cooldown_until > now
            return (cooling, tier_order.index(self.providers[name][1]), h.ttft or 0.0)

        order = sorted(self.providers, key=key)
        reason = f"{kind} message"
        if preferred and preferred != "auto" and preferred in self.providers:
            order.remove(preferred)
            order.insert(0, preferred)
            reason = "chosen by user"
        return order, reason

    async def stream(
        self, history: list[Msg], system: str | None = None, preferred: str | None = None,
        on_route: Callable[[Route], object] | None = None,
    ) -> AsyncIterator[str]:
        order, reason = self.plan(history, preferred)
        tried: list[tuple[str, str]] = []
        for name in order:
            provider, _ = self.providers[name]
            health = self._health[name]
            started = self._clock()
            first = True
            try:
                async for chunk in provider.chat(history, system=system):
                    if first:
                        first = False
                        self._record_success(health, self._clock() - started)
                        if on_route:
                            on_route(Route(name, reason, list(tried)))
                    yield chunk
                if first:  # finished without a single chunk: treat as a failure
                    raise RuntimeError("empty response")
                return
            except Exception as exc:
                if not first:
                    raise  # partial answer already shown; do not stitch another model onto it
                self._record_failure(health)
                tried.append((name, str(exc) or type(exc).__name__))
                log.warning("provider %s failed before first token: %s", name, exc)
        raise AllProvidersFailed(tried)

    def _record_success(self, h: _Health, ttft: float) -> None:
        h.failures = 0
        h.cooldown_until = 0.0
        h.ttft = ttft if h.ttft is None else 0.7 * h.ttft + 0.3 * ttft

    def _record_failure(self, h: _Health) -> None:
        h.failures += 1
        # 60s, 120s, 240s ... capped at 10 minutes
        h.cooldown_until = self._clock() + min(self.cooldown * 2 ** (h.failures - 1), 600)
