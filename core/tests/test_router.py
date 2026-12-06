import pytest

from ally_core.llm import AllProvidersFailed, LLMRouter, classify
from ally_core.llm.scripted import ScriptedProvider


def msg(text):
    return [{"role": "user", "content": text}]


@pytest.mark.parametrize("text, kind", [
    ("hi", "simple"),
    ("what time is it in Vienna", "simple"),
    ("```py\nprint(1)\n```", "complex"),
    ("compare REST and GraphQL", "complex"),
    ("объясни почему падает nginx", "complex"),
    ("x" * 300, "complex"),
])
def test_classify(text, kind):
    assert classify(msg(text)) == kind


def make(**tiers):
    return LLMRouter({n: (ScriptedProvider(n, delay=0, fail=f), t) for n, (t, f) in tiers.items()})


def test_complex_prefers_strong_simple_prefers_fast():
    r = make(big=("strong", False), quick=("fast", False), home=("local", False))
    assert r.plan(msg("explain why my query is slow"))[0] == ["big", "quick", "home"]
    assert r.plan(msg("hi"))[0] == ["quick", "big", "home"]


def test_user_choice_goes_first():
    r = make(big=("strong", False), quick=("fast", False))
    order, reason = r.plan(msg("hi"), preferred="big")
    assert order[0] == "big" and reason == "chosen by user"


async def collect(router, history, **kw):
    return "".join([c async for c in router.stream(history, **kw)])


async def test_failover_to_next_provider_and_report_it():
    r = make(cloud=("fast", True), home=("local", False))
    routes = []
    text = await collect(r, msg("hello"), on_route=routes.append)
    assert text.startswith("Hi!")
    assert routes[0].provider == "home"
    assert routes[0].tried[0][0] == "cloud" and "unreachable" in routes[0].tried[0][1]


async def test_failed_provider_goes_on_cooldown_then_recovers():
    now = [1000.0]
    flaky = ScriptedProvider("cloud", delay=0, fail=True)
    r = LLMRouter({"cloud": (flaky, "fast"), "home": (ScriptedProvider("home", delay=0), "local")},
                  cooldown=60, clock=lambda: now[0])
    await collect(r, msg("hi"))
    assert r.plan(msg("hi"))[0] == ["home", "cloud"]  # cooling down, moved to the back
    assert r.status()["cloud"]["available"] is False

    now[0] += 61
    flaky.fail = False
    assert r.plan(msg("hi"))[0][0] == "cloud"
    await collect(r, msg("hi"))
    assert r.status()["cloud"]["available"] is True


async def test_cooldown_grows_with_repeated_failures():
    now = [0.0]
    r = LLMRouter({"x": (ScriptedProvider("x", delay=0, fail=True), "fast")}, cooldown=60, clock=lambda: now[0])
    for _ in range(3):
        with pytest.raises(AllProvidersFailed):
            await collect(r, msg("hi"))
    assert r._health["x"].cooldown_until == 240.0  # 60, 120, 240


async def test_all_failed_lists_every_attempt():
    r = make(a=("fast", True), b=("local", True))
    with pytest.raises(AllProvidersFailed) as err:
        await collect(r, msg("hi"))
    assert [n for n, _ in err.value.attempts] == ["a", "b"]


class Breaks:
    name, model = "breaks", "x"

    async def chat(self, messages, system=None):
        yield "partial "
        raise ConnectionError("dropped")


async def test_mid_answer_failure_is_not_stitched_to_another_model():
    r = LLMRouter({"breaks": (Breaks(), "fast"), "home": (ScriptedProvider("home", delay=0), "local")})
    with pytest.raises(ConnectionError):
        await collect(r, msg("hi"))


def test_unknown_tier_rejected():
    with pytest.raises(ValueError):
        LLMRouter({"x": (ScriptedProvider(), "huge")})
