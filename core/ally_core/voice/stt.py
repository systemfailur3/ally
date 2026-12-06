"""Speech-to-text with faster-whisper: lazy load, CUDA first, CPU fallback."""
from __future__ import annotations

import logging

import numpy as np

log = logging.getLogger("ally.voice.stt")


class WhisperSTT:
    def __init__(self, model_size: str = "small", device: str = "auto"):
        self.model_size = model_size
        self.device = device
        self._model = None

    def ensure_loaded(self) -> None:
        if self._model is not None:
            return
        from faster_whisper import WhisperModel

        errors = []
        if self.device in ("auto", "cuda"):
            try:
                self._model = WhisperModel(self.model_size, device="cuda", compute_type="float16")
                return
            except Exception as exc:  # no GPU, no CUDA libs, out of VRAM...
                errors.append(f"cuda: {exc}")
        try:
            self._model = WhisperModel(self.model_size, device="cpu", compute_type="int8")
        except Exception as exc:
            errors.append(f"cpu: {exc}")
            raise RuntimeError("could not load whisper: " + "; ".join(errors)) from exc

    def transcribe(self, audio: np.ndarray, sample_rate: int = 16000,
                   language: str | None = None) -> tuple[str, str]:
        """Mono float32 audio in, (text, detected language) out."""
        self.ensure_loaded()
        if audio.ndim > 1:
            audio = audio.mean(axis=1).astype(np.float32)
        if sample_rate != 16000:
            from scipy.signal import resample_poly

            audio = resample_poly(audio, 16000, sample_rate).astype(np.float32)
        segments, info = self._model.transcribe(
            audio, language=language, beam_size=5, vad_filter=True,
            vad_parameters={"min_silence_duration_ms": 400})
        text = " ".join(s.text.strip() for s in segments).strip()
        return text, info.language
