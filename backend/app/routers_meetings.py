from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from . import realtime
from .auth import current_user
from .config import settings
from .db import Meeting, User, get_db, iso_utc
from .deps import require_meeting
from .meetings import (
    create_meeting,
    end_meeting,
    history_for_user,
    join_meeting,
    leave_meeting,
    list_chat_messages,
    meeting_to_dict,
    normalize_code,
    participant_display_name,
    recent_meetings,
    set_meeting_locked,
    upcoming_meetings,
)
from .schemas import JoinIn, MeetingCreateIn, MeetingLockIn

router = APIRouter(prefix="/api/meetings", tags=["meetings"])


@router.post("", status_code=201)
def create_meeting_endpoint(
    body: MeetingCreateIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    meeting = create_meeting(
        db,
        host=user,
        title=body.title,
        description=body.description,
        scheduled_start_at=body.scheduledStartAt,
        duration_minutes=body.durationMinutes,
    )
    return {"meeting": meeting_to_dict(meeting, db)}


@router.get("/history")
def meeting_history(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    return {
        "items": history_for_user(db, user, limit=limit, offset=offset),
        "limit": limit,
        "offset": offset,
    }


@router.get("/upcoming")
def meeting_upcoming(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return {"items": upcoming_meetings(db, user)}


@router.get("/recent")
def meeting_recent(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return {"items": recent_meetings(db, user)}


@router.get("/{code}/chat")
def get_meeting_chat(
    limit: int = Query(100, ge=1, le=200),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
    meeting: Meeting = Depends(require_meeting),
):
    _ = user
    return {"items": list_chat_messages(db, meeting, limit=limit)}


@router.get("/{code}")
def get_meeting(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
    meeting: Meeting = Depends(require_meeting),
):
    _ = user
    return {"meeting": meeting_to_dict(meeting, db)}


@router.post("/{code}/join")
def join_meeting_endpoint(
    body: JoinIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
    meeting: Meeting = Depends(require_meeting),
):
    meeting, participant = join_meeting(
        db,
        meeting=meeting,
        user=user,
        display_name_override=body.displayNameOverride,
    )
    return {
        "meeting": meeting_to_dict(meeting, db),
        "participant": {
            "userId": user.id,
            "role": participant.role,
            "displayName": participant_display_name(participant),
            "joinedAt": iso_utc(participant.joined_at),
        },
    }


@router.post("/{code}/lock")
async def lock_meeting_endpoint(
    body: MeetingLockIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
    meeting: Meeting = Depends(require_meeting),
):
    meeting = set_meeting_locked(db, meeting=meeting, user=user, locked=body.locked)
    key = normalize_code(meeting.code)
    state = realtime.rooms.get(key)
    if state is not None:
        controls = dict(state.host_controls)
        controls["locked"] = bool(body.locked)
        state.host_controls = controls
        await realtime.broadcast(
            key,
            {"type": "host:control", "code": key, "controls": controls, "fromUserId": user.id},
        )
    return {"meeting": meeting_to_dict(meeting, db)}


@router.post("/{code}/leave")
async def leave_meeting_endpoint(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
    meeting: Meeting = Depends(require_meeting),
):
    leave_meeting(db, meeting=meeting, user=user)
    await realtime.broadcast_presence(normalize_code(meeting.code))
    return {"ok": True}


@router.post("/{code}/end")
async def end_meeting_endpoint(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
    meeting: Meeting = Depends(require_meeting),
):
    meeting = end_meeting(db, meeting=meeting, user=user)
    await realtime.broadcast_meeting_ended(
        normalize_code(meeting.code),
        ended_by=user.id,
        ended_at=meeting.ended_at,
    )
    return {
        "meeting": {
            "id": meeting.id,
            "code": meeting.code,
            "status": meeting.status,
            "endedAt": iso_utc(meeting.ended_at),
        }
    }


def webrtc_config():
    return {
        "iceServers": [{"urls": ["stun:stun.l.google.com:19302"]}],
        "maxParticipants": settings.max_participants,
        "recommendedParticipants": 4,
        "topology": "mesh-p2p",
        "turnAvailable": False,
    }
