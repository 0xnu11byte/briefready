"""Short-lived review copies. Credentials travel in POST bodies, never URL paths."""

from contextlib import closing
import hashlib
import os
import secrets
import sqlite3
import time
from typing import Literal

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/reviews")


class Snapshot(BaseModel):
    document: str = Field(min_length=5, max_length=30000)


class Key(BaseModel):
    token: str = Field(pattern=r"^[a-f0-9]{64}$")


class ItemFeedback(BaseModel):
    index: int = Field(ge=0, le=999)
    action: Literal["Approve", "Change", "Question", "Comment"]
    comment: str = Field(default="", max_length=350)


class Reply(Key):
    items: list[ItemFeedback] = Field(default_factory=list, max_length=50)
    decision: Literal["Approved", "Changes requested"]
    note: str = Field(default="", max_length=1200)


def digest(token: str):
    return hashlib.sha256(token.encode()).hexdigest()


def connect():
    db = sqlite3.connect(os.getenv("REVIEWS_DB", "reviews.sqlite3"), timeout=8)
    db.row_factory = sqlite3.Row
    with db:
        db.execute("""CREATE TABLE IF NOT EXISTS reviews(
        client TEXT PRIMARY KEY, owner TEXT UNIQUE, document TEXT NOT NULL,
        expires INTEGER, decision TEXT, note TEXT, answered INTEGER)""")
        db.execute("DELETE FROM reviews WHERE expires <= ?", (int(time.time()),))
    return db


@router.post("/create")
def create(data: Snapshot, response: Response):
    response.headers["Cache-Control"] = "no-store"
    client, owner = secrets.token_hex(32), secrets.token_hex(32)
    expires = int(time.time()) + 7 * 86400
    with closing(connect()) as db, db:
        db.execute("BEGIN IMMEDIATE")
        if db.execute("SELECT COUNT(*) FROM reviews").fetchone()[0] >= 2000:
            raise HTTPException(503, "Review storage full. Try again later.")
        db.execute(
            "INSERT INTO reviews(client,owner,document,expires) VALUES (?,?,?,?)",
            (digest(client), digest(owner), data.document, expires),
        )
    return {"client": client, "owner": owner, "expires": expires}


@router.post("/read")
def read(data: Key, response: Response):
    response.headers["Cache-Control"] = "no-store"
    key = digest(data.token)
    with closing(connect()) as db:
        row = db.execute(
            "SELECT document,expires,decision,note,answered FROM reviews WHERE (client=? OR owner=?) AND expires>?",
            (key, key, time.time()),
        ).fetchone()
    if not row:
        raise HTTPException(
            404, "This review has expired, was revoked or is unavailable."
        )
    return dict(row)


@router.post("/answer")
def answer(data: Reply):
    if data.decision == "Changes requested" and not data.note.strip() and not data.items:
        raise HTTPException(422, "Please describe the changes.")
    now = int(time.time())
    with closing(connect()) as db, db:
        note = data.note.strip()
        if data.items:
            row = db.execute("SELECT document FROM reviews WHERE client=? AND expires>?",
                             (digest(data.token), now)).fetchone()
            if not row:
                raise HTTPException(404, "Review unavailable.")
            section = next((g for g in row["document"].split("\n\n")
                            if g.startswith("Included work\n")), "")
            labels = section.split("\n• ")[1:]
            seen = set()
            details = []
            for item in data.items:
                if item.index in seen or item.index >= len(labels):
                    raise HTTPException(422, "Check the selected item.")
                seen.add(item.index)
                if item.action != "Approve" and not item.comment.strip():
                    raise HTTPException(422, "Add a comment for each flagged item.")
                if item.action in ("Change", "Question") and data.decision == "Approved":
                    raise HTTPException(422, "Request changes to resolve open items.")
                details.append(f"{item.action} · {labels[item.index]} · {item.comment.strip()}".rstrip(" ·"))
            note = "\n".join([*details, note]).strip()
            if len(note) > 10000:
                raise HTTPException(422, "Shorten the feedback before sending.")
        changed = db.execute(
            "UPDATE reviews SET decision=?, note=?, answered=? WHERE client=? AND decision IS NULL AND expires>?",
            (data.decision, note, now, digest(data.token), now),
        )
        if not changed.rowcount:
            raise HTTPException(
                409, "Already answered or unavailable. Reload to check."
            )
    return {"saved": True, "note": note, "answered": now}


@router.post("/revoke")
def revoke(data: Key):
    with closing(connect()) as db, db:
        changed = db.execute("DELETE FROM reviews WHERE owner=?", (digest(data.token),))
        if not changed.rowcount:
            raise HTTPException(404, "Review unavailable.")
    return {"revoked": True}
