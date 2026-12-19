from dataclasses import dataclass, field

import httpx

TIMEOUT = httpx.Timeout(120.0, connect=10.0)


@dataclass
class ProviderResult:
    text: str
    input_tokens: int
    output_tokens: int  # includes reasoning/thinking tokens, which providers bill as output
    raw_usage: dict = field(default_factory=dict)


class ProviderError(Exception):
    def __init__(self, provider: str, message: str, status: int | None = None, retry_after: float | None = None):
        super().__init__(f"{provider}: {message}")
        self.provider = provider
        self.status = status
        self.message = message
        self.retry_after = retry_after  # seconds, from the provider's Retry-After header


RETRYABLE = {429, 500, 502, 503, 504, 529}


def raise_for(provider: str, r: httpx.Response):
    if r.status_code >= 400:
        try:
            body = r.json()
            msg = body.get("error", {}).get("message") if isinstance(body.get("error"), dict) else str(body)
        except Exception:
            msg = r.text[:300]
        try:
            ra = float(r.headers.get("retry-after", "")) if r.headers.get("retry-after") else None
        except ValueError:
            ra = None
        raise ProviderError(provider, msg or f"HTTP {r.status_code}", r.status_code, ra)
