"""Cost maths.
- list cost   = tokens x the model's paid list price (what it would cost on a paid tier)
- billed cost = what you are actually charged: $0 on a provider's free tier, else the list cost
- 'estimated' = before execution; 'actual' = provider-reported token counts
"""
import math

CHARS_PER_TOKEN = 4  # ONLY for estimating input tokens for cost / context-window checks. Never used for complexity.


def estimate_tokens(text: str, overhead: int = 20) -> int:
    return math.ceil(len(text) / CHARS_PER_TOKEN) + overhead


def cost_usd(model: dict, input_tokens: int, output_tokens: int) -> float:
    """List-price cost."""
    return round((input_tokens * model["input_price"] + output_tokens * model["output_price"]) / 1_000_000, 8)


def cost_record(model: dict, input_tokens: int, output_tokens: int) -> dict:
    lst = cost_usd(model, input_tokens, output_tokens)
    return {"list_cost_usd": lst, "billed_cost_usd": 0.0 if model.get("billed_free") else lst,
            "free_tier": bool(model.get("billed_free"))}
