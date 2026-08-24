from __future__ import annotations

from datetime import timedelta

from sqlalchemy import func, select

from .auth import hash_password
from .config import settings
from .db import Meeting, MeetingParticipant, SessionLocal, User, init_db, utcnow
from .meetings import generate_meeting_code, invite_link_for


SEED_USERS = [
    {
        "email": settings.default_user_email,
        "display_name": "Arnav Singh",
        "password": "password123",
    },
]


def seed() -> None:
    init_db()
    db = SessionLocal()
    try:
        for item in SEED_USERS:
            email = item["email"].lower()
            existing = db.scalar(select(User).where(func.lower(User.email) == email))
            if existing:
                continue
            db.add(
                User(
                    email=email,
                    display_name=item["display_name"],
                    password_hash=hash_password(item["password"]),
                )
            )
        db.commit()

        host = db.scalar(select(User).where(func.lower(User.email) == settings.default_user_email))
        if not host:
            return

        has_scheduled = db.scalar(
            select(Meeting.id).where(Meeting.host_user_id == host.id, Meeting.status == "scheduled")
        )
        if not has_scheduled:
            code = generate_meeting_code()
            start = utcnow() + timedelta(days=1)
            meeting = Meeting(
                code=code,
                title="Weekly Standup",
                description="Seeded upcoming meeting",
                host_user_id=host.id,
                status="scheduled",
                scheduled_start_at=start,
                duration_minutes=30,
                invite_link=invite_link_for(code),
            )
            db.add(meeting)
            db.flush()
            db.add(
                MeetingParticipant(
                    meeting_id=meeting.id,
                    user_id=host.id,
                    role="host",
                    left_at=utcnow(),
                )
            )

        has_recent = db.scalar(
            select(Meeting.id).where(Meeting.host_user_id == host.id, Meeting.status == "ended")
        )
        if not has_recent:
            code = generate_meeting_code()
            ended = utcnow() - timedelta(hours=2)
            started = ended - timedelta(minutes=25)
            meeting = Meeting(
                code=code,
                title="Product Sync",
                description="Seeded recent meeting",
                host_user_id=host.id,
                status="ended",
                started_at=started,
                ended_at=ended,
                duration_minutes=30,
                invite_link=invite_link_for(code),
            )
            db.add(meeting)
            db.flush()
            db.add(
                MeetingParticipant(
                    meeting_id=meeting.id,
                    user_id=host.id,
                    role="host",
                    joined_at=started,
                    left_at=ended,
                )
            )

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed()
    print("Database seeded.")
