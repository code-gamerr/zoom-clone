from __future__ import annotations

import secrets
from datetime import timedelta, timezone

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from .config import settings
from .db import ChatMessage, Meeting, MeetingParticipant, User, iso_utc, utcnow
from .errors import api_error, conflict, forbidden, validation_error

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def generate_meeting_code() -> str:
    return "".join(secrets.choice(CODE_ALPHABET) for _ in range(9))


def normalize_code(code: str) -> str:
    return code.replace("-", "").replace(" ", "").upper()


def display_code(code: str) -> str:
    c = normalize_code(code)
    if len(c) == 9:
        return f"{c[0:3]}-{c[3:6]}-{c[6:9]}"
    return c


def invite_link_for(code: str) -> str:
    return f"/meeting/{normalize_code(code)}"


def active_participant_count(db: Session, meeting_id: int) -> int:
    return (
        db.scalar(
            select(func.count())
            .select_from(MeetingParticipant)
            .where(
                MeetingParticipant.meeting_id == meeting_id,
                MeetingParticipant.left_at.is_(None),
            )
        )
        or 0
    )


def meeting_to_dict(meeting: Meeting, db: Session, *, include_counts: bool = True) -> dict:
    host_name = meeting.host.display_name if meeting.host else None
    data = {
        "id": meeting.id,
        "code": meeting.code,
        "title": meeting.title,
        "description": meeting.description,
        "status": meeting.status,
        "hostUserId": meeting.host_user_id,
        "hostDisplayName": host_name,
        "scheduledStartAt": iso_utc(meeting.scheduled_start_at),
        "durationMinutes": meeting.duration_minutes,
        "inviteLink": meeting.invite_link or invite_link_for(meeting.code),
        "createdAt": iso_utc(meeting.created_at) or "",
        "startedAt": iso_utc(meeting.started_at),
        "endedAt": iso_utc(meeting.ended_at),
        "locked": bool(getattr(meeting, "locked", 0)),
    }
    if include_counts:
        data["participantCount"] = active_participant_count(db, meeting.id)
        data["maxParticipants"] = settings.max_participants
    return data


def get_meeting_by_code(db: Session, code: str) -> Meeting | None:
    normalized = normalize_code(code)
    return db.scalar(
        select(Meeting)
        .options(joinedload(Meeting.host), joinedload(Meeting.participants))
        .where(Meeting.code == normalized)
    )


def create_meeting(
    db: Session,
    *,
    host: User,
    title: str,
    description: str | None = None,
    scheduled_start_at=None,
    duration_minutes: int | None = None,
) -> Meeting:
    title = title.strip()
    if not title or len(title) > 120:
        validation_error("Invalid title", fields={"title": "invalid"})

    now = utcnow()
    if scheduled_start_at is not None:
        start = scheduled_start_at
        if start.tzinfo is None:
            start = start.replace(tzinfo=timezone.utc)
        if start < now - timedelta(minutes=1):
            validation_error(
                "scheduledStartAt must be in the future",
                fields={"scheduledStartAt": "past"},
            )
        status = "scheduled"
        started_at = None
        scheduled = start
    else:
        status = "live"
        started_at = now
        scheduled = None

    meeting = None
    for _ in range(5):
        code = generate_meeting_code()
        if db.scalar(select(Meeting.id).where(Meeting.code == code)):
            continue
        meeting = Meeting(
            code=code,
            title=title,
            description=(description or "").strip() or None,
            host_user_id=host.id,
            status=status,
            scheduled_start_at=scheduled,
            duration_minutes=duration_minutes,
            invite_link=invite_link_for(code),
            started_at=started_at,
        )
        db.add(meeting)
        db.flush()
        break
    if meeting is None:
        api_error(500, "CODE_COLLISION", "Could not allocate meeting code")

    # Host ownership row for history; left_at set until they enter the room.
    db.add(
        MeetingParticipant(
            meeting_id=meeting.id,
            user_id=host.id,
            role="host",
            display_name_override=None,
            left_at=now,
        )
    )
    db.commit()
    return get_meeting_by_code(db, meeting.code)  # type: ignore[return-value]


def join_meeting(
    db: Session,
    *,
    meeting: Meeting,
    user: User,
    display_name_override: str | None = None,
) -> tuple[Meeting, MeetingParticipant]:
    if meeting.status == "ended":
        conflict("MEETING_ENDED", "Meeting has ended")

    is_host = meeting.host_user_id == user.id
    existing = db.scalar(
        select(MeetingParticipant).where(
            MeetingParticipant.meeting_id == meeting.id,
            MeetingParticipant.user_id == user.id,
        )
    )
    already_active = existing is not None and existing.left_at is None

    # Lock blocks late joiners / re-entry after leave; people already in stay.
    if bool(getattr(meeting, "locked", 0)) and not is_host and not already_active:
        api_error(403, "MEETING_LOCKED", "Meeting is locked by the host")

    active = active_participant_count(db, meeting.id)
    if not already_active and active >= settings.max_participants:
        conflict("MEETING_FULL", f"Meeting is full (max {settings.max_participants}).")

    if meeting.status == "scheduled":
        meeting.status = "live"
        meeting.started_at = utcnow()

    role = "host" if meeting.host_user_id == user.id else "participant"
    if existing:
        existing.left_at = None
        existing.joined_at = utcnow()
        existing.role = role
        if display_name_override is not None:
            existing.display_name_override = display_name_override.strip()
        participant = existing
    else:
        participant = MeetingParticipant(
            meeting_id=meeting.id,
            user_id=user.id,
            role=role,
            display_name_override=display_name_override.strip() if display_name_override else None,
        )
        db.add(participant)

    db.commit()
    db.refresh(participant)
    meeting = get_meeting_by_code(db, meeting.code)  # type: ignore[assignment]
    return meeting, participant


