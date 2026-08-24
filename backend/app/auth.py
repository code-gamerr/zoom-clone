from __future__ import annotations

import secrets
from datetime import timedelta, timezone

import bcrypt
from fastapi import Depends, HTTPException, Request, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .config import settings
from .db import SessionLocal, User, Session as DbSession, get_db, iso_utc, utcnow


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=settings.bcrypt_rounds)).decode(
        "utf-8"
    )


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


def normalize_email(email: str) -> str:
    return email.strip().lower()


def validate_display_name(name: str) -> str:
    cleaned = name.strip()
    if not cleaned or len(cleaned) > 40 or any(ord(c) < 32 for c in cleaned):
        raise HTTPException(
            status_code=400,
            detail={"code": "VALIDATION", "message": "Invalid display name", "fields": {"displayName": "invalid"}},
        )
    return cleaned


def create_session(db: Session, user_id: int) -> DbSession:
    sid = secrets.token_hex(32)
    row = DbSession(
        id=sid,
        user_id=user_id,
        expires_at=utcnow() + timedelta(days=settings.session_days),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def set_session_cookie(response: Response, session_id: str) -> None:
    max_age = settings.session_days * 24 * 3600
    response.set_cookie(
        key=settings.session_cookie,
        value=session_id,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        path="/",
        max_age=max_age,
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(settings.session_cookie, path="/")


def get_session_user(db: Session, session_id: str | None) -> User | None:
    if not session_id:
        return None
    row = db.get(DbSession, session_id)
    if not row or row.revoked_at is not None:
        return None
    exp = row.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < utcnow():
        return None
    return db.get(User, row.user_id)


def get_default_user(db: Session) -> User:
    user = db.scalar(select(User).where(func.lower(User.email) == settings.default_user_email))
    if not user:
        raise HTTPException(status_code=500, detail={"code": "SEED_MISSING", "message": "Default user not seeded"})
    return user


def ensure_guest_user(db: Session, response: Response | None = None) -> User:
    """PDF: no login required — mint a per-browser guest with a session cookie."""
    guest_name = f"Guest-{secrets.token_hex(2).upper()}"
    email = f"guest-{secrets.token_hex(8)}@localmeet.test"
    user = User(email=email, display_name=guest_name, password_hash=hash_password(secrets.token_urlsafe(16)))
    db.add(user)
    db.commit()
    db.refresh(user)
    session = create_session(db, user.id)
    if response is not None:
        set_session_cookie(response, session.id)
    return user


def current_user(request: Request, response: Response, db: Session = Depends(get_db)) -> User:
    """Auth if cookie present; otherwise create a guest session (PDF: no login required)."""
    sid = request.cookies.get(settings.session_cookie)
    user = get_session_user(db, sid)
    if user:
        return user
    return ensure_guest_user(db, response)


def require_session_user(request: Request, db: Session = Depends(get_db)) -> User:
    sid = request.cookies.get(settings.session_cookie)
    user = get_session_user(db, sid)
    if not user:
        raise HTTPException(status_code=401, detail={"code": "UNAUTHORIZED", "message": "Login required"})
    return user


def user_to_dict(user: User, *, include_created: bool = False) -> dict:
    data = {
        "id": user.id,
        "email": user.email,
        "displayName": user.display_name,
    }
    if include_created:
        data["createdAt"] = iso_utc(user.created_at)
    return data


def resolve_user_from_cookie(cookie_header: str | None) -> User | None:
    """Used by WebSocket handshake. Guests must hit REST first to receive lm_session."""
    if not cookie_header:
        return None

    sid = None
    for part in cookie_header.split(";"):
        part = part.strip()
        if part.startswith(f"{settings.session_cookie}="):
            sid = part.split("=", 1)[1]
            break

    db = SessionLocal()
    try:
        return get_session_user(db, sid)
    finally:
        db.close()
