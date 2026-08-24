from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .auth import (
    clear_session_cookie,
    create_session,
    hash_password,
    normalize_email,
    require_session_user,
    set_session_cookie,
    user_to_dict,
    validate_display_name,
    verify_password,
)
from .config import settings
from .db import Session as DbSession, User, get_db, utcnow
from .schemas import LoginIn, RegisterIn

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=201)
def register(body: RegisterIn, response: Response, db: Session = Depends(get_db)):
    email = normalize_email(str(body.email))
    display_name = validate_display_name(body.displayName)
    if db.scalar(select(User.id).where(func.lower(User.email) == email)):
        raise HTTPException(status_code=409, detail={"code": "EMAIL_TAKEN", "message": "Email already registered"})

    user = User(email=email, display_name=display_name, password_hash=hash_password(body.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    session = create_session(db, user.id)
    set_session_cookie(response, session.id)
    return {"user": user_to_dict(user, include_created=True)}


@router.post("/login")
def login(body: LoginIn, response: Response, db: Session = Depends(get_db)):
    email = normalize_email(str(body.email))
    user = db.scalar(select(User).where(func.lower(User.email) == email))
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail={"code": "INVALID_CREDENTIALS", "message": "Invalid email or password"},
        )
    session = create_session(db, user.id)
    set_session_cookie(response, session.id)
    return {"user": user_to_dict(user)}


@router.post("/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    """Revoke session if present; always clear cookie (idempotent)."""
    sid = request.cookies.get(settings.session_cookie)
    if sid:
        row = db.get(DbSession, sid)
        if row and row.revoked_at is None:
            row.revoked_at = utcnow()
            db.commit()
    clear_session_cookie(response)
    return {"ok": True}


@router.get("/me")
def me(user: User = Depends(require_session_user)):
    """Requires an existing session cookie — does not mint a guest."""
    return {"user": user_to_dict(user)}
