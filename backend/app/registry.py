"""Central model registry. Edit models.json to change evaluators or execution models."""
import json
import os
from pathlib import Path

_PATH = Path(os.getenv("MODEL_REGISTRY_PATH", Path(__file__).with_name("models.json")))
with open(_PATH) as f:
    _DATA = json.load(f)

PROVIDER_KEY_ENV = {"anthropic": "ANTHROPIC_API_KEY", "openai": "OPENAI_API_KEY",
                    "google": "GEMINI_API_KEY", "groq": "GROQ_API_KEY"}
# Account tier per provider. Anthropic and OpenAI have no free API tier.
TIER_ENV = {"google": "GEMINI_TIER", "groq": "GROQ_TIER"}


def mock_mode() -> bool:
    return os.getenv("RIGHTPICK_MOCK", "").lower() in ("1", "true", "yes")


def provider_tier(provider: str) -> str:
    env = TIER_ENV.get(provider)
    return (os.getenv(env, "free").lower() if env else "paid")


def provider_configured(provider: str) -> bool:
    # Mock mode simulates only the free providers, so the catalogue never shows paid models as usable.
    if mock_mode() and provider in TIER_ENV:
        return True
    return bool(os.getenv(PROVIDER_KEY_ENV.get(provider, "_none_")))


def _decorate(m: dict) -> dict:
    m = dict(m)
    m["key_configured"] = provider_configured(m["provider"])
    m["account_tier"] = provider_tier(m["provider"])
    m["billed_free"] = m["account_tier"] == "free" and bool(m.get("free_tier"))
    reason = None
    if not m.get("enabled", True):
        reason = "disabled in registry"
    elif not m["key_configured"]:
        reason = f"{PROVIDER_KEY_ENV[m['provider']]} not set"
    elif m["account_tier"] == "free" and not m.get("free_tier"):
        reason = "not available on the provider's free tier"
    m["available"] = reason is None
    if reason:
        m["unavailable_reason"] = reason
    return m


def all_models() -> list[dict]:
    return [_decorate(m) for m in _DATA["models"]]


def available_models() -> list[dict]:
    return [m for m in all_models() if m["available"]]


def get_model(model_id: str) -> dict | None:
    return next((m for m in all_models() if m["id"] == model_id), None)


def evaluator_candidates(role: str) -> list[dict]:
    """role: 'task_analyst' (Evaluator 1) or 'model_selector' (Evaluator 2). First = primary, rest = fallbacks."""
    return [_decorate({**c, "enabled": True}) for c in _DATA["evaluators"][role]["candidates"]]


def evaluator_role(role: str) -> str:
    return _DATA["evaluators"][role]["role"]


def baseline_model() -> dict | None:
    return get_model(os.getenv("BASELINE_MODEL", _DATA.get("baseline_model", "")))


def meta() -> dict:
    return _DATA.get("_meta", {})
