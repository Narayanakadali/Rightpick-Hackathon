"""Model registry integrity and the deterministic fit check."""
from app import registry
from app.engine.fit import FACTOR_TO_CAP, fit_table

CAPS = set(FACTOR_TO_CAP.values())


def test_catalogue_is_well_formed():
    models = registry.all_models()
    ids = [m["id"] for m in models]
    assert len(ids) == len(set(ids)) == 15
    for m in models:
        assert m["input_price"] > 0 and m["output_price"] > 0
        assert m["context_window"] > 0
        assert set(m["capabilities"]) == CAPS
        assert all(0 <= v <= 10 for v in m["capabilities"].values())


def test_evaluators_have_fallbacks_on_another_provider():
    for role in ("task_analyst", "model_selector"):
        chain = registry.evaluator_candidates(role)
        assert len(chain) >= 2
        assert len({c["provider"] for c in chain}) >= 2


def _needs(*r):
    return dict(zip(FACTOR_TO_CAP, r))


def test_fit_picks_cheapest_model_meeting_every_requirement():
    fit = fit_table(registry.all_models(), _needs(1, 1, 3, 1, 1, 1), 60, 300)
    assert fit["any_qualifying"]
    chosen = fit["rows"][fit["default_model_id"]]
    assert chosen["meets_requirements"]
    cheaper = [r for r in fit["rows"].values() if r["estimated_list_cost_usd"] < chosen["estimated_list_cost_usd"]]
    assert all(not r["meets_requirements"] for r in cheaper)


def test_harder_tasks_need_stronger_models():
    easy = fit_table(registry.all_models(), _needs(1, 1, 3, 1, 1, 1), 60, 300)["default_model_id"]
    hard = fit_table(registry.all_models(), _needs(9, 7, 9, 7, 4, 1), 60, 300)["default_model_id"]
    by_id = {m["id"]: m for m in registry.all_models()}
    assert by_id[hard]["output_price"] > by_id[easy]["output_price"]


def test_reports_closest_fit_when_nothing_qualifies():
    cheap = [m for m in registry.all_models() if m["tier"] == "low-cost"]
    fit = fit_table(cheap, _needs(10, 10, 10, 10, 10, 10), 60, 300)
    assert not fit["any_qualifying"]
    assert fit["rows"][fit["default_model_id"]]["shortfalls"]
