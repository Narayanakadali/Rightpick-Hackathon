"""POST /v1/recommend: Evaluator 2 decides; code only blocks invented or too-weak picks; nothing is executed."""


def test_evaluator_2_choice_stands_even_if_pricier(client, fake):
    fake.e2_answer = {"best_model_id": "claude-sonnet-5-5", "alternatives": [{"model_id": "gpt-6.2-sol", "reason": "x"}]}
    r = client.post("/v1/recommend", json={"task": "Fix the spelling in this sentence"}).json()["evaluator_2"]
    assert r["best_model"]["model_id"] == "claude-sonnet-5-5"
    assert r["decision"]["overridden_by_code"] is False


def test_too_weak_pick_is_replaced_by_safety_check(client, fake):
    fake.ratings = [9, 7, 9, 7, 4, 1]
    fake.e2_answer = {"best_model_id": "openai/gpt-oss-20b", "alternatives": []}
    r = client.post("/v1/recommend", json={"task": "Prove a theorem"}).json()["evaluator_2"]
    assert r["decision"]["overridden_by_code"] is True
    assert r["best_model"]["meets_requirements"] is True
    assert "Safety check" in r["fit_check"]["note"]


def test_invented_model_is_never_recommended(client, fake):
    fake.e2_answer = {"best_model_id": "gpt-99-imaginary", "alternatives": []}
    r = client.post("/v1/recommend", json={"task": "x"}).json()["evaluator_2"]
    ids = {m["model_id"] for m in r["catalogue"]}
    assert r["best_model"]["model_id"] in ids


def test_two_distinct_alternatives_are_returned(client, fake):
    r = client.post("/v1/recommend", json={"task": "x"}).json()["evaluator_2"]
    alts = [a["model_id"] for a in r["alternatives"]]
    assert len(alts) == 2 and len(set(alts)) == 2 and r["best_model"]["model_id"] not in alts


def test_only_selected_models_are_considered(client, fake):
    mine = ["claude-haiku-5-5", "gpt-6-luna", "gemini-3.5-flash-lite"]
    fake.e2_answer = {"best_model_id": "claude-opus-5-5", "alternatives": []}  # not in the selection
    r = client.post("/v1/recommend", json={"task": "x", "allowed_models": mine}).json()["evaluator_2"]
    assert {m["model_id"] for m in r["catalogue"]} <= set(mine)
    assert r["best_model"]["model_id"] in mine
    assert r["mode"] == "selected"


def test_unknown_selection_is_rejected_before_any_ai_call(client, fake):
    res = client.post("/v1/recommend", json={"task": "x", "allowed_models": ["not-a-model"]})
    assert res.status_code == 422
    assert fake.calls == []


def test_recommend_never_executes_the_task(client, fake):
    client.post("/v1/recommend", json={"task": "x"})
    assert all(role != "EXEC" for role, _ in fake.calls)


def test_response_reports_costs_and_estimate(client, fake):
    body = client.post("/v1/recommend", json={"task": "x"}).json()
    assert body["cost"]["total_billed_cost_usd"] == 0  # both evaluators on free tiers
    assert body["cost"]["total_list_cost_usd"] > 0
    assert body["evaluator_2"]["estimate"]["baseline_model_id"] == "gpt-6.3-astra"
