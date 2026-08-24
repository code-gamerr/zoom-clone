from __future__ import annotations

import re
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from .db import (
    BOOKING_KINDS,
    BookingChecklist,
    BookingEvent,
    BookingPage,
    Meeting,
    User,
    iso_utc,
    utcnow,
)
from .meetings import create_meeting, end_meeting, invite_link_for

CHECKLIST_STEPS = (
    "connectCalendar",
    "bookTestMeeting",
    "addEmailSignature",
    "addBranding",
    "personalizeLink",
)

DEFAULT_COLOR = "#0099ff"
MAX_PAGES_PER_USER = 3
MAX_BOOK_AHEAD_DAYS = 365
COLOR_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def new_booking_id() -> str:
    return f"bp-{secrets.token_hex(10)}"


def new_event_id() -> str:
    return f"be-{secrets.token_hex(10)}"


def slug_from_name(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "", name.strip().lower())[:24]
    return s or "you"


def booking_page_to_dict(page: BookingPage) -> dict:
    return {
        "id": page.id,
        "name": page.name,
        "durationMins": page.duration_mins,
        "kind": page.kind,
        "color": page.color,
        "enabled": bool(page.enabled),
        "sortOrder": page.sort_order,
        "createdAt": iso_utc(page.created_at),
        "updatedAt": iso_utc(page.updated_at),
    }


def booking_event_to_dict(event: BookingEvent, page: BookingPage | None = None) -> dict:
    page = page or event.booking_page
    meeting = event.meeting
    invite_link = None
    meeting_code = None
    if meeting is not None:
        meeting_code = meeting.code
        invite_link = meeting.invite_link or invite_link_for(meeting.code)
    return {
        "id": event.id,
        "bookingPageId": event.booking_page_id,
        "bookingPageName": page.name if page else None,
        "inviteeName": event.invitee_name,
        "inviteeEmail": event.invitee_email,
        "startsAt": iso_utc(event.starts_at),
        "durationMins": page.duration_mins if page else (meeting.duration_minutes if meeting else None),
        "status": event.status,
        "meetingId": event.meeting_id,
        "meetingCode": meeting_code,
        "inviteLink": invite_link,
        "createdAt": iso_utc(event.created_at),
    }


def validate_kind(kind: str) -> str:
    if kind not in BOOKING_KINDS:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "VALIDATION",
                "message": "Invalid booking kind",
                "fields": {"kind": "invalid"},
            },
        )
    return kind


def validate_color(color: str) -> str:
    cleaned = (color or "").strip()
    if not COLOR_RE.match(cleaned):
        raise HTTPException(
            status_code=400,
            detail={
                "code": "VALIDATION",
                "message": "Color must be a hex value like #0099ff",
                "fields": {"color": "invalid"},
            },
        )
    return cleaned.lower()


def validate_duration(duration_mins: int) -> int:
    if duration_mins < 5 or duration_mins > 480:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "VALIDATION",
                "message": "Duration must be between 5 and 480 minutes",
                "fields": {"durationMins": "invalid"},
            },
        )
    return duration_mins


def ensure_default_pages(
    db: Session, user: User, *, preferred_name: str | None = None
) -> list[BookingPage]:
    rows = list(
        db.scalars(
            select(BookingPage)
            .where(BookingPage.user_id == user.id)
            .order_by(BookingPage.sort_order.asc(), BookingPage.created_at.asc())
        ).all()
    )
    if rows:
        if not getattr(user, "scheduler_seeded", 0):
            user.scheduler_seeded = 1
            db.commit()
        return rows

    # After first seed, empty list stays empty (user deleted all pages).
    if getattr(user, "scheduler_seeded", 0):
        return []

    label = (preferred_name or user.display_name or "You").strip() or "You"
    first = label.split()[0] or "You"
    page = BookingPage(
        id=new_booking_id(),
        user_id=user.id,
        name=f"30 mins with {first}",
        duration_mins=30,
        kind="one-to-one",
        color=DEFAULT_COLOR,
        enabled=1,
        sort_order=0,
    )
    user.scheduler_seeded = 1
    db.add(page)
    db.commit()
    db.refresh(page)
    return [page]


def list_pages(db: Session, user: User, *, preferred_name: str | None = None) -> list[dict]:
    pages = ensure_default_pages(db, user, preferred_name=preferred_name)
    return [booking_page_to_dict(p) for p in pages]


def get_owned_page(db: Session, user: User, page_id: str) -> BookingPage:
    page = db.get(BookingPage, page_id)
    if not page or page.user_id != user.id:
        raise HTTPException(
            status_code=404,
            detail={"code": "BOOKING_PAGE_NOT_FOUND", "message": "Booking page not found"},
        )
    return page


