from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, WebSocket
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import realtime
from .config import settings
from .db import iso_utc, utcnow
from .routers_auth import router as auth_router
from .routers_booking_pages import router as booking_pages_router
from .routers_cron import router as cron_router
from .routers_dashboard import router as dashboard_router
from .routers_meetings import router as meetings_router, webrtc_config
from .seed import seed

logger = logging.getLogger("zoom_clone")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    seed()
    realtime.set_event_loop(asyncio.get_running_loop())
    logger.info("Backend ready → http://localhost:%s/api/health", settings.port)
    print(f"\n  [ok] Backend:   http://localhost:{settings.port}/api/health\n")
    yield


app = FastAPI(title="Zoom Meeting Clone API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(self), microphone=(self), display-capture=(self)"
    return response


def _error_payload(detail) -> dict:
    if isinstance(detail, dict) and "code" in detail:
        return {"error": detail}
    if isinstance(detail, list):
        return {"error": {"code": "VALIDATION", "message": "Validation failed", "fields": {}}}
    return {"error": {"code": "ERROR", "message": str(detail)}}


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(_request: Request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code, content=_error_payload(exc.detail))


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    fields: dict[str, str] = {}
    for err in exc.errors():
        loc = err.get("loc", ())
        key = str(loc[-1]) if loc else "body"
        fields[key] = err.get("msg", "invalid")
    return JSONResponse(
        status_code=400,
        content={"error": {"code": "VALIDATION", "message": "Validation failed", "fields": fields}},
    )


@app.get("/api/health")
def health():
    return {"ok": True, "service": "zoom-clone-api", "time": iso_utc(utcnow())}


@app.get("/api/webrtc/config")
def get_webrtc_config():
    return webrtc_config()


app.include_router(auth_router)
app.include_router(meetings_router)
app.include_router(booking_pages_router)
app.include_router(dashboard_router)
app.include_router(cron_router)


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await realtime.handle_socket(websocket)


def run() -> None:
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=True,
    )


if __name__ == "__main__":
    run()
