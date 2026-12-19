"""Deterministic fit check: compares Evaluator 1's factor ratings with each model's capability ratings.

A model "meets requirements" when every capability >= the matching factor rating.
The recommended default is the cheapest model (by list price for this task) that meets all of them.
If no model meets everything, the default is the model with the smallest total shortfall (then cheapest).
Billing tier is ignored on purpose: free-tier billing must not push every task to the strongest model.
"""
from .cost import cost_usd

FACTOR_TO_CAP = {
    "reasoning_depth": "reasoning",
    "domain_expertise": "knowledge",
    "accuracy_criticality": "accuracy",
    "multi_step": "multi_step",
    "output_complexity": "generation",
    "context_dependency": "context",
}


def fit_table(models: list[dict], factors: dict, est_in: int, est_out: int) -> dict:
    rows = []
    for m in models:
        caps = m.get("capabilities", {})
        shortfalls = {}
        for f, cap in FACTOR_TO_CAP.items():
            need, have = factors.get(f, 0), caps.get(cap, 0)
            if have < need:
                shortfalls[cap] = need - have
        rows.append({
            "model_id": m["id"],
            "meets_requirements": not shortfalls,
            "shortfalls": shortfalls,
            "total_shortfall": sum(shortfalls.values()),
            "estimated_list_cost_usd": cost_usd(m, est_in, est_out),
        })
    rows.sort(key=lambda r: (r["estimated_list_cost_usd"], r["model_id"]))
    qualifying = [r for r in rows if r["meets_requirements"]]
    if qualifying:
        default, basis = qualifying[0], "cheapest model that meets every requirement"
    elif rows:
        default = min(rows, key=lambda r: (r["total_shortfall"], r["estimated_list_cost_usd"]))
        basis = "no available model meets every requirement; closest fit (smallest total shortfall)"
    else:
        default, basis = None, "no models"
    return {"rows": {r["model_id"]: r for r in rows},
            "default_model_id": default["model_id"] if default else None,
            "default_basis": basis,
            "any_qualifying": bool(qualifying)}