def create_page(
    db: Session,
    user: User,
    *,
    name: str,
    duration_mins: int = 30,
    kind: str = "one-to-one",
    color: str = DEFAULT_COLOR,
    enabled: bool = True,
) -> BookingPage:
    kind = validate_kind(kind)
    duration_mins = validate_duration(duration_mins)
    color = validate_color(color or DEFAULT_COLOR)
    cleaned = name.strip()
    if not cleaned:
        first = (user.display_name or "You").strip().split()[0] or "You"
        cleaned = f"30 mins with {first}"
    if len(cleaned) > 120:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "VALIDATION",
                "message": "Name is too long",
                "fields": {"name": "too_long"},
            },
        )

    existing = list(
        db.scalars(select(BookingPage).where(BookingPage.user_id == user.id)).all()
    )
    if len(existing) >= MAX_PAGES_PER_USER:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "PLAN_LIMIT",
                "message": f"Basic plan allows up to {MAX_PAGES_PER_USER} booking pages",
            },
        )

    user.scheduler_seeded = 1
    page = BookingPage(
        id=new_booking_id(),
        user_id=user.id,
        name=cleaned[:120],
        duration_mins=duration_mins,
        kind=kind,
        color=color,
        enabled=1 if enabled else 0,
        sort_order=len(existing),
    )
    db.add(page)
    db.commit()
    db.refresh(page)
    return page


def update_page(
    db: Session,
    page: BookingPage,
    *,
    name: str | None = None,
    duration_mins: int | None = None,
    kind: str | None = None,
    color: str | None = None,
    enabled: bool | None = None,
    sort_order: int | None = None,
) -> BookingPage:
    if name is not None:
        cleaned = name.strip()
        if not cleaned:
            raise HTTPException(
                status_code=400,
                detail={
                    "code": "VALIDATION",
                    "message": "Name is required",
                    "fields": {"name": "required"},
                },
            )
        page.name = cleaned[:120]
    if duration_mins is not None:
        page.duration_mins = validate_duration(duration_mins)
    if kind is not None:
        page.kind = validate_kind(kind)
    if color is not None:
        page.color = validate_color(color)
    if enabled is not None:
        page.enabled = 1 if enabled else 0
    if sort_order is not None:
        page.sort_order = sort_order
    page.updated_at = utcnow()
    db.commit()
    db.refresh(page)
    return page


def _cancel_scheduled_meeting(db: Session, event: BookingEvent) -> None:
    if not event.meeting_id:
        return
    meeting = db.get(Meeting, event.meeting_id)
    if not meeting or meeting.status != "scheduled":
        return
    host = db.get(User, event.host_user_id)
    if host:
        end_meeting(db, meeting=meeting, user=host)


def delete_page(db: Session, page: BookingPage) -> None:
    events = list(
        db.scalars(
            select(BookingEvent).where(
                BookingEvent.booking_page_id == page.id,
                BookingEvent.status == "scheduled",
            )
        ).all()
    )
    for event in events:
        event.status = "cancelled"
        _cancel_scheduled_meeting(db, event)
    db.delete(page)
    db.commit()


def checklist_for_user(db: Session, user: User) -> dict[str, bool]:
    rows = db.scalars(select(BookingChecklist).where(BookingChecklist.user_id == user.id)).all()
    by_id = {r.step_id: bool(r.done) for r in rows}
    return {step: by_id.get(step, False) for step in CHECKLIST_STEPS}


def upsert_checklist(db: Session, user: User, done: dict[str, bool]) -> dict[str, bool]:
    unknown = [k for k in done if k not in CHECKLIST_STEPS]
    if unknown:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "VALIDATION",
                "message": "Unknown checklist step",
                "fields": {"done": f"invalid: {', '.join(unknown)}"},
            },
        )

    existing = {
        r.step_id: r
        for r in db.scalars(select(BookingChecklist).where(BookingChecklist.user_id == user.id)).all()
    }
    now = utcnow()
    for step, value in done.items():
        row = existing.get(step)
        if row:
            row.done = 1 if value else 0
            row.updated_at = now
        else:
            db.add(
                BookingChecklist(
                    user_id=user.id,
                    step_id=step,
                    done=1 if value else 0,
                    updated_at=now,
                )
            )
    db.commit()
    return checklist_for_user(db, user)


def list_events(db: Session, user: User) -> list[dict]:
    rows = db.scalars(
        select(BookingEvent)
        .options(joinedload(BookingEvent.booking_page), joinedload(BookingEvent.meeting))
        .where(BookingEvent.host_user_id == user.id)
        .order_by(BookingEvent.starts_at.asc())
    ).all()
    return [booking_event_to_dict(e) for e in rows]


def get_owned_event(db: Session, user: User, event_id: str) -> BookingEvent:
    event = db.scalar(
        select(BookingEvent)
        .options(joinedload(BookingEvent.booking_page), joinedload(BookingEvent.meeting))
        .where(BookingEvent.id == event_id)
    )
    if not event or event.host_user_id != user.id:
        raise HTTPException(
            status_code=404,
            detail={"code": "BOOKING_EVENT_NOT_FOUND", "message": "Booking event not found"},
        )
    return event


