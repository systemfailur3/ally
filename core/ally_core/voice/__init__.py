"""Speech in and out. Every dependency here is optional and imported lazily."""
from .recorder import MicRecorder
from .stt import WhisperSTT
from .tts import VOICE_CATALOG, EdgeTTS

__all__ = ["MicRecorder", "WhisperSTT", "EdgeTTS", "VOICE_CATALOG"]
