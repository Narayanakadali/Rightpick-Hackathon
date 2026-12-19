"""MOCK provider for local UI/testing without API keys (env RIGHTPICK_MOCK=1).
Every response produced here is fake and is labelled as mock in the API output. Never use for demos of real routing.
"""
import json

from .base import ProviderResult

_E1 = {
    "task_summary": "[MOCK] Placeholder assessment — not produced by an AI model.",
    "domain": "general",
    "subtasks": [
        {"description": "[MOCK] Understand the request", "domain": "general",
         "reasoning_depth": 3, "domain_expertise": 2, "accuracy_criticality": 4,
         "multi_step": 2, "output_complexity": 3, "context_dependency": 2,
         "difficulty_note": "[MOCK] fixed values for testing"}
    ],
    "factors": {"reasoning_depth": 3, "domain_expertise": 2, "accuracy_criticality": 4,
                "multi_step": 2, "output_complexity": 3, "context_dependency": 2},
    "complexity_score": 30,
    "required_capabilities": ["[MOCK] basic instruction following"],
    "recommended_tier": "low-cost",
    "expected_output_tokens": 300,
    "confidence": "low",
    "explanation": "[MOCK] Fixed mock output used only to test the pipeline and UI.",
}

_E2 = {
    "selected_model_id": "gemini-3.5-flash-lite",
    "runner_up_model_id": "openai/gpt-oss-20b",
    "fit_reasoning": "[MOCK] Fixed mock selection — not produced by an AI model.",
    "upgrade_reason": "",
    "cost_reasoning": "[MOCK] n/a",
    "rejected": [{"model_id": "claude-opus-5-5", "reason": "[MOCK] n/a"}],
    "expected_quality": "sufficient",
    "confidence": "low",
}


def mock_call(model: dict, prompt: str, system: str | None) -> ProviderResult:
    s = system or ""
    if "EVALUATOR 1" in s:
        text = json.dumps(_E1)
    elif "EVALUATOR 2" in s and "best_model_id" in s:
        text = json.dumps({"best_model_id": "openai/gpt-oss-20b", "fit_reasoning": "[MOCK] Fixed mock recommendation.",
                           "cost_reasoning": "[MOCK] n/a", "upgrade_reason": "",
                           "alternatives": [{"model_id": "claude-haiku-5-5", "reason": "[MOCK]"},
                                            {"model_id": "gemini-3.5-flash-lite", "reason": "[MOCK]"}],
                           "confidence": "low"})
    elif "EVALUATOR 2" in s:
        text = json.dumps(_E2)
    else:
        text = f"[MOCK RESPONSE from {model['id']}] This is placeholder text. Set real API keys and RIGHTPICK_MOCK=0."
    return ProviderResult(text, 400, 200, {"mock": True})