def cancel_event(db: Session, user: User, event: BookingEvent) -> BookingEvent:
    if event.status != "cancelled":
        event.status = "cancelled"
        _cancel_scheduled_meeting(db, event)
        db.commit()
    return get_owned_event(db, user, event.id)


def _normalize_starts_at(starts_at: datetime) -> datetime:
    if starts_at.tzinfo is None:
        return starts_at.replace(tzinfo=timezone.utc)
    return starts_at.astimezone(timezone.utc)


def _assert_slot_available(
    db: Session,
    *,
    host_user_id: int,
    starts_at: datetime,
    duration_mins: int,
) -> None:
    now = utcnow()
    if starts_at < now - timedelta(minutes=1):
        raise HTTPException(
            status_code=400,
            detail={
                "code": "VALIDATION",
                "message": "Start time must be in the future",
                "fields": {"startsAt": "past"},
            },
        )
    if starts_at > now + timedelta(days=MAX_BOOK_AHEAD_DAYS):
        raise HTTPException(
            status_code=400,
            detail={
                "code": "VALIDATION",
                "message": f"Start time must be within {MAX_BOOK_AHEAD_DAYS} days",
                "fields": {"startsAt": "too_far"},
            },
        )

    new_end = starts_at + timedelta(minutes=duration_mins)
    existing = db.scalars(
        select(BookingEvent)
        .options(joinedload(BookingEvent.booking_page))
        .where(
            BookingEvent.host_user_id == host_user_id,
            BookingEvent.status == "scheduled",
        )
    ).all()
    for other in existing:
        other_mins = other.booking_page.duration_mins if other.booking_page else 30
        other_start = _normalize_starts_at(other.starts_at)
        other_end = other_start + timedelta(minutes=other_mins)
        if starts_at < other_end and other_start < new_end:
            raise HTTPException(
                status_code=409,
                detail={
                    "code": "SLOT_CONFLICT",
                    "message": "That time overlaps an existing booking",
                },
            )


def create_event(
    db: Session,
    page: BookingPage,
    *,
    invitee_name: str,
    invitee_email: str | None,
    starts_at: datetime,
) -> BookingEvent:
    cleaned = invitee_name.strip()
    if not cleaned:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "VALIDATION",
                "message": "Invitee name is required",
                "fields": {"inviteeName": "required"},
            },
        )
    if not page.enabled:
        raise HTTPException(
            status_code=400,
            detail={"code": "BOOKING_DISABLED", "message": "This booking page is disabled"},
        )

    email = (invitee_email or "").strip() or None
    if email and not EMAIL_RE.match(email):
        raise HTTPException(
            status_code=400,
            detail={
                "code": "VALIDATION",
                "message": "Invalid invitee email",
                "fields": {"inviteeEmail": "invalid"},
            },
        )

    starts_at = _normalize_starts_at(starts_at)
    _assert_slot_available(
        db,
        host_user_id=page.user_id,
        starts_at=starts_at,
        duration_mins=page.duration_mins,
    )

    host = db.get(User, page.user_id)
    if not host:
        raise HTTPException(
            status_code=404,
            detail={"code": "HOST_NOT_FOUND", "message": "Host not found"},
        )

    title = f"{page.name} — {cleaned}"[:120]
    description_parts = [f"Booked via Scheduler for {cleaned}"]
    if email:
        description_parts.append(email)
    meeting = create_meeting(
        db,
        host=host,
        title=title,
        description="; ".join(description_parts),
        scheduled_start_at=starts_at,
        duration_minutes=page.duration_mins,
    )

    event = BookingEvent(
        id=new_event_id(),
        booking_page_id=page.id,
        host_user_id=page.user_id,
        meeting_id=meeting.id,
        invitee_name=cleaned[:80],
        invitee_email=email,
        starts_at=starts_at,
        status="scheduled",
    )
    db.add(event)
    db.commit()
    return db.scalar(
        select(BookingEvent)
        .options(joinedload(BookingEvent.booking_page), joinedload(BookingEvent.meeting))
        .where(BookingEvent.id == event.id)
    )  # type: ignore[return-value]


def find_user_by_slug(db: Session, slug: str) -> User | None:
    target = slug_from_name(slug)
    # Prefer newest account when display-name slugs collide (common in local tests/guests).
    # Only load the columns needed for slug matching to keep the scan cheap.
    rows = db.execute(select(User.id, User.display_name).order_by(User.id.desc())).all()
    for user_id, display_name in rows:
        if slug_from_name(display_name) == target:
            return db.get(User, user_id)
    return None


def public_profile(db: Session, slug: str) -> dict | None:
    user = find_user_by_slug(db, slug)
    if not user:
        return None
    pages = [
        booking_page_to_dict(p)
        for p in db.scalars(
            select(BookingPage)
            .where(BookingPage.user_id == user.id)
            .order_by(BookingPage.sort_order.asc(), BookingPage.created_at.asc())
        ).all()
        if bool(p.enabled)
    ]
    return {
        "slug": slug_from_name(user.display_name),
        "displayName": user.display_name,
        "pages": pages,
    }
