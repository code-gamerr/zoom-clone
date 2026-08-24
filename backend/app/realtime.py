from __future__ import annotations

import asyncio
import json
import secrets
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any

from fastapi import WebSocket, WebSocketDisconnect

from .auth import resolve_user_from_cookie
from .db import SessionLocal, User, iso_utc, utcnow
from .meetings import (
    get_meeting_by_code,
    join_meeting,
    leave_meeting,
    list_chat_messages,
    normalize_code,
    participant_display_name,
    save_chat,
)


@dataclass
class Peer:
    websocket: WebSocket
    user_id: int
    display_name: str
    role: str
    code: str


DEFAULT_HOST_CONTROLS = {
    "locked": False,
    "waitingRoomEnabled": False,
    "permissions": {"share": True, "chat": True, "unmute": True},
}


@dataclass
class RoomState:
    peers: dict[int, Peer] = field(default_factory=dict)  # user_id -> peer
    polls: dict[str, dict] = field(default_factory=dict)  # poll_id -> poll
    votes: dict[str, dict[int, int]] = field(default_factory=dict)  # poll_id -> {user_id: option}
    host_controls: dict = field(
        default_factory=lambda: {
            "locked": False,
            "waitingRoomEnabled": False,
            "permissions": {"share": True, "chat": True, "unmute": True},
        }
    )
    whiteboard_open: bool = False
    whiteboard_strokes: list[dict] = field(default_factory=list)  # {id, userId, stroke}
    waiting_ids: set[int] = field(default_factory=set)
    admitted_ids: set[int] = field(default_factory=set)


def parse_user_id(raw: Any) -> int | None:
    try:
        return int(raw)
    except (TypeError, ValueError):
        return None


def is_waiting(state: RoomState | None, user_id: int) -> bool:
    return bool(state and user_id in state.waiting_ids)


rooms: dict[str, RoomState] = {}
_loop: asyncio.AbstractEventLoop | None = None


def visible_peer_entries(state: RoomState) -> list[dict[str, Any]]:
    return [
        {
            "userId": p.user_id,
            "displayName": p.display_name,
            "role": p.role,
        }
        for p in state.peers.values()
        if p.user_id not in state.waiting_ids
    ]


def waiting_room_entries(state: RoomState) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for uid in state.waiting_ids:
        peer = state.peers.get(uid)
        if peer:
            out.append({"userId": uid, "displayName": peer.display_name})
    return out


async def broadcast_waiting(code: str) -> None:
    state = rooms.get(room_key(code))
    if not state:
        return
    await broadcast(
        code,
        {
            "type": "waiting:set",
            "code": room_key(code),
            "waiting": waiting_room_entries(state),
        },
    )


def set_event_loop(loop: asyncio.AbstractEventLoop) -> None:
    global _loop
    _loop = loop


def schedule(coro) -> None:
    if _loop and _loop.is_running():
        asyncio.run_coroutine_threadsafe(coro, _loop)


def room_key(code: str) -> str:
    return normalize_code(code)


async def broadcast(
    code: str,
    payload: dict[str, Any],
    *,
    exclude_user_id: int | None = None,
    skip_waiting: bool = False,
) -> None:
    state = rooms.get(room_key(code))
    if not state:
        return
    dead: list[int] = []
    data = json.dumps(payload)
    for uid, peer in list(state.peers.items()):
        if exclude_user_id is not None and uid == exclude_user_id:
            continue
        if skip_waiting and uid in state.waiting_ids:
            continue
        try:
            await peer.websocket.send_text(data)
        except Exception:
            dead.append(uid)
    for uid in dead:
        state.peers.pop(uid, None)


async def broadcast_to_admitted(code: str, payload: dict[str, Any]) -> None:
    """Fan-out to everyone currently admitted (skip waiting-room peers)."""
    await broadcast(code, payload, skip_waiting=True)


async def send_error(websocket: WebSocket, *, code: str, message: str, **extra: Any) -> None:
    await websocket.send_text(json.dumps({"type": "error", "code": code, "message": message, **extra}))


