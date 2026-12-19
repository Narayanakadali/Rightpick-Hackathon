"""Supabase request logging over PostgREST. Optional: if env vars are missing, logging is skipped."""
import os

import httpx

URL = os.getenv("SUPABASE_URL", "").rstrip("/")
KEY = os.getenv("SUPABASE_SERVICE_KEY", "")
TABLE = "routing_logs"


def enabled() -> bool:
    return bool(URL and KEY)


def _headers():
    h = {"apikey": KEY, "Content-Type": "application/json"}
    if KEY.startswith("eyJ"):  # legacy JWT service_role key; new sb_secret_ keys go in apikey only
        h["Authorization"] = f"Bearer {KEY}"
    return h


async def log_request(row: dict) -> bool:
    if not enabled():
        return False
    try:
        async with httpx.AsyncClient(timeout=10) as c:
            r = await c.post(f"{URL}/rest/v1/{TABLE}", headers={**_headers(), "Prefer": "return=minimal"}, json=row)
        return r.status_code < 300
    except httpx.HTTPError:
        return False


async def recent(limit: int = 20) -> list[dict]:
    if not enabled():
        return []
    async with httpx.AsyncClient(timeout=10) as c:
        r = await c.get(f"{URL}/rest/v1/{TABLE}", headers=_headers(),
                        params={"select": "*", "order": "created_at.desc", "limit": str(limit)})
    r.raise_for_status()
    return r.json()