def leave_meeting(db: Session, *, meeting: Meeting, user: User) -> None:
    row = db.scalar(
        select(MeetingParticipant).where(
            MeetingParticipant.meeting_id == meeting.id,
            MeetingParticipant.user_id == user.id,
            MeetingParticipant.left_at.is_(None),
        )
    )
    if row:
        row.left_at = utcnow()
        db.commit()


def end_meeting(db: Session, *, meeting: Meeting, user: User) -> Meeting:
    if meeting.host_user_id != user.id:
        forbidden("Only the host can end the meeting")
    if meeting.status != "ended":
        meeting.status = "ended"
        meeting.ended_at = utcnow()
        for p in meeting.participants:
            if p.left_at is None:
                p.left_at = meeting.ended_at
        db.commit()
        db.refresh(meeting)
    return meeting


def set_meeting_locked(db: Session, *, meeting: Meeting, user: User, locked: bool) -> Meeting:
    if meeting.host_user_id != user.id:
        forbidden("Only the host can lock the meeting")
    meeting.locked = 1 if locked else 0
    db.commit()
    db.refresh(meeting)
    return meeting


def history_for_user(db: Session, user: User, *, limit: int = 50, offset: int = 0) -> list[dict]:
    limit = max(1, min(limit, 100))
    offset = max(0, offset)
    rows = db.execute(
        select(Meeting, MeetingParticipant)
        .join(MeetingParticipant, MeetingParticipant.meeting_id == Meeting.id)
        .where(MeetingParticipant.user_id == user.id)
        .order_by(
            func.coalesce(Meeting.ended_at, Meeting.started_at, Meeting.created_at).desc()
        )
        .limit(limit)
        .offset(offset)
    ).all()

    items = []
    for meeting, participant in rows:
        items.append(
            {
                "id": meeting.id,
                "code": meeting.code,
                "title": meeting.title,
                "status": meeting.status,
                "role": participant.role,
                "scheduledStartAt": iso_utc(meeting.scheduled_start_at),
                "durationMinutes": meeting.duration_minutes,
                "createdAt": iso_utc(meeting.created_at) or "",
                "startedAt": iso_utc(meeting.started_at),
                "endedAt": iso_utc(meeting.ended_at),
                "joinedAt": iso_utc(participant.joined_at),
                "leftAt": iso_utc(participant.left_at),
            }
        )
    return items


def upcoming_meetings(db: Session, user: User, *, limit: int = 20) -> list[dict]:
    rows = db.scalars(
        select(Meeting)
        .options(joinedload(Meeting.host))
        .where(
            Meeting.host_user_id == user.id,
            Meeting.status == "scheduled",
        )
        .order_by(Meeting.scheduled_start_at.asc())
        .limit(limit)
    ).unique().all()
    return [meeting_to_dict(m, db) for m in rows]


def recent_meetings(db: Session, user: User, *, limit: int = 20) -> list[dict]:
    rows = db.execute(
        select(Meeting)
        .join(MeetingParticipant, MeetingParticipant.meeting_id == Meeting.id)
        .options(joinedload(Meeting.host))
        .where(
            MeetingParticipant.user_id == user.id,
            or_(Meeting.status == "ended", Meeting.status == "live"),
        )
        .order_by(func.coalesce(Meeting.ended_at, Meeting.started_at, Meeting.created_at).desc())
        .limit(limit)
    ).unique().scalars().all()
    return [meeting_to_dict(m, db) for m in rows]


def participant_display_name(p: MeetingParticipant) -> str:
    if p.display_name_override:
        return p.display_name_override
    return p.user.display_name if p.user else "Guest"


def save_chat(db: Session, *, meeting: Meeting, user: User, body: str) -> ChatMessage:
    text = body.strip()
    if not text or len(text) > 1000:
        validation_error("Invalid chat body")
    msg = ChatMessage(meeting_id=meeting.id, user_id=user.id, body=text)
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


def list_chat_messages(db: Session, meeting: Meeting, *, limit: int = 100) -> list[dict]:
    """Recent chat for late joiners (oldest → newest)."""
    limit = max(1, min(limit, 200))
    rows = db.scalars(
        select(ChatMessage)
        .options(joinedload(ChatMessage.user))
        .where(ChatMessage.meeting_id == meeting.id)
        .order_by(ChatMessage.id.desc())
        .limit(limit)
    ).all()
    rows = list(reversed(rows))
    out: list[dict] = []
    for msg in rows:
        display = msg.user.display_name if msg.user else "Guest"
        out.append(
            {
                "id": msg.id,
                "code": meeting.code,
                "userId": msg.user_id,
                "displayName": display,
                "body": msg.body,
                "createdAt": iso_utc(msg.created_at),
            }
        )
    return out
