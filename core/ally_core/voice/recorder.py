"""Push-to-talk microphone capture (sounddevice)."""
from __future__ import annotations

import logging
import threading

import numpy as np

log = logging.getLogger("ally.voice.recorder")


class MicRecorder:
    """Records while the button is held. Stops by itself after `max_seconds`,
    so a lost "stop" message can never leave the microphone open."""

    def __init__(self, sample_rate: int = 16000, max_seconds: float = 60.0):
        self.sample_rate = sample_rate
        self.max_seconds = max_seconds
        self._stream = None
        self._chunks: list[np.ndarray] = []
        self._lock = threading.Lock()
        self._timer: threading.Timer | None = None

    def _callback(self, indata, frames, time, status) -> None:  # noqa: ARG002
        if status:
            log.warning("audio status: %s", status)
        with self._lock:
            self._chunks.append(indata.copy())

    def start(self) -> None:
        import sounddevice as sd

        if self._stream is not None:
            self.stop()
        with self._lock:
            self._chunks = []
        self._stream = sd.InputStream(samplerate=self.sample_rate, channels=1, dtype="float32",
                                      callback=self._callback, blocksize=0)
        self._stream.start()
        self._timer = threading.Timer(self.max_seconds, self.stop)
        self._timer.daemon = True
        self._timer.start()

    def stop(self) -> np.ndarray:
        if self._timer:
            self._timer.cancel()
            self._timer = None
        if self._stream is None:
            return np.zeros(0, dtype=np.float32)
        try:
            self._stream.stop()
            self._stream.close()
        finally:
            self._stream = None
        with self._lock:
            chunks, self._chunks = self._chunks, []
        if not chunks:
            return np.zeros(0, dtype=np.float32)
        return np.concatenate(chunks, axis=0).flatten().astype(np.float32)

    @property
    def is_recording(self) -> bool:
        return self._stream is not None
