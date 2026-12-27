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


class Reply(Key):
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
    if data.decision == "Changes requested" and not data.note.strip():
        raise HTTPException(422, "Please describe the changes.")
    now = int(time.time())
    with closing(connect()) as db, db:
        changed = db.execute(
            "UPDATE reviews SET decision=?, note=?, answered=? WHERE client=? AND decision IS NULL AND expires>?",
            (data.decision, data.note.strip(), now, digest(data.token), now),
        )
        if not changed.rowcount:
            raise HTTPException(
                409, "Already answered or unavailable. Reload to check."
            )
    return {"saved": True}


@router.post("/revoke")
def revoke(data: Key):
    with closing(connect()) as db, db:
        changed = db.execute("DELETE FROM reviews WHERE owner=?", (digest(data.token),))
        if not changed.rowcount:
            raise HTTPException(404, "Review unavailable.")
    return {"revoked": True}
