"""RightPick API — two-evaluator AI model routing.

Evaluator 1 (Task Analyst) -> Evaluator 2 (Model Selector) -> guardrails -> execution -> costs.
"""
import os
import time

import logging
import traceback

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from . import db, registry
from .engine.cost import estimate_tokens
from .engine.executor import breakdown, execute, run_baseline
from .engine.model_selector import select
from .engine.task_analyst import EvaluatorError, analyse

app = FastAPI(title="RightPick API", version="2.0.0",
              description="Two AI evaluators decide which model should run each task.")
log = logging.getLogger("rightpick")


@app.middleware("http")
async def catch_errors(request: Request, call_next):
    """Turn unexpected crashes into JSON errors. Registered before CORS so the
    response still carries CORS headers and the dashboard can show the message."""
    try:
        return await call_next(request)
    except Exception as e:  # noqa: BLE001
        log.error("Unhandled error on %s: %s", request.url.path, traceback.format_exc())
        return JSONResponse(status_code=500, content={"detail": {
            "error": f"Internal error: {type(e).__name__}: {str(e)[:300]}", "stage": "server"}})


app.add_middleware(CORSMiddleware,
                   allow_origins=[o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",")],
                   allow_methods=["GET", "POST"], allow_headers=["*"])

MAX_OUTPUT_CAP = int(os.getenv("MAX_OUTPUT_TOKENS_CAP", "4096"))


class RouteRequest(BaseModel):
    task: str = Field(..., min_length=1, max_length=100_000)
    system: str | None = Field(None, max_length=10_000)
    max_output_tokens: int = Field(2048, ge=16)
    max_cost_usd: float | None = Field(None, gt=0)
    allowed_models: list[str] | None = Field(None, max_length=20,
                                             description="Only route among these model IDs (the ones you have access to)")
    compare_baseline: bool = False


def _fail(status: int, err: EvaluatorError, extra: dict | None = None):
    raise HTTPException(status, {"error": err.message, "stage": err.evaluator, **(extra or {})})


async def _decide(req: RouteRequest) -> dict:
    t0 = time.perf_counter()
    allowed = None
    if req.allowed_models:
        allowed = set(req.allowed_models)
        usable = [m["id"] for m in registry.available_models() if m["id"] in allowed]
        if not usable:  # fail before spending evaluator calls
            raise HTTPException(422, {"error": "None of the selected models is available. Select at least one "
                                               "model that shows as available.", "stage": "model_selection"})
    try:
        e1 = await analyse(req.task)
    except EvaluatorError as e:
        _fail(503, e, {"attempts": e.attempts})
    est_in = estimate_tokens(req.task + (req.system or ""))
    est_out = min(e1["assessment"]["expected_output_tokens"], req.max_output_tokens, MAX_OUTPUT_CAP)
    try:
        e2 = await select(req.task, e1, est_in, est_out, req.max_cost_usd, allowed)
    except EvaluatorError as e:
        _fail(503, e, {"attempts": e.attempts, "evaluator_1": e1})
    return {
        "mock": registry.mock_mode(),
        "evaluator_1": e1,
        "evaluator_2": e2,
        "token_estimate": {"input_tokens": est_in, "output_tokens": est_out, "type": "estimated"},
        "decision_latency_ms": round((time.perf_counter() - t0) * 1000),
    }


@app.get("/health")
async def health():
    models = registry.all_models()
    def ev(role):
        return [{"model_id": c["id"], "available": c["available"], "reason": c.get("unavailable_reason")}
                for c in registry.evaluator_candidates(role)]
    return {
        "status": "ok",
        "mock_mode": registry.mock_mode(),
        "providers": {p: {"key_set": registry.provider_configured(p), "tier": registry.provider_tier(p)}
                      for p in registry.PROVIDER_KEY_ENV},
        "evaluators": {"evaluator_1": ev("task_analyst"), "evaluator_2": ev("model_selector")},
        "models_available": sum(m["available"] for m in models),
        "models_total": len(models),
        "supabase_logging": db.enabled(),
    }


@app.get("/v1/models")
async def models():
    base = registry.baseline_model()
    return {"evaluators": {"evaluator_1": {"role": registry.evaluator_role("task_analyst"),
                                           "candidates": registry.evaluator_candidates("task_analyst")},
                           "evaluator_2": {"role": registry.evaluator_role("model_selector"),
                                           "candidates": registry.evaluator_candidates("model_selector")}},
            "models": registry.all_models(),
            "baseline_model_id": base["id"] if base else None,
            "meta": registry.meta()}


@app.post("/v1/evaluate")
async def evaluate(req: RouteRequest):
    """Both evaluators run and a model is chosen; the task itself is NOT executed."""
    d = await _decide(req)
    d["cost"] = breakdown(d["evaluator_1"], d["evaluator_2"], {"success": False}, None)
    return d


@app.post("/v1/route")
async def route(req: RouteRequest):
    d = await _decide(req)
    sel = d["evaluator_2"]
    if not sel["final_model"]:
        raise HTTPException(422, {"error": "Evaluator 2's selected model and runner-up both failed checks.",
                                  "stage": "guardrails", **d})
    max_out = min(req.max_output_tokens, MAX_OUTPUT_CAP)
    execution = await execute(req.task, sel, max_out, req.system)
    baseline_run = await run_baseline(req.task, max_out, req.system) if req.compare_baseline else None
    d.update(execution=execution, baseline_run=baseline_run,
             cost=breakdown(d["evaluator_1"], sel, execution, baseline_run))

    a = d["evaluator_1"]["assessment"]
    d["logged"] = await db.log_request({
        "task": req.task[:2000], "mock": d["mock"],
        "complexity_score": a["complexity_score"], "domain": a["domain"],
        "evaluator_1_model": d["evaluator_1"]["evaluator"]["model_id"],
        "evaluator_2_model": sel["evaluator"]["model_id"],
        "selected_model": execution.get("model_id"), "success": execution["success"],
        "input_tokens": execution.get("usage", {}).get("input_tokens"),
        "output_tokens": execution.get("usage", {}).get("output_tokens"),
        "total_billed_cost_usd": d["cost"]["total_billed_cost_usd"],
        "total_list_cost_usd": d["cost"]["total_list_cost_usd"],
        "baseline_cost_usd": d["cost"].get("baseline_cost_usd"),
        "baseline_cost_type": d["cost"].get("baseline_cost_type"),
    })
    if not execution["success"]:
        raise HTTPException(502, {"error": execution["error"], "stage": "execution", **d})
    return d


@app.get("/v1/logs")
async def logs(limit: int = 20):
    if not db.enabled():
        return {"enabled": False, "logs": []}
    try:
        return {"enabled": True, "logs": await db.recent(min(limit, 100))}
    except Exception as e:
        raise HTTPException(502, {"error": f"Supabase read failed: {type(e).__name__}"})
