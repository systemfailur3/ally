"""Start the core:  python -m ally_core  [--demo]"""
from __future__ import annotations

import argparse
import logging
import os
import tempfile
from pathlib import Path

from . import secrets
from .config import Settings
from .llm import LLMRouter
from .llm.ollama import OllamaProvider
from .llm.scripted import ScriptedProvider
from .memory import KeywordStore, open_store
from .security import load_or_create_token
from .server import Voice, create_app

log = logging.getLogger("ally.core")


def provider_factory(name: str, key: str):
    """Build a provider from a key typed into Settings. Returns (provider, tier)."""
    if name == "anthropic":
        from .llm.anthropic_provider import AnthropicProvider

        return AnthropicProvider(api_key=key), "strong"
    from .llm.openai_compat import PRESETS, OpenAICompatProvider

    if name not in PRESETS:
        raise ValueError(f"unsupported provider {name!r}")
    return OpenAICompatProvider.preset(name, key), "fast" if name in ("cerebras", "groq") else "strong"


ENV_KEYS = {"anthropic": "ANTHROPIC_API_KEY", "cerebras": "CEREBRAS_API_KEY",
            "groq": "GROQ_API_KEY", "gemini": "GEMINI_API_KEY", "openrouter": "OPENROUTER_API_KEY"}


def build_router() -> LLMRouter:
    router = LLMRouter({"ollama": (OllamaProvider(os.environ.get("ALLY_OLLAMA_MODEL", "qwen2.5:14b")), "local")})
    keys = secrets.load(list(ENV_KEYS))  # saved earlier through Settings
    keys.update({n: os.environ[v] for n, v in ENV_KEYS.items() if os.environ.get(v)})
    for name, key in keys.items():
        try:
            router.add(name, *provider_factory(name, key))
        except Exception as exc:  # SDK not installed, bad key format...
            log.warning("%s disabled: %s", name, exc)
    return router


def build_voice(settings: Settings) -> Voice:
    if not settings.voice_enabled:
        return Voice()
    voice = Voice()
    try:
        import edge_tts  # noqa: F401

        from .voice import VOICE_CATALOG, EdgeTTS

        voice.tts, voice.catalog = EdgeTTS(settings.tts_voice), VOICE_CATALOG
    except ImportError:
        log.info("edge-tts not installed: no speech output")
    try:
        import faster_whisper  # noqa: F401
        import sounddevice  # noqa: F401

        from .voice import MicRecorder, WhisperSTT

        voice.stt, voice.recorder = WhisperSTT(), MicRecorder()
    except (ImportError, OSError):
        log.info("faster-whisper or sounddevice missing: no speech input")
    return voice


def main() -> None:
    import uvicorn

    p = argparse.ArgumentParser(prog="ally_core")
    p.add_argument("--demo", action="store_true",
                   help="no models needed: a scripted 'cloud' model that is down, a scripted local one, "
                        "throwaway memory with a few sample facts")
    args = p.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

    settings = Settings.from_env()
    if args.demo:
        settings.home = Path(tempfile.mkdtemp(prefix="ally-demo-"))
        # the cloud model is scripted to be unreachable, so the failover is visible
        router = LLMRouter({
            "cloud-demo": (ScriptedProvider("cloud-demo", model="scripted", fail=True), "strong"),
            "local-demo": (ScriptedProvider("local-demo", model="scripted"), "local"),
        })
        memory, voice = KeywordStore(settings.home / "memory.json"), Voice()
        for text, kind in [("works in application support", "fact"), ("prefers short answers", "pref"),
                           ("is learning German, level B1", "project")]:
            memory.add(text, kind=kind, meta={"source": "demo"})
    else:
        router, memory, voice = build_router(), open_store(settings.home), build_voice(settings)

    token = load_or_create_token(settings.home)
    log.info("token file: %s", settings.home / "token")
    app = create_app(settings, router, memory, token, voice, provider_factory,
                     on_key_saved=None if args.demo else secrets.save)
    uvicorn.run(app, host=settings.host, port=settings.port, log_level="info")


if __name__ == "__main__":
    main()
