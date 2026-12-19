"""Shared fixtures. Provider HTTP calls are replaced by an in-process fake, so tests never call real APIs."""
import json
import os
import sys
from pathlib import Path

import httpx
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("GEMINI_API_KEY", "test")
os.environ.setdefault("GROQ_API_KEY", "test")
os.environ["RIGHTPICK_MOCK"] = "0"
os.environ["MAX_RETRY_WAIT_SECONDS"] = "1"

FACTORS = ["reasoning_depth", "domain_expertise", "accuracy_criticality",
           "multi_step", "output_complexity", "context_dependency"]


class FakeProviders:
    """Simulates Groq and Gemini. Configure what Evaluator 1 rates and what Evaluator 2 answers."""

    def __init__(self):
        self.ratings = [2, 1, 3, 1, 1, 1]
        self.domain = "general"
        self.e2_answer = {"best_model_id": "openai/gpt-oss-20b", "alternatives": []}
        self.failures = {}  # (role, model_id) -> list of (status, retry_after)
        self.calls = []

    def handler(self, request: httpx.Request) -> httpx.Response:
        raw = request.content.decode()
        body = json.loads(raw)
        model = body.get("model") or request.url.path.split("/models/")[1].split(":")[0]
        role = "E2" if "EVALUATOR 2" in raw else "E1" if "EVALUATOR 1" in raw else "EXEC"
        self.calls.append((role, model))
        queued = self.failures.get((role, model))
        if queued:
            status, retry_after = queued.pop(0)
            headers = {"retry-after": str(retry_after)} if retry_after is not None else {}
            return httpx.Response(status, json={"error": {"message": f"simulated {status}"}}, headers=headers)
        if role == "E1":
            f = dict(zip(FACTORS, self.ratings))
            text = json.dumps({"task_summary": "test task", "domain": self.domain,
                               "subtasks": [{"description": "part", **f}], "factors": f,
                               "expected_output_tokens": 500, "confidence": "high"})
        elif role == "E2":
            text = json.dumps(self.e2_answer)
        else:
            text = "executed"
        if request.url.host == "api.groq.com":
            return httpx.Response(200, json={"choices": [{"message": {"content": text}}],
                                             "usage": {"prompt_tokens": 800, "completion_tokens": 300}})
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": text}]}}],
                                         "usageMetadata": {"promptTokenCount": 800, "candidatesTokenCount": 300}})


@pytest.fixture
def fake(monkeypatch):
    import app.providers as providers

    f = FakeProviders()
    real = httpx.AsyncClient

    class Patched(real):
        def __init__(self, *a, **k):
            k["transport"] = httpx.MockTransport(f.handler)
            super().__init__(*a, **k)

    monkeypatch.setattr(providers.httpx, "AsyncClient", Patched)
    return f


@pytest.fixture
def client(fake):
    from fastapi.testclient import TestClient

    from app.main import app

    return TestClient(app)
