import pytest
from fastapi.testclient import TestClient
from main import app
import reviews

c = TestClient(app)


def analyse(text):
    return c.post("/api/analyse", json={"text": text}).json()["decisions"]


def test_contradictions():
    for message in ["We need 5 pages and 8 pages.", "हमें पाँच पेज और आठ पेज चाहिए।"]:
        d = next(d for d in analyse(message) if d["category"] == "page_count")
        assert d["status"] == "Unclear" and d["evidence_quote"] in message


def test_negation():
    rows = {
        d["title"]: d["status"] for d in analyse("Add login and dashboard but no blog.")
    }
    assert rows["Dashboard"] == rows["Authentication & user roles"] == "Confirmed"
    assert rows["Blog"] == "Confirmed exclusion"


@pytest.mark.parametrize("msg", ["बजट ५० हजार है।", "Budget 50 hazaar hai."])
def test_amount(msg):
    d = next(d for d in analyse(msg) if d["category"] == "budget")
    assert "50000" in d["summary"] and d["evidence_quote"] in msg


@pytest.mark.parametrize(
    "reply",
    [
        "Add two more pages and a dashboard.",
        "Do aur pages add karo.",
        "हमें दो और पेज चाहिए।",
        "Maybe add two more pages.",
    ],
)
def test_addition(reply):
    text = "We need 5 pages."
    result = c.post(
        "/api/reconcile",
        json=dict(
            original_text=text, previous_decisions=analyse(text), reply_text=reply
        ),
    ).json()["decisions"]
    page = next(x for x in result if x["category"] == "page_count")
    if "Maybe" in reply:
        assert page["status"] == "Unclear"
    else:
        assert page["summary"] == "Seven pages" and page["evidence_quote"] in reply
    if "dashboard" in reply:
        assert any(x["title"] == "Dashboard" for x in result)


def test_review(tmp_path, monkeypatch):
    monkeypatch.setenv("REVIEWS_DB", str(tmp_path / "test.sqlite3"))

    def post(path, **kw):
        return c.post("/api/reviews/" + path, json=kw)

    data = post("create", document="Draft scope").json()
    a, b = data["client"], data["owner"]
    assert "owner" not in post("read", token=a).json()
    assert post("revoke", token=a).status_code == 404
    assert post("answer", token=b, decision="Approved").status_code == 409
    assert post("answer", token=a, decision="Changes requested").status_code == 422
    assert post(
        "answer", token=a, decision="Changes requested", note="Add menu"
    ).is_success
    assert post("answer", token=a, decision="Approved").status_code == 409
    assert post("read", token=b).json()["note"] == "Add menu"
    assert post("revoke", token=b).is_success
    assert post("read", token=a).status_code == 404
    new = post("create", document="Draft scope").json()
    with reviews.connect() as db:
        db.execute("UPDATE reviews SET expires=0")
    assert post("read", token=new["client"]).status_code == 404


def test_multi_feature_and_mixed_hinglish():
    rows = {
        d["title"]: d["status"]
        for d in analyse("We need login, dashboard, and a contact form.")
    }
    for k in ("Authentication & user roles", "Dashboard", "Contact form"):
        assert rows[k] == "Confirmed"
    rows = {
        d["title"]: d["status"]
        for d in analyse("Login chahiye aur dashboard nahi chahiye.")
    }
    assert rows["Dashboard"] == "Confirmed exclusion"
    assert rows["Authentication & user roles"] == "Confirmed"


@pytest.mark.parametrize(
    "text,category",
    [
        ("Budget is ₹50000. Instead budget is ₹90000.", "budget"),
        ("No online payments. Add Stripe payments.", "online_payments"),
        ("Two revisions and three revisions.", "revisions"),
    ],
)
def test_same_message_conflicts(text, category):
    d = next(d for d in analyse(text) if d["category"] == category)
    assert d["status"] == "Unclear" and d["evidence_quote"] in text


def test_long_unparsed_sentence():
    msg = "Please " + ("review " * 100) + "with a blog."
    r = c.post("/api/analyse", json={"text": msg})
    assert r.is_success and msg in r.json()["not_assessed"]


def test_model_cannot_resolve_conflict():
    from decision_engine import merge_verified_decisions
    from schemas import Decision

    unsettled = Decision.model_validate(
        next(
            x
            for x in analyse("We need 5 pages and 8 pages.")
            if x["category"] == "page_count"
        )
    )
    suggestion = unsettled.model_copy(
        update={"origin": "llm", "status": "Confirmed", "summary": "Five pages"}
    )
    assert merge_verified_decisions([unsettled], [suggestion])[0].status == "Unclear"
    assert merge_verified_decisions([], [suggestion])[0].status == "Unclear"


def test_approved_version_cannot_be_changed_or_reused(tmp_path, monkeypatch):
    monkeypatch.setenv("REVIEWS_DB", str(tmp_path / "approval.sqlite3"))
    path = "/api/reviews/"
    copies = [
        c.post(path + "create", json={"document": name}).json()
        for name in ["Initial version", "Updated version"]
    ]
    token = copies[0]["client"]
    assert c.post(path + "answer", json={"token": token, "decision": "Approved"}).is_success
    duplicate = c.post(path + "answer", json={"token": token, "decision": "Approved"})
    assert duplicate.status_code == 409
    responses = [
        c.post(path + "read", json={"token": copy["owner"]}).json()
        for copy in copies
    ]
    assert responses[0]["decision"] == "Approved"
    assert responses[1]["decision"] is None


def test_item_review(tmp_path, monkeypatch):
    monkeypatch.setenv("REVIEWS_DB", str(tmp_path / "feedback.sqlite3"))
    prefix = "/api/reviews/"
    link = c.post(prefix+"create", json={"document": "Site\n\nIncluded work\n• Home\n• Contact"}).json()
    item = dict(index=1, action="Question", comment="Can we add a map?")
    payload = dict(token=link["client"], items=[item], decision="Approved")
    assert c.post(prefix+"answer", json=payload).status_code == 422
    payload["decision"] = "Changes requested"
    for bad in [[item, item], [dict(item,index=2)], [dict(item,comment=" ")]]:
        assert c.post(prefix+"answer", json=dict(payload,items=bad)).status_code == 422
    assert c.post(prefix+"answer", json=payload).is_success
    saved = c.post(prefix+"read", json=dict(token=link["owner"])).json()
    assert saved["answered"] and "Question · Contact · Can we add a map?" in saved["note"]
    assert c.post(prefix+"answer", json=payload).status_code == 409
