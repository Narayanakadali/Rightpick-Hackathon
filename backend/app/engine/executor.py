"""Runs the task on the chosen model and builds the cost breakdown."""
import time

from .. import registry
from ..providers import ProviderError, call_model
from .cost import cost_record, cost_usd


async def _run(model: dict, task: str, system: str | None, max_out: int) -> dict:
    t0 = time.perf_counter()
    res = await call_model(model, task, system, min(max_out, model["max_output_tokens"]))
    return {
        "model_id": model["id"], "name": model["name"], "provider": model["provider"],
        "output": res.text,
        "empty_output_note": None if res.text.strip() else
            "Model returned no visible text (output budget may have gone to reasoning tokens).",
        "latency_ms": round((time.perf_counter() - t0) * 1000),
        "usage": {"input_tokens": res.input_tokens, "output_tokens": res.output_tokens, "source": "provider-reported"},
        "cost": cost_record(model, res.input_tokens, res.output_tokens),
    }


async def execute(task: str, selection: dict, max_out: int, system: str | None = None) -> dict:
    """Try the final model; on API failure try Evaluator 2's runner-up (if valid). Always reported."""
    order = [selection["final_model"]["model_id"]]
    runner = selection["decision"].get("runner_up_model_id")
    allowed = selection.get("allowed_models")
    if runner and runner not in order and (allowed is None or runner in allowed):
        order.append(runner)
    failures = []
    for mid in order:
        m = registry.get_model(mid)
        if not m or not m["available"]:
            failures.append({"model_id": mid, "error": "unavailable"})
            continue
        try:
            out = await _run(m, task, system, max_out)
            return {"success": True, "is_fallback": mid != order[0], "failed_attempts": failures, **out}
        except ProviderError as e:
            failures.append({"model_id": mid, "error": e.message[:300], "status": e.status})
    return {"success": False, "error": "Execution failed on the selected model and runner-up.",
            "failed_attempts": failures}


async def run_baseline(task: str, max_out: int, system: str | None = None) -> dict:
    base = registry.baseline_model()
    if not base or not base["available"]:
        return {"success": False, "error": "Baseline model unavailable (OPENAI_API_KEY not set?)."}
    try:
        return {"success": True, **(await _run(base, task, system, max_out))}
    except ProviderError as e:
        return {"success": False, "model_id": base["id"], "error": e.message[:300]}


def breakdown(e1: dict, e2: dict, execution: dict, baseline_run: dict | None) -> dict:
    """Billed = what you actually pay (free tier = $0). List = same tokens at paid list prices."""
    base = registry.baseline_model()
    zero = {"billed_cost_usd": 0.0, "list_cost_usd": 0.0}
    ex = execution.get("cost", zero) if execution.get("success") else zero
    lines = {"evaluator_1": e1["cost"], "evaluator_2": e2["cost"], "execution": ex}
    billed = round(sum(v["billed_cost_usd"] for v in lines.values()), 8)
    listed = round(sum(v["list_cost_usd"] for v in lines.values()), 8)
    out = {"lines": lines, "total_billed_cost_usd": billed, "total_list_cost_usd": listed,
           "baseline_model_id": base["id"] if base else None}
    if not execution.get("success"):
        return out
    if baseline_run and baseline_run.get("success"):
        b, btype = baseline_run["cost"]["list_cost_usd"], "actual"
        out["baseline_note"] = "Baseline model was actually executed on the same task."
    elif base:
        u = execution["usage"]
        b, btype = cost_usd(base, u["input_tokens"], u["output_tokens"]), "estimated"
        out["baseline_note"] = ("Estimated: the executed model's provider-reported token counts priced at the "
                                "baseline model's list rates. Real baseline token counts would differ.")
    else:
        b = btype = None
    out.update(baseline_cost_usd=b, baseline_cost_type=btype)
    if b:
        out["savings_vs_baseline_list_usd"] = round(b - listed, 8)
        out["savings_vs_baseline_list_pct"] = round((b - listed) / b * 100, 1)
        out["savings_basis"] = (f"{btype} baseline cost vs RightPick total at list prices "
                                "(evaluators + execution). Billed cost on free tiers is lower.")
    out["quality_note"] = "Output quality versus the baseline is not automatically evaluated."
    return out
