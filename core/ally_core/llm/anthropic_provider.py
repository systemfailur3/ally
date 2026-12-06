"""Anthropic models through the official SDK (streaming)."""
from __future__ import annotations

import os
from collections.abc import AsyncIterator

from .base import Msg


class AnthropicProvider:
    name = "anthropic"

    def __init__(self, model: str | None = None, api_key: str | None = None):
        from anthropic import AsyncAnthropic  # optional dependency

        key = api_key or os.environ.get("ANTHROPIC_API_KEY")
        if not key:
            raise RuntimeError("ANTHROPIC_API_KEY is not set")
        self.model = model or os.environ.get("ALLY_ANTHROPIC_MODEL", "claude-haiku-4-5")
        self.client = AsyncAnthropic(api_key=key)

    async def chat(self, messages: list[Msg], system: str | None = None) -> AsyncIterator[str]:
        kwargs: dict = {"model": self.model, "max_tokens": 2048, "messages": list(messages)}
        if system:
            kwargs["system"] = system
        async with self.client.messages.stream(**kwargs) as stream:
            async for text in stream.text_stream:
                if text:
                    yield text
