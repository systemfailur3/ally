"""The whole contract a model provider has to meet."""
from __future__ import annotations

from collections.abc import AsyncIterator
from typing import Literal, Protocol, TypedDict, runtime_checkable

Role = Literal["user", "assistant", "system"]


class Msg(TypedDict):
    role: Role
    content: str


@runtime_checkable
class LLMProvider(Protocol):
    name: str
    model: str

    def chat(self, messages: list[Msg], system: str | None = None) -> AsyncIterator[str]:
        """Yield the assistant's reply as text chunks while they arrive."""
        ...
