"""Offline provider for the demo mode and for tests. Needs no model and no key."""
from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator

from .base import Msg

DEMO_REPLIES = {
    "remember": "Got it. I'll keep that in mind.",
    "hello": "Hi! I'm Ally. Ask me something, or hold the mic button and talk.",
}


class ScriptedProvider:
    """Answers from a small table and streams the reply word by word."""

    def __init__(self, name: str = "demo", model: str = "scripted", delay: float = 0.02,
                 fail: bool = False):
        self.name, self.model, self.delay, self.fail = name, model, delay, fail

    async def chat(self, messages: list[Msg], system: str | None = None) -> AsyncIterator[str]:
        if self.fail:
            raise ConnectionError(f"{self.name} is unreachable")
        last = messages[-1]["content"].lower() if messages else ""
        reply = next((r for k, r in DEMO_REPLIES.items() if k in last), None)
        if reply is None:
            facts = [ln[2:] for ln in (system or "").splitlines() if ln.startswith("- ")]
            reply = (f"(demo mode) I would answer this with a real model. "
                     f"Things I know about you: {', '.join(facts)}." if facts else
                     "(demo mode) Connect Ollama or add an API key in Settings for real answers.")
        for word in reply.split(" "):
            await asyncio.sleep(self.delay)
            yield word + " "
