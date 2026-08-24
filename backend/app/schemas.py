from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field


class ErrorBody(BaseModel):
    code: str
    message: str
    fields: dict[str, str] | None = None


class ErrorResponse(BaseModel):
    error: ErrorBody


class UserOut(BaseModel):
    id: int
    email: str
    displayName: str
    createdAt: str | None = None


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    displayName: str = Field(min_length=1, max_length=40)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class MeetingCreateIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
    scheduledStartAt: datetime | None = None
    durationMinutes: int | None = Field(default=None, ge=1, le=480)


class JoinIn(BaseModel):
    displayNameOverride: str | None = Field(default=None, min_length=1, max_length=40)


class MeetingLockIn(BaseModel):
    locked: bool


class MeetingOut(BaseModel):
    id: int
    code: str
    title: str
    description: str | None = None
    status: str
    hostUserId: int
    hostDisplayName: str | None = None
    scheduledStartAt: str | None
    durationMinutes: int | None = None
    inviteLink: str | None = None
    createdAt: str
    startedAt: str | None
    endedAt: str | None
    participantCount: int | None = None
    maxParticipants: int | None = None


class ParticipantOut(BaseModel):
    userId: int
    role: str
    displayName: str
    joinedAt: str


class HistoryItem(BaseModel):
    id: int
    code: str
    title: str
    status: str
    role: str
    scheduledStartAt: str | None
    durationMinutes: int | None = None
    createdAt: str
    startedAt: str | None
    endedAt: str | None
    joinedAt: str | None = None
    leftAt: str | None = None


class WebRtcConfigOut(BaseModel):
    iceServers: list[dict[str, Any]]
    maxParticipants: int
    recommendedParticipants: int
    topology: str
    turnAvailable: bool


class BookingPageCreateIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    durationMins: int = Field(default=30, ge=5, le=480)
    kind: str = Field(default="one-to-one", max_length=24)
    color: str = Field(default="#0099ff", max_length=16)
    enabled: bool = True


class BookingPageUpdateIn(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    durationMins: int | None = Field(default=None, ge=5, le=480)
    kind: str | None = Field(default=None, max_length=24)
    color: str | None = Field(default=None, max_length=16)
    enabled: bool | None = None
    sortOrder: int | None = Field(default=None, ge=0, le=1000)


class BookingChecklistIn(BaseModel):
    done: dict[str, bool]


class BookingEventCreateIn(BaseModel):
    inviteeName: str = Field(min_length=1, max_length=80)
    inviteeEmail: str | None = Field(default=None, max_length=254)
    startsAt: datetime


class BookingEventUpdateIn(BaseModel):
    status: str = Field(max_length=16)


class AvailabilityDayIn(BaseModel):
    enabled: bool = True
    start: str = Field(default="9:00 AM", max_length=16)
    end: str = Field(default="5:00 PM", max_length=16)


class AvailabilityScheduleIn(BaseModel):
    id: str | None = Field(default=None, max_length=40)
    name: str = Field(default="My Availability", max_length=80)
    isDefault: bool = True
    timezone: str = Field(default="Asia/Kolkata", max_length=64)
    activeOnCount: int | None = None
    days: dict[str, AvailabilityDayIn]


class AvailabilityPutIn(BaseModel):
    schedule: AvailabilityScheduleIn
