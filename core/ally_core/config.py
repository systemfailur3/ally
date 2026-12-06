"""Runtime settings, read from environment variables (see .env.example)."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path


def _default_home() -> Path:
    return Path(os.environ.get("ALLY_HOME", Path.home() / ".ally"))


@dataclass
class Settings:
    host: str = "127.0.0.1"
    port: int = 8765
    home: Path = field(default_factory=_default_home)
    # Origins allowed to talk to the core: the Vite dev server and the packaged Electron app.
    allowed_origins: tuple[str, ...] = ("http://localhost:5173", "http://127.0.0.1:5173", "file://")
    default_provider: str = "auto"
    voice_enabled: bool = True
    tts_voice: str = "en-US-AriaNeural"

    @classmethod
    def from_env(cls) -> Settings:
        s = cls()
        s.port = int(os.environ.get("ALLY_PORT", s.port))
        extra = os.environ.get("ALLY_ALLOWED_ORIGINS")
        if extra:
            s.allowed_origins = tuple(o.strip() for o in extra.split(",") if o.strip())
        s.default_provider = os.environ.get("ALLY_PROVIDER", s.default_provider)
        s.voice_enabled = os.environ.get("ALLY_VOICE", "1") != "0"
        s.tts_voice = os.environ.get("ALLY_TTS_VOICE", s.tts_voice)
        return s
