import asyncio
import os

import httpx

from .. import registry
from .base import RETRYABLE, TIMEOUT, ProviderError, ProviderResult, raise_for

MAX_RETRY_WAIT = float(os.getenv("MAX_RETRY_WAIT_SECONDS", "8"))
from .mock import mock_call


async def _anthropic(model_id, prompt, system, max_tokens, json_mode) -> ProviderResult:
    body = {"model": model_id, "max_tokens": max_tokens, "messages": [{"role": "user", "content": prompt}]}
    if system:
        body["system"] = system
    async with httpx.AsyncClient(timeout=TIMEOUT) as c:
        r = await c.post("https://api.anthropic.com/v1/messages",
                         headers={"x-api-key": os.environ["ANTHROPIC_API_KEY"], "anthropic-version": "2023-06-01"},
                         json=body)
    raise_for("anthropic", r)
    d = r.json()
    text = "".join(b.get("text", "") for b in d.get("content", []) if b.get("type") == "text")
    u = d.get("usage", {})
    inp = u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0) + u.get("cache_creation_input_tokens", 0)
    return ProviderResult(text, inp, u.get("output_tokens", 0), u)


async def _openai(model_id, prompt, system, max_tokens, json_mode) -> ProviderResult:
    body = {"model": model_id, "input": prompt, "max_output_tokens": max_tokens}
    if system:
        body["instructions"] = system
    async with httpx.AsyncClient(timeout=TIMEOUT) as c:
        r = await c.post("https://api.openai.com/v1/responses",
                         headers={"Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}"}, json=body)
    raise_for("openai", r)
    d = r.json()
    text = d.get("output_text") or "".join(
        p.get("text", "")
        for item in d.get("output", []) if item.get("type") == "message"
        for p in item.get("content", []) if p.get("type") in ("output_text", "text"))
    u = d.get("usage", {})
    return ProviderResult(text, u.get("input_tokens", 0), u.get("output_tokens", 0), u)


async def _google(model_id, prompt, system, max_tokens, json_mode) -> ProviderResult:
    gen = {"maxOutputTokens": max_tokens}
    if json_mode:
        gen["responseMimeType"] = "application/json"
    body = {"contents": [{"role": "user", "parts": [{"text": prompt}]}], "generationConfig": gen}
    if system:
        body["systemInstruction"] = {"parts": [{"text": system}]}
    async with httpx.AsyncClient(timeout=TIMEOUT) as c:
        r = await c.post(f"https://generativelanguage.googleapis.com/v1beta/models/{model_id}:generateContent",
                         headers={"x-goog-api-key": os.environ["GEMINI_API_KEY"]}, json=body)
    raise_for("google", r)
    d = r.json()
    cands = d.get("candidates") or []
    parts = cands[0].get("content", {}).get("parts", []) if cands else []
    text = "".join(p.get("text", "") for p in parts if not p.get("thought"))
    u = d.get("usageMetadata", {})
    out = u.get("candidatesTokenCount", 0) + u.get("thoughtsTokenCount", 0)  # thinking is billed as output
    return ProviderResult(text, u.get("promptTokenCount", 0), out, u)


async def _groq(model_id, prompt, system, max_tokens, json_mode) -> ProviderResult:
    """Groq exposes an OpenAI-compatible Chat Completions API."""
    msgs = ([{"role": "system", "content": system}] if system else []) + [{"role": "user", "content": prompt}]
    body = {"model": model_id, "messages": msgs, "max_completion_tokens": max_tokens}
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    async with httpx.AsyncClient(timeout=TIMEOUT) as c:
        r = await c.post("https://api.groq.com/openai/v1/chat/completions",
                         headers={"Authorization": f"Bearer {os.environ['GROQ_API_KEY']}"}, json=body)
    raise_for("groq", r)
    d = r.json()
    choices = d.get("choices") or []
    text = (choices[0].get("message", {}).get("content") or "") if choices else ""
    u = d.get("usage", {})
    return ProviderResult(text, u.get("prompt_tokens", 0), u.get("completion_tokens", 0), u)


_CALLERS = {"anthropic": _anthropic, "openai": _openai, "google": _google, "groq": _groq}


async def call_model(model: dict, prompt: str, system: str | None = None,
                     max_tokens: int = 1024, json_mode: bool = False) -> ProviderResult:
    if registry.mock_mode():
        return mock_call(model, prompt, system)
    caller = _CALLERS.get(model["provider"])
    if not caller:
        raise ProviderError(model["provider"], "no adapter for provider")
    if not model.get("key_configured"):
        raise ProviderError(model["provider"], f"{registry.PROVIDER_KEY_ENV[model['provider']]} not set")
    for attempt in (1, 2):  # one retry on rate limits / temporary overload
        try:
            return await caller(model["id"], prompt, system, max_tokens, json_mode)
        except ProviderError as e:
            if attempt == 2 or e.status not in RETRYABLE:
                raise
            wait = e.retry_after if e.retry_after is not None else 2.0
            if wait > MAX_RETRY_WAIT:  # e.g. a per-minute quota that won't reset in time: fail over instead
                raise
            await asyncio.sleep(max(0.5, wait))
        except httpx.HTTPError as e:
            if attempt == 2:
                raise ProviderError(model["provider"], f"network error: {type(e).__name__}") from e
            await asyncio.sleep(1.0)


__all__ = ["call_model", "ProviderError", "ProviderResult"]
