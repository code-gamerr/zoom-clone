"""Shared HTTP error helpers for consistent API responses."""

from __future__ import annotations

from typing import Any, NoReturn

from fastapi import HTTPException


def api_error(
    status_code: int,
    code: str,
    message: str,
    *,
    fields: dict[str, str] | None = None,
) -> NoReturn:
    detail: dict[str, Any] = {"code": code, "message": message}
    if fields is not None:
        detail["fields"] = fields
    raise HTTPException(status_code=status_code, detail=detail)


def not_found(code: str, message: str) -> NoReturn:
    api_error(404, code, message)


def forbidden(message: str = "Forbidden") -> NoReturn:
    api_error(403, "FORBIDDEN", message)


def validation_error(message: str, *, fields: dict[str, str] | None = None) -> NoReturn:
    api_error(400, "VALIDATION", message, fields=fields)


def conflict(code: str, message: str) -> NoReturn:
    api_error(409, code, message)
