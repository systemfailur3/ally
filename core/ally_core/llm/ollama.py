"""Local models through Ollama's streaming /api/chat."""
from __future__ import annotations

import json
import logging
from collections.abc import AsyncIterator

import httpx

from .base import Msg

log = logging.getLogger("ally.llm.ollama")


class OllamaProvider:
    name = "ollama"

    def __init__(self, model: str = "qwen2.5:14b", base_url: str = "http://127.0.0.1:11434"):
        self.model = model
        self.base_url = base_url.rstrip("/")

    async def chat(self, messages: list[Msg], system: str | None = None) -> AsyncIterator[str]:
        msgs: list[dict] = [{"role": "system", "content": system}] if system else []
        msgs.extend(messages)
        payload = {"model": self.model, "messages": msgs, "stream": True,
                   "options": {"temperature": 0.7, "num_ctx": 8192}}
        timeout = httpx.Timeout(connect=3.0, read=120.0, write=10.0, pool=10.0)
        async with httpx.AsyncClient(timeout=timeout) as client:
            async with client.stream("POST", f"{self.base_url}/api/chat", json=payload) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if not line:
                        continue
                    try:
                        chunk = json.loads(line)
                    except json.JSONDecodeError:
                        log.warning("bad chunk: %r", line[:80])
                        continue
                    text = chunk.get("message", {}).get("content", "")
                    if text:
                        yield text
                    if chunk.get("done"):
                        break
