"""Any OpenAI-compatible chat endpoint: Cerebras, Groq, Gemini, OpenRouter, LM Studio...

One class instead of one per vendor: they all speak the same protocol, only the
base URL, model id and key differ.
"""
from __future__ import annotations

from collections.abc import AsyncIterator

from .base import Msg

PRESETS = {
    "cerebras": ("https://api.cerebras.ai/v1", "gpt-oss-120b", "CEREBRAS_API_KEY"),
    "groq": ("https://api.groq.com/openai/v1", "llama-3.3-70b-versatile", "GROQ_API_KEY"),
    "gemini": ("https://generativelanguage.googleapis.com/v1beta/openai/", "gemini-2.5-flash",
               "GEMINI_API_KEY"),
    "openrouter": ("https://openrouter.ai/api/v1", "meta-llama/llama-3.3-70b-instruct",
                   "OPENROUTER_API_KEY"),
}


class OpenAICompatProvider:
    def __init__(self, name: str, base_url: str, model: str, api_key: str):
        from openai import AsyncOpenAI  # optional dependency

        if not api_key:
            raise RuntimeError(f"{name}: API key is empty")
        self.name, self.model = name, model
        self.client = AsyncOpenAI(api_key=api_key, base_url=base_url, timeout=60, max_retries=0)

    @classmethod
    def preset(cls, name: str, api_key: str, model: str | None = None) -> OpenAICompatProvider:
        base_url, default_model, _ = PRESETS[name]
        return cls(name, base_url, model or default_model, api_key)

    async def chat(self, messages: list[Msg], system: str | None = None) -> AsyncIterator[str]:
        msgs: list[dict] = [{"role": "system", "content": system}] if system else []
        msgs.extend(messages)
        stream = await self.client.chat.completions.create(model=self.model, messages=msgs, stream=True)
        async for event in stream:
            if event.choices and event.choices[0].delta.content:
                yield event.choices[0].delta.content
