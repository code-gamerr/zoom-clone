"""Shared FastAPI dependencies."""

from __future__ import annotations

from fastapi import Depends
from sqlalchemy.orm import Session

from .db import Meeting, get_db
from .errors import not_found
from .meetings import get_meeting_by_code


def require_meeting(code: str, db: Session = Depends(get_db)) -> Meeting:
    meeting = get_meeting_by_code(db, code)
    if meeting is None:
        not_found("MEETING_NOT_FOUND", "Meeting not found")
    return meeting
