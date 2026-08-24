from __future__ import annotations

import uuid

from fastapi.testclient import TestClient

from app.config import settings
from app.db import SessionLocal, User
from app.main import app
from app.auth import hash_password, verify_password
from sqlalchemy import select


def unique_email(prefix: str = "u") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}@example.com"


def register(client: TestClient, email: str | None = None, password: str = "password123", name: str = "Tester"):
    email = email or unique_email()
    res = client.post(
        "/api/auth/register",
        json={"email": email, "password": password, "displayName": name},
    )
    return res, email


class TestHealth:
    def test_health(self):
        with TestClient(app) as client:
            res = client.get("/api/health")
            assert res.status_code == 200
            body = res.json()
            assert body["ok"] is True
            assert "time" in body


class TestAuth:
    def test_register_sets_cookie_and_returns_user(self):
        with TestClient(app) as client:
            res, email = register(client, name="Alice")
            assert res.status_code == 201, res.text
            body = res.json()["user"]
            assert body["email"] == email
            assert body["displayName"] == "Alice"
            assert settings.session_cookie in res.cookies
            assert "password" not in body
            assert "password_hash" not in body

    def test_duplicate_email_409(self):
        with TestClient(app) as client:
            email = unique_email("dup")
            first, _ = register(client, email=email)
            assert first.status_code == 201
            second, _ = register(client, email=email)
            assert second.status_code == 409
            assert second.json()["error"]["code"] == "EMAIL_TAKEN"

    def test_short_password_rejected(self):
        with TestClient(app) as client:
            res = client.post(
                "/api/auth/register",
                json={"email": unique_email(), "password": "short", "displayName": "X"},
            )
            assert res.status_code == 400

    def test_login_success_and_failure(self):
        with TestClient(app) as client:
            email = unique_email("login")
            register(client, email=email, password="password123")
            client.cookies.clear()

            bad = client.post("/api/auth/login", json={"email": email, "password": "wrongpass1"})
            assert bad.status_code == 401
            assert bad.json()["error"]["code"] == "INVALID_CREDENTIALS"

            ok = client.post("/api/auth/login", json={"email": email, "password": "password123"})
            assert ok.status_code == 200
            assert settings.session_cookie in ok.cookies

    def test_me_requires_session(self):
        with TestClient(app) as client:
            anon = client.get("/api/auth/me")
            assert anon.status_code == 401

            register(client, name="Me")
            me = client.get("/api/auth/me")
            assert me.status_code == 200
            assert me.json()["user"]["displayName"] == "Me"

    def test_logout_clears_session(self):
        with TestClient(app) as client:
            register(client)
            assert client.get("/api/auth/me").status_code == 200
            out = client.post("/api/auth/logout")
            assert out.status_code == 200
            assert out.json()["ok"] is True
            assert client.get("/api/auth/me").status_code == 401

    def test_password_is_hashed_in_db(self):
        with TestClient(app) as client:
            email = unique_email("hash")
            register(client, email=email, password="password123")
            db = SessionLocal()
            try:
                user = db.scalar(select(User).where(User.email == email))
                assert user is not None
                assert user.password_hash != "password123"
                assert verify_password("password123", user.password_hash)
            finally:
                db.close()


