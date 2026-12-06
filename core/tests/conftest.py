import pytest
from fastapi.testclient import TestClient

from ally_core.config import Settings
from ally_core.llm import LLMRouter
from ally_core.llm.scripted import ScriptedProvider
from ally_core.memory import KeywordStore
from ally_core.server import create_app

TOKEN = "test-token"
GOOD_ORIGIN = "http://localhost:5173"


@pytest.fixture
def memory():
    return KeywordStore()


@pytest.fixture
def router():
    return LLMRouter({
        "cloud": (ScriptedProvider("cloud", delay=0, fail=True), "fast"),
        "local": (ScriptedProvider("local", delay=0), "local"),
    })


@pytest.fixture
def client(router, memory):
    app = create_app(Settings(), router, memory, TOKEN)
    return TestClient(app)


def ws_url(token=TOKEN):
    return f"/ws?token={token}"
