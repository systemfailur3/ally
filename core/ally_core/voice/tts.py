"""Text-to-speech with edge-tts."""
from __future__ import annotations

VOICE_CATALOG = {
    "en": [("en-US-AriaNeural", "Aria"), ("en-US-GuyNeural", "Guy"), ("en-GB-SoniaNeural", "Sonia")],
    "de": [("de-AT-IngridNeural", "Ingrid (AT)"), ("de-DE-ConradNeural", "Conrad")],
    "uk": [("uk-UA-PolinaNeural", "Polina"), ("uk-UA-OstapNeural", "Ostap")],
    "ru": [("ru-RU-SvetlanaNeural", "Svetlana"), ("ru-RU-DmitryNeural", "Dmitry")],
}
KNOWN_VOICES = {v for voices in VOICE_CATALOG.values() for v, _ in voices}


class EdgeTTS:
    def __init__(self, voice: str = "en-US-AriaNeural", rate: str = "+0%"):
        self.voice, self.rate = voice, rate

    def set_voice(self, voice: str) -> None:
        if voice not in KNOWN_VOICES:
            raise ValueError(f"unknown voice {voice!r}")
        self.voice = voice

    async def synthesize(self, text: str, voice: str | None = None) -> bytes:
        import edge_tts

        chunks = []
        async for chunk in edge_tts.Communicate(text, voice or self.voice, rate=self.rate).stream():
            if chunk["type"] == "audio":
                chunks.append(chunk["data"])
        return b"".join(chunks)
