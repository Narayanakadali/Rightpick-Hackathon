import json
import re


def extract_json(text: str) -> dict:
    """Parse the first JSON object in a model response (tolerates ```json fences)."""
    m = re.search(r"\{.*\}", text or "", re.S)
    if not m:
        raise ValueError("response contained no JSON object")
    return json.loads(m.group(0))


def clamp_int(v, lo=0, hi=10, default=0) -> int:
    try:
        return max(lo, min(hi, int(round(float(v)))))
    except (TypeError, ValueError):
        return default
