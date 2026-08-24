"""Dashboard endpoints (upcoming + recent meetings)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .auth import ensure_guest_user, get_session_user, user_to_dict
from .config import settings
from .db import User, get_db
from .meetings import recent_meetings, upcoming_meetings

router = APIRouter(tags=["dashboard"])


def _merge_by_code(primary: list[dict], secondary: list[dict]) -> list[dict]:
    seen = {item["code"] for item in primary}
    merged = list(primary)
    for item in secondary:
        if item["code"] not in seen:
            merged.append(item)
            seen.add(item["code"])
    return merged


@router.get("/api/dashboard")
def meetings_dashboard(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    """Landing dashboard: upcoming + recent (seeded demo merged with current user)."""
    sid = request.cookies.get(settings.session_cookie)
    user = get_session_user(db, sid) or ensure_guest_user(db, response)

    upcoming = upcoming_meetings(db, user)
    recent = recent_meetings(db, user)

    demo = db.scalar(select(User).where(func.lower(User.email) == settings.default_user_email))
    if demo is not None and demo.id != user.id:
        # Always surface sample host data on the portal.
        upcoming = _merge_by_code(upcoming, upcoming_meetings(db, demo))
        recent = _merge_by_code(recent, recent_meetings(db, demo))

    return {
        "upcoming": upcoming,
        "recent": recent,
        "user": user_to_dict(user),
    }
