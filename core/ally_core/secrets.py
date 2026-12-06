"""API keys live in the operating system's credential store (Windows Credential
Manager, macOS Keychain, Secret Service on Linux), not in a config file and not in
the browser's localStorage. Needs the optional `keyring` package; without it keys
are kept for the current session only."""
from __future__ import annotations

import logging

log = logging.getLogger("ally.secrets")
SERVICE = "ally-assistant"


def save(name: str, key: str) -> bool:
    try:
        import keyring

        keyring.set_password(SERVICE, name, key)
        return True
    except Exception as exc:  # not installed, or no backend on this system
        log.info("key for %s kept for this session only (%s)", name, exc)
        return False


def load(names: list[str]) -> dict[str, str]:
    try:
        import keyring
    except ImportError:
        return {}
    found = {}
    for name in names:
        try:
            value = keyring.get_password(SERVICE, name)
        except Exception:
            value = None
        if value:
            found[name] = value
    return found
