"""Complexity score formula and domain weights."""
import pytest

from app.engine.task_analyst import DOMAIN_WEIGHTS, FACTORS, _DEFAULT_W, formula_score


@pytest.mark.parametrize("domain,weights", list(DOMAIN_WEIGHTS.items()) + [("default", _DEFAULT_W)])
def test_weights_sum_to_one(domain, weights):
    assert set(weights) == set(FACTORS)
    assert sum(weights.values()) == pytest.approx(1.0)


def test_worked_example_from_docs():
    """'Prove there are infinitely many primes of the form 4k+3' rated 8,6,9,6,4,1 in the math domain."""
    ratings = dict(zip(FACTORS, [8, 6, 9, 6, 4, 1]))
    score, breakdown = formula_score(ratings, "math")
    assert score == 74.5
    assert sum(r["contribution"] for r in breakdown) == pytest.approx(74.5)


def test_score_bounds():
    assert formula_score(dict.fromkeys(FACTORS, 0), "coding")[0] == 0
    assert formula_score(dict.fromkeys(FACTORS, 10), "coding")[0] == 100


def test_prompt_length_is_not_an_input():
    """The formula takes only factor ratings and a domain - there is no length parameter to misuse."""
    import inspect

    assert list(inspect.signature(formula_score).parameters) == ["factors", "domain"]
