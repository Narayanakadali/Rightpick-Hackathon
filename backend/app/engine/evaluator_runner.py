"""Runs an evaluator role: primary model first, configured fallback model if the primary's API call fails.
Every attempt (including failed / malformed ones) is reported and counted in cost."""
from .. import registry
from ..providers import ProviderError, call_model
from .cost import cost_record
from .jsonutil import extract_json


class EvaluatorError(Exception):
    def __init__(self, evaluator: str, message: str, attempts: list | None = None):
        super().__init__(message)
        self.evaluator = evaluator
        self.message = message
        self.attempts = attempts or []


async def run_evaluator(role: str, label: str, prompt: str, system: str, validate) -> dict:
    """validate(dict) -> normalised dict, raising ValueError if unusable."""
    attempts, billed, listed = [], 0.0, 0.0
    for ev in registry.evaluator_candidates(role):
        if not ev["available"]:
            attempts.append({"model_id": ev["id"], "error": ev.get("unavailable_reason")})
            continue
        for _try in range(2):  # one retry on malformed JSON
            try:
                res = await call_model(ev, prompt, system, ev["max_output_tokens"], json_mode=True)
            except ProviderError as e:
                attempts.append({"model_id": ev["id"], "error": f"API error: {e.message[:200]}", "status": e.status})
                break  # move to fallback model
            c = cost_record(ev, res.input_tokens, res.output_tokens)
            billed += c["billed_cost_usd"]
            listed += c["list_cost_usd"]
            try:
                parsed = validate(extract_json(res.text))
            except (ValueError, TypeError, KeyError, AttributeError) as e:
                attempts.append({"model_id": ev["id"], "error": f"invalid JSON: {str(e)[:150]}",
                                 "input_tokens": res.input_tokens, "output_tokens": res.output_tokens})
                continue
            return {
                "evaluator": {"role": registry.evaluator_role(role), "model_id": ev["id"], "name": ev["name"],
                              "provider": ev["provider"], "is_fallback": bool(attempts) and any(
                                  a["model_id"] != ev["id"] for a in attempts)},
                "result": parsed,
                "usage": {"input_tokens": res.input_tokens, "output_tokens": res.output_tokens},
                "cost": {"billed_cost_usd": round(billed, 8), "list_cost_usd": round(listed, 8),
                         "free_tier": c["free_tier"]},
                "failed_attempts": attempts,
                "mock": registry.mock_mode(),
            }
    raise EvaluatorError(label, f"{label} failed on all configured models.", attempts)
