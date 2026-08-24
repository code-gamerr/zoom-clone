"""Scheduled maintenance endpoints (Render Cron / GitHub Actions)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy import delete, or_
from sqlalchemy.orm import Session

from .config import settings
from .db import Session as DbSession, get_db, utcnow

router = APIRouter(prefix="/api/cron", tags=["cron"])


def _assert_cron_auth(
    x_cron_secret: str | None = Header(default=None, alias="X-Cron-Secret"),
    secret: str | None = Query(default=None),
) -> None:
    expected = (settings.cron_secret or "").strip()
    if not expected:
        raise HTTPException(
            status_code=503,
            detail={"code": "CRON_DISABLED", "message": "CRON_SECRET is not configured"},
        )
    provided = (x_cron_secret or secret or "").strip()
    if provided != expected:
        raise HTTPException(
            status_code=401,
            detail={"code": "UNAUTHORIZED", "message": "Invalid cron secret"},
        )


@router.post("/cleanup")
def cleanup_expired_sessions(
    _: None = Depends(_assert_cron_auth),
    db: Session = Depends(get_db),
):
    """Delete expired / revoked session rows (keep SQLite lean on free tier)."""
    now = utcnow()
    result = db.execute(
        delete(DbSession).where(
            or_(DbSession.expires_at < now, DbSession.revoked_at.is_not(None))
        )
    )
    db.commit()
    return {"ok": True, "deletedSessions": int(result.rowcount or 0), "at": now.isoformat()}


@router.get("/ping")
def cron_ping(_: None = Depends(_assert_cron_auth)):
    """Lightweight keep-alive for free-tier spin-down prevention."""
    return {"ok": True, "service": "zoom-clone-api"}