class TestMeetings:
    def test_create_instant_meeting(self):
        with TestClient(app) as client:
            register(client)
            created = client.post("/api/meetings", json={"title": "Standup", "scheduledStartAt": None})
            assert created.status_code == 201, created.text
            meeting = created.json()["meeting"]
            assert meeting["status"] == "live"
            assert len(meeting["code"]) == 9
            assert meeting["inviteLink"].startswith("/meeting/")
            assert meeting["startedAt"]

    def test_schedule_future_and_reject_past(self):
        with TestClient(app) as client:
            register(client)
            future = client.post(
                "/api/meetings",
                json={
                    "title": "Office Hours",
                    "scheduledStartAt": "2099-06-01T15:00:00.000Z",
                    "durationMinutes": 45,
                },
            )
            assert future.status_code == 201
            assert future.json()["meeting"]["status"] == "scheduled"

            past = client.post(
                "/api/meetings",
                json={"title": "Too Late", "scheduledStartAt": "2020-01-01T00:00:00.000Z"},
            )
            assert past.status_code == 400
            assert past.json()["error"]["code"] == "VALIDATION"

    def test_get_meeting_and_dashed_code(self):
        with TestClient(app) as client:
            register(client)
            code = client.post("/api/meetings", json={"title": "A"}).json()["meeting"]["code"]
            dashed = f"{code[0:3]}-{code[3:6]}-{code[6:9]}"
            got = client.get(f"/api/meetings/{dashed}")
            assert got.status_code == 200
            assert got.json()["meeting"]["code"] == code

            missing = client.get("/api/meetings/DOESNOTEX")
            assert missing.status_code == 404

    def test_join_leave_end_flow(self):
        with TestClient(app) as host:
            register(host, name="Host")
            code = host.post("/api/meetings", json={"title": "Call"}).json()["meeting"]["code"]

            joined = host.post(f"/api/meetings/{code}/join", json={"displayNameOverride": "Hosty"})
            assert joined.status_code == 200
            assert joined.json()["participant"]["displayName"] == "Hosty"
            assert joined.json()["participant"]["role"] == "host"

            left = host.post(f"/api/meetings/{code}/leave")
            assert left.status_code == 200

            # rejoin
            assert host.post(f"/api/meetings/{code}/join", json={}).status_code == 200

            ended = host.post(f"/api/meetings/{code}/end")
            assert ended.status_code == 200
            assert ended.json()["meeting"]["status"] == "ended"

            # idempotent end
            again = host.post(f"/api/meetings/{code}/end")
            assert again.status_code == 200

            # join ended
            blocked = host.post(f"/api/meetings/{code}/join", json={})
            assert blocked.status_code == 409
            assert blocked.json()["error"]["code"] == "MEETING_ENDED"

    def test_non_host_cannot_end(self):
        with TestClient(app) as host, TestClient(app) as guest:
            register(host, name="Host")
            code = host.post("/api/meetings", json={"title": "Private"}).json()["meeting"]["code"]

            register(guest, name="Guest")
            assert guest.post(f"/api/meetings/{code}/join", json={}).status_code == 200
            forbidden = guest.post(f"/api/meetings/{code}/end")
            assert forbidden.status_code == 403
            assert forbidden.json()["error"]["code"] == "FORBIDDEN"

    def test_meeting_full_at_max_participants(self):
        with TestClient(app) as host:
            register(host, name="Host")
            code = host.post("/api/meetings", json={"title": "Full"}).json()["meeting"]["code"]
            assert host.post(f"/api/meetings/{code}/join", json={}).status_code == 200

            # Fill up to max (host already counts as 1)
            for i in range(settings.max_participants - 1):
                with TestClient(app) as peer:
                    register(peer, name=f"P{i}")
                    res = peer.post(f"/api/meetings/{code}/join", json={})
                    assert res.status_code == 200, res.text

            with TestClient(app) as extra:
                register(extra, name="Overflow")
                full = extra.post(f"/api/meetings/{code}/join", json={})
                assert full.status_code == 409
                assert full.json()["error"]["code"] == "MEETING_FULL"

    def test_scheduled_join_goes_live(self):
        with TestClient(app) as client:
            register(client)
            code = client.post(
                "/api/meetings",
                json={"title": "Later", "scheduledStartAt": "2099-08-01T12:00:00.000Z"},
            ).json()["meeting"]["code"]
            assert client.get(f"/api/meetings/{code}").json()["meeting"]["status"] == "scheduled"
            joined = client.post(f"/api/meetings/{code}/join", json={})
            assert joined.status_code == 200
            assert joined.json()["meeting"]["status"] == "live"

    def test_history_and_dashboard(self):
        with TestClient(app) as client:
            register(client, name="Historian")
            live = client.post("/api/meetings", json={"title": "Live One"}).json()["meeting"]
            client.post(f"/api/meetings/{live['code']}/join", json={})
            client.post(f"/api/meetings/{live['code']}/end")

            client.post(
                "/api/meetings",
                json={"title": "Upcoming One", "scheduledStartAt": "2099-12-01T10:00:00.000Z"},
            )

            hist = client.get("/api/meetings/history")
            assert hist.status_code == 200
            titles = {i["title"] for i in hist.json()["items"]}
            assert "Live One" in titles

            dash = client.get("/api/dashboard")
            assert dash.status_code == 200
            body = dash.json()
            assert "upcoming" in body and "recent" in body
            assert body["user"]["displayName"]


class TestWebRtc:
    def test_webrtc_config(self):
        with TestClient(app) as client:
            register(client)
            res = client.get("/api/webrtc/config")
            assert res.status_code == 200
            body = res.json()
            assert body["topology"] == "mesh-p2p"
            assert body["maxParticipants"] == settings.max_participants
            assert body["iceServers"]


class TestChatHistory:
    def test_chat_persisted_and_listed(self):
        with TestClient(app) as client:
            register(client, name="Chatter")
            code = client.post("/api/meetings", json={"title": "Chat Room"}).json()["meeting"]["code"]
            client.post(f"/api/meetings/{code}/join", json={})

            # Persist via DB helper path used by websocket
            from app.db import SessionLocal
            from app.meetings import get_meeting_by_code, save_chat
            from app.auth import get_session_user
            from app.config import settings as cfg

            db = SessionLocal()
            try:
                sid = client.cookies.get(cfg.session_cookie)
                user = get_session_user(db, sid)
                meeting = get_meeting_by_code(db, code)
                assert user and meeting
                save_chat(db, meeting=meeting, user=user, body="Hello room")
                save_chat(db, meeting=meeting, user=user, body="Second line")
            finally:
                db.close()

            res = client.get(f"/api/meetings/{code}/chat")
            assert res.status_code == 200
            items = res.json()["items"]
            assert len(items) >= 2
            assert items[-1]["body"] == "Second line"
            assert items[0]["displayName"]


class TestGuestMode:
    def test_guest_can_create_meeting_without_register(self):
        """PDF: no login required — mint guest session on first API call."""
        with TestClient(app) as client:
            created = client.post("/api/meetings", json={"title": "Guest Call", "scheduledStartAt": None})
            assert created.status_code == 201, created.text
            assert settings.session_cookie in client.cookies
            assert created.json()["meeting"]["status"] == "live"
