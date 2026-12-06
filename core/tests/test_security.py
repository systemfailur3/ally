import os
import stat

import pytest
from conftest import GOOD_ORIGIN, TOKEN, ws_url
from starlette.websockets import WebSocketDisconnect

from ally_core.security import load_or_create_token, origin_allowed


def test_foreign_website_cannot_open_the_socket(client):
    with pytest.raises(WebSocketDisconnect) as err:
        with client.websocket_connect(ws_url(), headers={"origin": "https://evil.example"}):
            pass
    assert err.value.code == 4403


def test_socket_needs_the_token_even_from_a_good_origin(client):
    for bad in ("", "nope"):
        with pytest.raises(WebSocketDisconnect) as err:
            with client.websocket_connect(ws_url(bad), headers={"origin": GOOD_ORIGIN}):
                pass
        assert err.value.code == 4401


def test_memory_endpoint_needs_the_token(client):
    assert client.get("/memory").status_code == 401
    assert client.get("/memory", headers={"x-ally-token": "nope"}).status_code == 401
    assert client.get("/memory", headers={"x-ally-token": TOKEN}).status_code == 200


def test_health_leaks_nothing(client):
    assert set(client.get("/health").json()) == {"status", "version"}


def test_cors_is_not_a_wildcard(client):
    pre = client.options("/memory", headers={"origin": "https://evil.example",
                                              "access-control-request-method": "GET"})
    assert pre.headers.get("access-control-allow-origin") is None
    ok = client.options("/memory", headers={"origin": GOOD_ORIGIN, "access-control-request-method": "GET"})
    assert ok.headers.get("access-control-allow-origin") == GOOD_ORIGIN


@pytest.mark.parametrize("origin, ok", [
    (None, True), ("http://localhost:5173", True), ("http://localhost:5173/", True),
    ("file://", True), ("null", True), ("http://localhost:3000", False), ("https://evil.example", False),
])
def test_origin_rules(origin, ok):
    assert origin_allowed(origin, ("http://localhost:5173", "file://")) is ok


@pytest.mark.skipif(os.name == "nt", reason="POSIX permissions")
def test_token_file_is_private_and_stable(tmp_path, monkeypatch):
    monkeypatch.delenv("ALLY_TOKEN", raising=False)
    first = load_or_create_token(tmp_path)
    assert len(first) >= 32
    assert stat.S_IMODE((tmp_path / "token").stat().st_mode) == 0o600
    assert load_or_create_token(tmp_path) == first
