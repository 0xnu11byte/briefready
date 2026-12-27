"""Synthetic regression cases. No customer information."""
import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def analyse(text):
    response = client.post("/api/analyse", json={"text": text})
    assert response.status_code == 200
    data = response.json()
    return data, {d["category"]: d for d in data["decisions"]}


@pytest.mark.parametrize("phrase", [
    "Photos hum denge.", "Images main bhej dungi.", "Hum photos share kar denge.",
    "फोटो हम देंगे।", "हम तस्वीरें भेज देंगे।", "Final photos ham provide kar denge.",
])
def test_bakery(phrase):
    data, rows = analyse("Hume bakery ke liye 5 pages ki website chahiye. No online payments. "
                         "Menu aur contact form chahiye. " + phrase +
                         " Launch by 15 February 2035. Design modern hona chahiye.")
    photo = rows["content_photo_owner"]
    assert photo["status"] == "Confirmed"
    assert photo["summary"] == "Client will provide the photos"
    assert photo["evidence_quote"] == phrase
    assert rows["online_payments"]["status"] == "Confirmed exclusion"
    assert rows["page_count"]["summary"] == "Five pages"
    assert rows["launch_deadline"]["status"] == "Confirmed"
    assert rows["design_style"]["status"] == "Unclear"
    assert not any("photo" in q["question"].lower() for q in data["questions"])


@pytest.mark.parametrize("phrase", [
    "Photos hum nahi denge.", "Shayad hum photos denge.", "Photos hum denge?",
    "फोटो हम नहीं देंगे।", "अगर समय मिला तो हम फोटो देंगे।",
    "Agar time mila, photos hum denge.", "Photos hum denge, agar time mila.",
    "अगर समय मिला, फोटो हम देंगे।", "Photos hum denge if approved.", "Photos hum denge. Photos aap dena.",
])
def test_no_false_confirmation(phrase):
    _, rows = analyse("Portfolio website chahiye. " + phrase)
    assert rows["content_photo_owner"]["status"] == "Unclear"


@pytest.mark.parametrize("phrase,owner", [
    ("Photos aur content hum denge.", "Client"),
    ("फोटो और कंटेंट हम देंगे।", "Client"),
    ("Content hum denge aur photos aap provide karna.", "Developer"),
])
def test_multiple_owners(phrase, owner):
    _, rows = analyse("Shop website chahiye. " + phrase)
    for kind, actor in [("text", "Client"), ("photo", owner)]:
        item = rows[f"content_{kind}_owner"]
        assert item["status"] == "Confirmed"
        assert item["summary"].startswith(actor)
        assert item["evidence_quote"] in phrase


def test_reply_reassigns_owner_and_keeps_history():
    msg = "Portfolio website chahiye. Photos hum denge."
    data, _ = analyse(msg)
    reply = "Photos aap source karo. Admin dashboard bhi chahiye."
    result = client.post("/api/reconcile", json=dict(original_text=msg,
                         previous_decisions=data["decisions"], reply_text=reply)).json()
    item = next(d for d in result["decisions"] if d["category"] == "content_photo_owner")
    assert item["summary"].startswith("Developer")
    assert item["history"][-1]["summary"].startswith("Client")
    assert item["evidence_quote"] in reply
    assert any(d["title"] == "Dashboard" for d in result["decisions"])


def test_mixed_software_scope():
    msg = "We need stock tracking and a dashboard. No login. Budget ₹60,000. Launch by 10 June 2035."
    data = client.post("/api/analyse", json={"project_type": "small_software", "text": msg}).json()
    rows = {d["title"]: d for d in data["decisions"]}
    assert rows["Stock tracking"]["status"] == rows["Dashboard"]["status"] == "Confirmed"
    assert rows["Authentication & user roles"]["status"] == "Confirmed exclusion"
    assert all(d["evidence_quote"] in msg for d in rows.values() if d["status"] != "Missing")


def test_coaching_site_no_unapproved_blog():
    _, rows = analyse("Our coaching centre needs a four-page website with a contact form. "
                      "No payments. Launch by 12 May 2035. Maybe add a blog later.")
    assert rows["future_optional"]["status"] == "Unclear"
    assert rows["page_count"]["summary"] == "Four pages"
    assert rows["online_payments"]["status"] == "Confirmed exclusion"


def test_hindi_quote_with_separate_owners():
    _, rows = analyse("हमें पाँच पेज चाहिए। फोटो हम देंगे। कंटेंट आप लिखेंगे। बजट ५० हजार है। ऑनलाइन भुगतान नहीं चाहिए।")
    assert "50000" in rows["budget"]["summary"]
    assert rows["content_photo_owner"]["summary"].startswith("Client")
    assert rows["content_text_owner"]["summary"].startswith("Developer")
    assert rows["online_payments"]["status"] == "Confirmed exclusion"


def test_portfolio_conflicting_prices():
    _, rows = analyse("Portfolio website chahiye. Budget ₹40,000. Budget ₹65,000. Photos hum nahi denge.")
    assert rows["budget"]["status"] == rows["content_photo_owner"]["status"] == "Unclear"
