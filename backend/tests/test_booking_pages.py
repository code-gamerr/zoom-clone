from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.main import app


def unique_email(prefix: str = "bp") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}@example.com"


def register(client: TestClient, name: str = "Arnav Singh"):
    email = unique_email()
    res = client.post(
        "/api/auth/register",
        json={"email": email, "password": "password123", "displayName": name},
    )
    assert res.status_code == 201, res.text
    return res


def future_iso(*, hours: int = 24) -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).isoformat()


class TestBookingPages:
    def test_guest_gets_default_page(self):
        with TestClient(app) as client:
            res = client.get("/api/booking-pages", params={"preferredName": "Arnav Singh"})
            assert res.status_code == 200, res.text
            body = res.json()
            assert body["displayName"] == "Arnav Singh"
            assert body["slug"] == "arnavsingh"
            assert len(body["items"]) == 1
            assert body["items"][0]["name"] == "30 mins with Arnav"
            assert body["items"][0]["kind"] == "one-to-one"
            assert body["checklist"]["connectCalendar"] is False

    def test_create_update_delete_page(self):
        with TestClient(app) as client:
            register(client)
            created = client.post(
                "/api/booking-pages",
                json={
                    "name": "45 mins with Arnav",
                    "durationMins": 45,
                    "kind": "one-to-one",
                    "color": "#00aa00",
                },
            )
            assert created.status_code == 201, created.text
            page = created.json()["bookingPage"]
            assert page["durationMins"] == 45
            page_id = page["id"]

            patched = client.patch(
                f"/api/booking-pages/{page_id}",
                json={"enabled": False, "name": "Focus block"},
            )
            assert patched.status_code == 200
            assert patched.json()["bookingPage"]["enabled"] is False
            assert patched.json()["bookingPage"]["name"] == "Focus block"

            deleted = client.delete(f"/api/booking-pages/{page_id}")
            assert deleted.status_code == 200
            assert deleted.json()["ok"] is True

            missing = client.get(f"/api/booking-pages/{page_id}")
            assert missing.status_code == 404

    def test_checklist_persists(self):
        with TestClient(app) as client:
            register(client)
            put = client.put(
                "/api/booking-pages/checklist",
                json={"done": {"connectCalendar": True, "bookTestMeeting": True}},
            )
            assert put.status_code == 200
            assert put.json()["done"]["connectCalendar"] is True
            assert put.json()["done"]["bookTestMeeting"] is True
            assert put.json()["done"]["addBranding"] is False

            got = client.get("/api/booking-pages/checklist")
            assert got.status_code == 200
            assert got.json()["done"]["connectCalendar"] is True

    def test_public_book_creates_meeting_and_events(self):
        with TestClient(app) as client:
            register(client, name="Arnav Singh")
            pages = client.get("/api/booking-pages", params={"preferredName": "Arnav Singh"}).json()
            page_id = pages["items"][0]["id"]
            slug = pages["slug"]

            public = client.get(f"/api/booking-pages/public/{slug}")
            assert public.status_code == 200
            assert public.json()["displayName"] == "Arnav Singh"
            assert len(public.json()["pages"]) >= 1

            starts = future_iso(hours=26)
            booked = client.post(
                f"/api/booking-pages/public/{slug}/{page_id}/book",
                json={
                    "inviteeName": "Guest User",
                    "inviteeEmail": "guest@example.com",
                    "startsAt": starts,
                },
            )
            assert booked.status_code == 201, booked.text
            event = booked.json()["event"]
            assert event["inviteeName"] == "Guest User"
            assert event["meetingId"]
            assert event["meetingCode"]
            assert event["inviteLink"]
            assert event["inviteLink"].startswith("/meeting/")
            assert event["startsAt"]
            assert event["durationMins"] == 30

            events = client.get("/api/booking-pages/events")
            assert events.status_code == 200
            items = events.json()["items"]
            assert len(items) == 1
            assert items[0]["bookingPageId"] == page_id
            assert items[0]["meetingCode"] == event["meetingCode"]

            meeting = client.get(f"/api/meetings/{event['meetingCode']}")
            assert meeting.status_code == 200
            assert meeting.json()["meeting"]["status"] == "scheduled"

    def test_invalid_kind_rejected(self):
        with TestClient(app) as client:
            register(client)
            res = client.post(
                "/api/booking-pages",
                json={"name": "Bad", "kind": "not-a-kind"},
            )
            assert res.status_code == 400
            assert res.json()["error"]["code"] == "VALIDATION"

    def test_invalid_color_rejected(self):
        with TestClient(app) as client:
            register(client)
            res = client.post(
                "/api/booking-pages",
                json={"name": "Bad color", "color": "blue"},
            )
            assert res.status_code == 400
            assert res.json()["error"]["code"] == "VALIDATION"

    def test_plan_limit_three_pages(self):
        with TestClient(app) as client:
            register(client)
            # Seeded default = 1; create two more OK; fourth fails
            seeded = client.get("/api/booking-pages")
            assert seeded.status_code == 200
            assert len(seeded.json()["items"]) == 1
            for i in range(2):
                res = client.post(
                    "/api/booking-pages",
                    json={"name": f"Extra {i}", "color": "#112233"},
                )
                assert res.status_code == 201, res.text
            denied = client.post(
                "/api/booking-pages",
                json={"name": "Over limit", "color": "#112233"},
            )
            assert denied.status_code == 400
            assert denied.json()["error"]["code"] == "PLAN_LIMIT"

    def test_past_and_overlap_book_rejected(self):
        with TestClient(app) as client:
            register(client, name="Arnav Singh")
            pages = client.get("/api/booking-pages").json()
            page_id = pages["items"][0]["id"]
            slug = pages["slug"]

            past = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
            past_res = client.post(
                f"/api/booking-pages/public/{slug}/{page_id}/book",
                json={"inviteeName": "Late", "startsAt": past},
            )
            assert past_res.status_code == 400

            starts = future_iso(hours=48)
            ok = client.post(
                f"/api/booking-pages/public/{slug}/{page_id}/book",
                json={"inviteeName": "First", "startsAt": starts},
            )
            assert ok.status_code == 201, ok.text

            overlap = (
                datetime.fromisoformat(starts.replace("Z", "+00:00")) + timedelta(minutes=10)
            ).isoformat()
            conflict = client.post(
                f"/api/booking-pages/public/{slug}/{page_id}/book",
                json={"inviteeName": "Second", "startsAt": overlap},
            )
            assert conflict.status_code == 409
            assert conflict.json()["error"]["code"] == "SLOT_CONFLICT"

    def test_cancel_event_ends_scheduled_meeting(self):
        with TestClient(app) as client:
            register(client, name="Arnav Singh")
            pages = client.get("/api/booking-pages").json()
            page_id = pages["items"][0]["id"]
            slug = pages["slug"]
            booked = client.post(
                f"/api/booking-pages/public/{slug}/{page_id}/book",
                json={"inviteeName": "Cancel Me", "startsAt": future_iso(hours=72)},
            )
            assert booked.status_code == 201, booked.text
            event = booked.json()["event"]

            cancelled = client.patch(
                f"/api/booking-pages/events/{event['id']}",
                json={"status": "cancelled"},
            )
            assert cancelled.status_code == 200
            assert cancelled.json()["event"]["status"] == "cancelled"

            meeting = client.get(f"/api/meetings/{event['meetingCode']}")
            assert meeting.status_code == 200
            assert meeting.json()["meeting"]["status"] == "ended"

    def test_delete_all_pages_does_not_reseed(self):
        with TestClient(app) as client:
            register(client)
            pages = client.get("/api/booking-pages").json()["items"]
            assert len(pages) == 1
            deleted = client.delete(f"/api/booking-pages/{pages[0]['id']}")
            assert deleted.status_code == 200
            again = client.get("/api/booking-pages").json()
            assert again["items"] == []

    def test_disabled_page_not_bookable(self):
        with TestClient(app) as client:
            register(client, name="Arnav Singh")
            pages = client.get("/api/booking-pages").json()
            page_id = pages["items"][0]["id"]
            slug = pages["slug"]
            client.patch(f"/api/booking-pages/{page_id}", json={"enabled": False})
            public = client.get(f"/api/booking-pages/public/{slug}").json()
            assert public["pages"] == []
            booked = client.post(
                f"/api/booking-pages/public/{slug}/{page_id}/book",
                json={"inviteeName": "Nope", "startsAt": future_iso()},
            )
            assert booked.status_code == 404
