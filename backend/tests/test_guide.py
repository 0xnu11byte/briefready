import httpx
import pytest
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


@pytest.mark.parametrize("intent", ["launch", "approve", None])
def test_only_supported_intents(monkeypatch, intent):
    monkeypatch.setenv("LLM_API_KEY", "test")
    called = []
    real = httpx.AsyncClient

    def factory(**kwargs):
        return real(trust_env=False, **kwargs)

    async def generate(self, url, **kw):
        called.append(url)
        assert "brief_text" not in str(kw["json"])
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={
                "choices": [
                    {"message": {"content": '{"intent":"' + str(intent) + '"}'}}
                ]
            },
        )

    monkeypatch.setattr(httpx.AsyncClient, "post", generate)
    monkeypatch.setattr(httpx, "AsyncClient", factory)
    payload = {
        "stage": "review",
        "prompt": "Draft launch questions",
        "mode": "rules_only",
    }
    assert client.post("/api/guide", json=payload).json()["intent"] is None
    assert not called
    payload["mode"] = "hybrid"
    result = client.post("/api/guide", json=payload).json()
    assert result["intent"] == ("launch" if intent == "launch" else None)
    assert len(called) == 1
