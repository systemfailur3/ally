"""Who is allowed to talk to the core.

The core listens on localhost. That alone protects nothing: any website open in the
user's browser can open `ws://127.0.0.1:8765` or `fetch()` it. Without a check, a page
could read the assistant's memory, swap API keys, or start the microphone.

Two independent checks close that:

1. Origin allow-list. Browsers always send the real Origin header on WebSocket
   handshakes and cross-origin requests, and a page cannot forge it.
2. A per-install token. It is stored in a file only the local user can read; the
   Electron main process reads it and hands it to the UI through the preload bridge.
   A website has no way to get it.
"""
from __future__ import annotations

import hmac
import os
import secrets
from pathlib import Path

TOKEN_FILE = "token"
TOKEN_HEADER = "x-ally-token"


def load_or_create_token(home: Path) -> str:
    """Return the token stored in `home`, creating it (mode 0600) on first run."""
    env = os.environ.get("ALLY_TOKEN")
    if env:
        return env
    home.mkdir(parents=True, exist_ok=True)
    path = home / TOKEN_FILE
    if path.exists():
        token = path.read_text(encoding="utf-8").strip()
        if token:
            return token
    token = secrets.token_urlsafe(32)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(token)
    return token


def origin_allowed(origin: str | None, allowed: tuple[str, ...]) -> bool:
    """No Origin header means a non-browser client (curl, tests): those still need the token."""
    if origin is None:
        return True
    origin = origin.rstrip("/")
    if origin == "null":  # sandboxed iframes and some file:// contexts
        return "file://" in allowed
    return any(origin == a.rstrip("/") for a in allowed)


def token_ok(given: str | None, expected: str) -> bool:
    return bool(given) and hmac.compare_digest(given.encode(), expected.encode())