def presence_payload(code: str) -> dict[str, Any]:
    state = rooms.get(room_key(code)) or RoomState()
    return {
        "type": "presence:update",
        "code": room_key(code),
        "participants": visible_peer_entries(state),
    }


async def broadcast_presence(code: str) -> None:
    await broadcast(code, presence_payload(code))


async def broadcast_meeting_ended(code: str, *, ended_by: int, ended_at: datetime | None) -> None:
    await broadcast(
        code,
        {
            "type": "meeting:ended",
            "code": room_key(code),
            "endedAt": iso_utc(ended_at) or iso_utc(utcnow()),
            "endedByUserId": ended_by,
        },
    )
    rooms.pop(room_key(code), None)


async def handle_socket(websocket: WebSocket) -> None:
    await websocket.accept()
    cookie = websocket.headers.get("cookie")
    auth_user = resolve_user_from_cookie(cookie)
    if not auth_user:
        await websocket.close(code=4401)
        return

    # Capture id up front — SQLAlchemy User instances detach when sessions close.
    user_id = int(auth_user.id)
    peer: Peer | None = None
    code: str | None = None

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                await send_error(websocket, code="VALIDATION", message="Invalid JSON")
                continue

            event = msg.get("type") or msg.get("event")
            db = SessionLocal()
            try:
                user = db.get(User, user_id)
                if not user:
                    await send_error(websocket, code="UNAUTHORIZED", message="User missing")
                    continue

                if event == "meeting:join":
                    code = room_key(str(msg.get("code", "")))
                    meeting = get_meeting_by_code(db, code)
                    if not meeting:
                        await send_error(websocket, code="MEETING_NOT_FOUND", message="Meeting not found")
                        continue
                    try:
                        meeting, participant = join_meeting(
                            db,
                            meeting=meeting,
                            user=user,
                            display_name_override=msg.get("displayNameOverride"),
                        )
                    except Exception as exc:
                        detail = getattr(exc, "detail", None)
                        if isinstance(detail, dict):
                            await websocket.send_text(json.dumps({"type": "error", **detail}))
                        else:
                            await websocket.send_text(
                                json.dumps({"type": "error", "code": "JOIN_FAILED", "message": str(exc)})
                            )
                        continue

                    state = rooms.setdefault(code, RoomState())
                    if not state.host_controls:
                        state.host_controls = dict(DEFAULT_HOST_CONTROLS)
                    peer = Peer(
                        websocket=websocket,
                        user_id=user_id,
                        display_name=participant_display_name(participant),
                        role=participant.role,
                        code=code,
                    )
                    state.peers[user_id] = peer

                    controls = state.host_controls or DEFAULT_HOST_CONTROLS
                    is_host = participant.role == "host"
                    if is_host:
                        state.admitted_ids.add(user_id)
                        state.waiting_ids.discard(user_id)
                    elif controls.get("waitingRoomEnabled"):
                        if user_id not in state.admitted_ids:
                            state.waiting_ids.add(user_id)
                        else:
                            state.waiting_ids.discard(user_id)
                    else:
                        state.admitted_ids.add(user_id)
                        state.waiting_ids.discard(user_id)

                    chat_history = list_chat_messages(db, meeting, limit=100)
                    ack = {
                        "type": "meeting:joined",
                        "ok": True,
                        "self": {
                            "userId": user_id,
                            "displayName": peer.display_name,
                            "role": peer.role,
                        },
                        "participants": visible_peer_entries(state),
                        "polls": list(state.polls.values()),
                        "chatHistory": chat_history,
                        "hostControls": state.host_controls,
                        "whiteboard": {
                            "open": state.whiteboard_open,
                            "strokes": state.whiteboard_strokes[-500:],
                        },
                        "waiting": user_id in state.waiting_ids,
                        "waitingRoom": waiting_room_entries(state) if is_host else [],
                    }
                    await websocket.send_text(json.dumps(ack))
                    # Always refresh waiting list so hosts see late joiners held in WR.
                    await broadcast_waiting(code)
                    await broadcast_presence(code)

                elif event == "meeting:leave":
                    if peer and code:
                        state = rooms.get(code)
                        if state:
                            state.peers.pop(user.id, None)
                            state.waiting_ids.discard(user.id)
                            state.admitted_ids.discard(user.id)
                        meeting = get_meeting_by_code(db, code)
                        if meeting:
                            leave_meeting(db, meeting=meeting, user=user)
                        await broadcast_presence(code)
                        await broadcast_waiting(code)
                        peer = None

                elif event == "chat:send":
                    if not code or not peer:
                        await websocket.send_text(
                            json.dumps({"type": "error", "code": "NOT_IN_MEETING", "message": "Join a meeting first"})
                        )
                        continue
                    state = rooms.get(code)
                    if state and user.id in state.waiting_ids:
                        await websocket.send_text(
                            json.dumps(
                                {
                                    "type": "error",
                                    "code": "WAITING_ROOM",
                                    "message": "You are in the waiting room",
                                }
                            )
                        )
                        continue
                    state = rooms.get(code)
                    perms = (state.host_controls if state else None) or DEFAULT_HOST_CONTROLS
                    if peer.role != "host" and not (perms.get("permissions") or {}).get("chat", True):
                        await websocket.send_text(
                            json.dumps(
                                {
                                    "type": "error",
                                    "code": "CHAT_DISABLED",
                                    "message": "The host has disabled chat for participants",
                                }
                            )
                        )
                        continue
                    meeting = get_meeting_by_code(db, code)
                    if not meeting:
                        continue
                    try:
                        chat = save_chat(db, meeting=meeting, user=user, body=str(msg.get("body", "")))
                    except Exception as exc:
                        detail = getattr(exc, "detail", None)
                        if isinstance(detail, dict):
                            await websocket.send_text(json.dumps({"type": "error", **detail}))
                        continue
                    await broadcast(
                        code,
                        {
                            "type": "chat:message",
                            "id": chat.id,
                            "code": code,
                            "userId": user.id,
                            "displayName": peer.display_name,
                            "body": chat.body,
                            "createdAt": iso_utc(chat.created_at),
                        },
                    )

                elif event in ("webrtc:offer", "webrtc:answer", "webrtc:ice"):
                    if not code or not peer:
                        continue
                    state = rooms.get(code)
                    if is_waiting(state, user.id):
                        continue
                    to_user_id = parse_user_id(msg.get("toUserId"))
                    if to_user_id is None:
                        await websocket.send_text(
                            json.dumps({"type": "error", "code": "VALIDATION", "message": "Invalid toUserId"})
                        )
                        continue
                    if not state or to_user_id not in state.peers:
                        await websocket.send_text(
                            json.dumps({"type": "error", "code": "PEER_NOT_FOUND", "message": "Peer not in room"})
                        )
                        continue
                    # Don't signal into the waiting room (and don't let waiters receive).
                    if is_waiting(state, to_user_id):
                        continue
                    target = state.peers[to_user_id]
                    relay = {
                        "type": event,
                        "code": code,
                        "fromUserId": user.id,
                    }
                    if event == "webrtc:ice":
                        relay["candidate"] = msg.get("candidate")
                    else:
                        relay["sdp"] = msg.get("sdp")
                    await target.websocket.send_text(json.dumps(relay))

                elif event == "reaction:send":
                    if not code or not peer:
                        continue
                    state = rooms.get(code)
                    if is_waiting(state, user.id):
                        continue
                    emoji = str(msg.get("emoji", ""))[:8]
                    if not emoji:
                        continue
                    payload = {
                        "type": "reaction:message",
                        "code": code,
                        "userId": user.id,
                        "displayName": peer.display_name,
                        "emoji": emoji,
                    }
                    await broadcast_to_admitted(code, payload)

                elif event in ("hand:raise", "hand:lower"):
                    if not code or not peer:
                        continue
                    state = rooms.get(code)
                    if is_waiting(state, user.id):
                        continue
                    payload = {
                        "type": event,
                        "code": code,
                        "userId": user.id,
                        "displayName": peer.display_name,
                    }
                    await broadcast_to_admitted(code, payload)

                elif event == "poll:create":
                    if not code or not peer:
                        continue
                    state = rooms.get(code)
                    if is_waiting(state, user.id):
                        continue
                    question = str(msg.get("question", "")).strip()[:200]
                    options = [str(o).strip()[:80] for o in (msg.get("options") or []) if str(o).strip()]
                    options = options[:6]
                    if not question or len(options) < 2:
                        await websocket.send_text(
                            json.dumps({"type": "error", "code": "VALIDATION", "message": "Invalid poll"})
                        )
                        continue
                    state = rooms.setdefault(code, RoomState())
                    poll_id = secrets.token_hex(6)
                    poll = {
                        "id": poll_id,
                        "question": question,
                        "options": options,
                        "launched": True,
                        "createdBy": user.id,
                    }
                    state.polls[poll_id] = poll
                    state.votes[poll_id] = {}
                    await broadcast(code, {"type": "poll:created", "code": code, "poll": poll})

                elif event == "poll:vote":
                    if not code or not peer:
                        continue
                    if is_waiting(rooms.get(code), user.id):
                        continue
                    poll_id = str(msg.get("pollId", ""))
                    option_index = msg.get("optionIndex")
                    state = rooms.get(code)
                    if not state or poll_id not in state.polls:
                        continue
                    poll = state.polls[poll_id]
                    if not isinstance(option_index, int) or option_index < 0 or option_index >= len(poll["options"]):
                        continue
                    state.votes.setdefault(poll_id, {})[user.id] = option_index
                    counts = [0] * len(poll["options"])
                    for idx in state.votes[poll_id].values():
                        if 0 <= idx < len(counts):
                            counts[idx] += 1
                    await broadcast(
                        code,
                        {
                            "type": "poll:results",
                            "code": code,
                            "pollId": poll_id,
                            "counts": counts,
                            "voterId": user.id,
                            "optionIndex": option_index,
                        },
                    )

                elif event == "whiteboard:open":
                    if not code or not peer:
                        continue
                    if is_waiting(rooms.get(code), user.id):
                        continue
                    state = rooms.setdefault(code, RoomState())
                    state.whiteboard_open = True
                    await broadcast(
                        code,
                        {
                            "type": "whiteboard:state",
                            "code": code,
                            "open": True,
                            "fromUserId": user.id,
                            "displayName": peer.display_name,
                            "strokes": state.whiteboard_strokes[-500:],
                        },
                    )

                elif event == "whiteboard:close":
                    if not code or not peer:
                        continue
                    if is_waiting(rooms.get(code), user.id):
                        continue
                    state = rooms.setdefault(code, RoomState())
                    state.whiteboard_open = False
                    await broadcast(
                        code,
                        {
                            "type": "whiteboard:state",
                            "code": code,
                            "open": False,
                            "fromUserId": user.id,
                            "displayName": peer.display_name,
                        },
                    )

                elif event == "whiteboard:stroke":
                    if not code or not peer:
                        continue
                    if is_waiting(rooms.get(code), user.id):
                        continue
                    state = rooms.setdefault(code, RoomState())
                    if not state.whiteboard_open:
                        state.whiteboard_open = True
                    stroke = msg.get("stroke") or {}
                    points = stroke.get("points") or []
                    if not isinstance(points, list) or len(points) < 2:
                        continue
                    # Cap payload size
                    points = points[:400]
                    cleaned = []
                    for p in points:
                        if not isinstance(p, dict):
                            continue
                        try:
                            cleaned.append(
                                {
                                    "x": max(0.0, min(1.0, float(p.get("x", 0)))),
                                    "y": max(0.0, min(1.0, float(p.get("y", 0)))),
                                }
                            )
                        except (TypeError, ValueError):
                            continue
                    if len(cleaned) < 2:
                        continue
                    stroke_id = str(msg.get("id") or secrets.token_hex(8))[:64]
                    entry = {
                        "id": stroke_id,
                        "userId": user.id,
                        "stroke": {
                            "points": cleaned,
                            "color": str(stroke.get("color") or "#2d8cff")[:20],
                            "width": max(1, min(12, int(stroke.get("width") or 3))),
                        },
                    }
                    state.whiteboard_strokes.append(entry)
                    if len(state.whiteboard_strokes) > 500:
                        state.whiteboard_strokes = state.whiteboard_strokes[-500:]
                    await broadcast(
                        code,
                        {
                            "type": "whiteboard:stroke",
                            "code": code,
                            "id": entry["id"],
                            "userId": user.id,
                            "displayName": peer.display_name,
                            "stroke": entry["stroke"],
                        },
                    )

                elif event == "whiteboard:clear":
                    if not code or not peer:
                        continue
                    if is_waiting(rooms.get(code), user.id):
                        continue
                    state = rooms.setdefault(code, RoomState())
                    state.whiteboard_strokes = []
                    await broadcast(
                        code,
                        {
                            "type": "whiteboard:clear",
                            "code": code,
                            "fromUserId": user.id,
                            "displayName": peer.display_name,
                        },
                    )

                elif event == "host:control":
                    if not code or not peer or peer.role != "host":
                        await websocket.send_text(
                            json.dumps({"type": "error", "code": "FORBIDDEN", "message": "Host only"})
                        )
                        continue
                    state = rooms.setdefault(code, RoomState())
                    patch = msg.get("controls") or {}
                    prev_controls = dict(state.host_controls or DEFAULT_HOST_CONTROLS)
                    controls = dict(prev_controls)
                    if "locked" in patch:
                        controls["locked"] = bool(patch["locked"])
                    if "waitingRoomEnabled" in patch:
                        controls["waitingRoomEnabled"] = bool(patch["waitingRoomEnabled"])
                    if isinstance(patch.get("permissions"), dict):
                        perms = dict(controls.get("permissions") or {})
                        for key in ("share", "chat", "unmute"):
                            if key in patch["permissions"]:
                                perms[key] = bool(patch["permissions"][key])
                        controls["permissions"] = perms
                    state.host_controls = controls

                    # Waiting room: grandfather current participants when enabled.
                    if controls.get("waitingRoomEnabled") and not prev_controls.get("waitingRoomEnabled"):
                        for uid in list(state.peers.keys()):
                            if uid not in state.waiting_ids:
                                state.admitted_ids.add(uid)
                    if not controls.get("waitingRoomEnabled") and prev_controls.get("waitingRoomEnabled"):
                        state.admitted_ids.update(state.waiting_ids)
                        state.waiting_ids.clear()

                    # Persist lock bit so REST join also enforces it
                    meeting = get_meeting_by_code(db, code)
                    if meeting:
                        meeting.locked = 1 if controls["locked"] else 0
                        db.commit()
                    await broadcast(
                        code,
                        {
                            "type": "host:control",
                            "code": code,
                            "controls": controls,
                            "fromUserId": user.id,
                        },
                    )
                    await broadcast_waiting(code)
                    await broadcast_presence(code)

                    perms = controls.get("permissions") or {}
                    if not perms.get("unmute", True):
                        for uid, p in list(state.peers.items()):
                            if p.role == "host":
                                continue
                            try:
                                await p.websocket.send_text(
                                    json.dumps(
                                        {
                                            "type": "host:mute",
                                            "code": code,
                                            "fromUserId": user.id,
                                            "toUserId": uid,
                                        }
                                    )
                                )
                            except Exception:
                                pass
                    if not perms.get("share", True):
                        for uid, p in list(state.peers.items()):
                            if p.role == "host":
                                continue
                            try:
                                await p.websocket.send_text(
                                    json.dumps(
                                        {
                                            "type": "host:stop-share",
                                            "code": code,
                                            "fromUserId": user.id,
                                            "toUserId": uid,
                                        }
                                    )
                                )
                            except Exception:
                                pass

                elif event in ("waiting:admit", "waiting:deny"):
                    if not code or not peer or peer.role != "host":
                        await websocket.send_text(
                            json.dumps({"type": "error", "code": "FORBIDDEN", "message": "Host only"})
                        )
                        continue
                    state = rooms.get(code)
                    if not state:
                        continue
                    target_id = parse_user_id(msg.get("toUserId"))
                    if target_id is None or target_id not in state.waiting_ids:
                        continue
                    if event == "waiting:admit":
                        state.admitted_ids.add(target_id)
                        state.waiting_ids.discard(target_id)
                        target_peer = state.peers.get(target_id)
                        if target_peer:
                            try:
                                await target_peer.websocket.send_text(
                                    json.dumps(
                                        {
                                            "type": "waiting:admitted",
                                            "code": code,
                                            "fromUserId": user.id,
                                        }
                                    )
                                )
                            except Exception:
                                pass
                    else:
                        state.waiting_ids.discard(target_id)
                        target_peer = state.peers.pop(target_id, None)
                        state.admitted_ids.discard(target_id)
                        if target_peer:
                            try:
                                await target_peer.websocket.send_text(
                                    json.dumps(
                                        {
                                            "type": "host:remove",
                                            "code": code,
                                            "fromUserId": user.id,
                                            "toUserId": target_id,
                                            "reason": "Denied from waiting room",
                                        }
                                    )
                                )
                            except Exception:
                                pass
                            meeting = get_meeting_by_code(db, code)
                            target_user = db.get(User, target_id)
                            if meeting and target_user:
                                leave_meeting(db, meeting=meeting, user=target_user)
                    await broadcast_waiting(code)
                    await broadcast_presence(code)

                elif event == "host:mute" or event == "host:remove" or event == "host:stop-share":
                    if not code or not peer or peer.role != "host":
                        await websocket.send_text(
                            json.dumps({"type": "error", "code": "FORBIDDEN", "message": "Host only"})
                        )
                        continue
                    target_id = parse_user_id(msg.get("toUserId"))
                    if target_id is None:
                        await websocket.send_text(
                            json.dumps({"type": "error", "code": "VALIDATION", "message": "Invalid toUserId"})
                        )
                        continue
                    state = rooms.get(code)
                    # Never let host actions target themselves
                    if target_id == user.id:
                        continue
                    payload = {
                        "type": event,
                        "code": code,
                        "fromUserId": user.id,
                        "toUserId": target_id,
                    }
                    if event == "host:remove" and msg.get("reason"):
                        payload["reason"] = str(msg.get("reason"))[:200]
                    if state and target_id in state.peers:
                        try:
                            await state.peers[target_id].websocket.send_text(json.dumps(payload))
                        except Exception:
                            pass
                    if event == "host:remove" and state and target_id in state.peers:
                        state.peers.pop(target_id, None)
                        state.waiting_ids.discard(target_id)
                        state.admitted_ids.discard(target_id)
                        meeting = get_meeting_by_code(db, code)
                        if meeting:
                            target_user = db.get(User, target_id)
                            if target_user:
                                leave_meeting(db, meeting=meeting, user=target_user)
                        await broadcast_presence(code)
                        await broadcast_waiting(code)

                else:
                    await websocket.send_text(
                        json.dumps({"type": "error", "code": "UNKNOWN_EVENT", "message": f"Unknown event: {event}"})
                    )
            finally:
                db.close()

    except WebSocketDisconnect:
        pass
    finally:
        if peer and code:
            state = rooms.get(code)
            if state:
                state.peers.pop(user_id, None)
                state.waiting_ids.discard(user_id)
                # Keep admitted_ids so a brief reconnect isn't sent back to WR
            db = SessionLocal()
            try:
                meeting = get_meeting_by_code(db, code)
                db_user = db.get(User, user_id)
                if meeting and db_user:
                    leave_meeting(db, meeting=meeting, user=db_user)
            finally:
                db.close()
            await broadcast_presence(code)
            await broadcast_waiting(code)
