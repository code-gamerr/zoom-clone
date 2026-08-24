from __future__ import annotations

import json
import secrets

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import AvailabilitySchedule, BookingPage, User, utcnow

DAY_KEYS = (
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
)


def _default_day(enabled: bool) -> dict:
    return {"enabled": enabled, "start": "9:00 AM", "end": "5:00 PM"}


def default_days() -> dict:
    return {
        "monday": _default_day(True),
        "tuesday": _default_day(True),
        "wednesday": _default_day(True),
        "thursday": _default_day(True),
        "friday": _default_day(True),
        "saturday": _default_day(False),
        "sunday": _default_day(False),
    }


def schedule_to_dict(row: AvailabilitySchedule, *, active_on_count: int) -> dict:
    try:
        days = json.loads(row.days_json)
    except json.JSONDecodeError:
        days = default_days()
    for key in DAY_KEYS:
        if key not in days or not isinstance(days[key], dict):
            days[key] = _default_day(key not in ("saturday", "sunday"))
        days[key] = {
            "enabled": bool(days[key].get("enabled")),
            "start": str(days[key].get("start") or "9:00 AM")[:16],
            "end": str(days[key].get("end") or "5:00 PM")[:16],
        }
    return {
        "id": row.id,
        "name": row.name,
        "isDefault": bool(row.is_default),
        "timezone": row.timezone,
        "activeOnCount": active_on_count,
        "days": days,
    }


def _active_on_count(db: Session, user: User) -> int:
    pages = db.scalars(select(BookingPage).where(BookingPage.user_id == user.id)).all()
    return max(1, sum(1 for p in pages if p.enabled)) if pages else 1


def get_or_create_availability(db: Session, user: User) -> AvailabilitySchedule:
    row = db.scalar(select(AvailabilitySchedule).where(AvailabilitySchedule.user_id == user.id))
    if row:
        return row
    row = AvailabilitySchedule(
        id=f"av-{secrets.token_hex(8)}",
        user_id=user.id,
        name="My Availability",
        timezone="Asia/Kolkata",
        is_default=1,
        days_json=json.dumps(default_days()),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def get_availability(db: Session, user: User) -> dict:
    row = get_or_create_availability(db, user)
    return schedule_to_dict(row, active_on_count=_active_on_count(db, user))


def upsert_availability(db: Session, user: User, payload: dict) -> dict:
    row = get_or_create_availability(db, user)
    name = str(payload.get("name") or row.name).strip()[:80] or "My Availability"
    timezone = str(payload.get("timezone") or row.timezone).strip()[:64] or "Asia/Kolkata"
    days_in = payload.get("days")
    if not isinstance(days_in, dict):
        raise HTTPException(
            status_code=400,
            detail={"code": "VALIDATION", "message": "days is required", "fields": {"days": "required"}},
        )
    days = default_days()
    for key in DAY_KEYS:
        src = days_in.get(key)
        if isinstance(src, dict):
            days[key] = {
                "enabled": bool(src.get("enabled")),
                "start": str(src.get("start") or "9:00 AM")[:16],
                "end": str(src.get("end") or "5:00 PM")[:16],
            }
    row.name = name
    row.timezone = timezone
    row.is_default = 1 if payload.get("isDefault", True) else 0
    row.days_json = json.dumps(days)
    row.updated_at = utcnow()
    db.commit()
    db.refresh(row)
    return schedule_to_dict(row, active_on_count=_active_on_count(db, user))
