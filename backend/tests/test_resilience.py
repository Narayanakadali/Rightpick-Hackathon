"""Retries, fallbacks and readable errors."""


def test_short_rate_limit_is_retried_on_same_model(client, fake):
    fake.failures[("E1", "openai/gpt-oss-120b")] = [(503, 0)]
    r = client.post("/v1/recommend", json={"task": "x"}).json()
    assert r["evaluator_1"]["evaluator"]["model_id"] == "openai/gpt-oss-120b"


def test_long_rate_limit_fails_over_to_next_model(client, fake):
    fake.failures[("E1", "openai/gpt-oss-120b")] = [(429, 60)]
    r = client.post("/v1/recommend", json={"task": "x"}).json()
    assert r["evaluator_1"]["evaluator"]["model_id"] == "gemini-4-hydrogen"
    assert r["evaluator_1"]["evaluator"]["is_fallback"] is True


def test_client_errors_are_not_retried(client, fake):
    fake.failures[("E2", "openai/gpt-oss-20b")] = [(400, None)]
    client.post("/v1/recommend", json={"task": "x"})
    assert fake.calls.count(("E2", "openai/gpt-oss-20b")) == 1


def test_all_evaluators_down_gives_clear_error(client, fake):
    for m in ("openai/gpt-oss-20b", "gemini-3.5-flash-lite", "openai/gpt-oss-120b"):
        fake.failures[("E2", m)] = [(429, 60)]
    res = client.post("/v1/recommend", json={"task": "x"})
    assert res.status_code == 503
    detail = res.json()["detail"]
    assert detail["stage"] == "Evaluator 2" and len(detail["attempts"]) == 3


def test_health_reports_setup(client):
    h = client.get("/health").json()
    assert h["status"] == "ok" and h["models_in_catalogue"] == 15
