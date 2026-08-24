import { useCallback, useEffect, useRef, useState } from "react";
import type { Poll } from "@/lib/polls";

export type WhiteboardStrokePayload = {
  points: { x: number; y: number }[];
  color: string;
  width: number;
};

export type SocketInbound =
  | {
      type: "meeting:joined";
      ok: boolean;
      self: { userId: number; displayName: string; role: string };
      participants: { userId: number; displayName: string; role: string }[];
      polls?: Poll[];
      chatHistory?: {
        id: number;
        code: string;
        userId: number;
        displayName: string;
        body: string;
        createdAt: string;
      }[];
      hostControls?: {
        locked: boolean;
        waitingRoomEnabled: boolean;
        permissions: { share: boolean; chat: boolean; unmute: boolean };
      };
      whiteboard?: {
        open: boolean;
        strokes: { id: string; userId: number; stroke: WhiteboardStrokePayload }[];
      };
      waiting?: boolean;
      waitingRoom?: { userId: number; displayName: string }[];
    }
  | {
      type: "presence:update";
      code: string;
      participants: { userId: number; displayName: string; role: string }[];
    }
  | {
      type: "chat:message";
      id: number;
      code: string;
      userId: number;
      displayName: string;
      body: string;
      createdAt: string;
    }
  | { type: "meeting:ended"; code: string; endedAt: string; endedByUserId: number }
  | { type: "webrtc:offer"; code: string; fromUserId: number; sdp: RTCSessionDescriptionInit }
  | { type: "webrtc:answer"; code: string; fromUserId: number; sdp: RTCSessionDescriptionInit }
  | { type: "webrtc:ice"; code: string; fromUserId: number; candidate: RTCIceCandidateInit | null }
  | { type: "host:mute"; code: string; toUserId: number; fromUserId?: number }
  | { type: "host:remove"; code: string; toUserId: number; fromUserId?: number; reason?: string }
  | { type: "host:stop-share"; code: string; toUserId: number; fromUserId?: number }
  | {
      type: "waiting:set";
      code: string;
      waiting: { userId: number; displayName: string }[];
    }
  | { type: "waiting:admitted"; code: string; fromUserId: number }
  | {
      type: "host:control";
      code: string;
      fromUserId: number;
      controls: {
        locked: boolean;
        waitingRoomEnabled: boolean;
        permissions: { share: boolean; chat: boolean; unmute: boolean };
      };
    }
  | {
      type: "reaction:message";
      code: string;
      userId: number;
      displayName: string;
      emoji: string;
    }
  | { type: "hand:raise" | "hand:lower"; code: string; userId: number; displayName: string }
  | { type: "poll:created"; code: string; poll: Poll }
  | {
      type: "poll:results";
      code: string;
      pollId: string;
      counts: number[];
      voterId: number;
      optionIndex: number;
    }
  | {
      type: "whiteboard:state";
      code: string;
      open: boolean;
      fromUserId: number;
      displayName: string;
      strokes?: { id: string; userId: number; stroke: WhiteboardStrokePayload }[];
    }
  | {
      type: "whiteboard:stroke";
      code: string;
      id: string;
      userId: number;
      displayName: string;
      stroke: WhiteboardStrokePayload;
    }
  | { type: "whiteboard:clear"; code: string; fromUserId: number; displayName: string }
  | { type: "error"; code: string; message: string };

function wsUrl(): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws`;
}

export function useMeetingSocket(code: string, displayName: string) {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [self, setSelf] = useState<{ userId: number; displayName: string; role: string } | null>(
    null,
  );
  const [participants, setParticipants] = useState<
    { userId: number; displayName: string; role: string }[]
  >([]);
  const handlersRef = useRef(new Set<(msg: SocketInbound) => void>());
  const pendingRef = useRef<Record<string, unknown>[]>([]);
  const joinedRef = useRef(false);

  const flushPending = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || !joinedRef.current) return;
    const queued = pendingRef.current;
    pendingRef.current = [];
    for (const payload of queued) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const send = useCallback(
    (payload: Record<string, unknown>) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN && joinedRef.current) {
        ws.send(JSON.stringify(payload));
        return;
      }
      pendingRef.current.push(payload);
    },
    [],
  );

  const subscribe = useCallback((fn: (msg: SocketInbound) => void) => {
    handlersRef.current.add(fn);
    return () => {
      handlersRef.current.delete(fn);
    };
  }, []);

  useEffect(() => {
    joinedRef.current = false;
    pendingRef.current = [];
    const ws = new WebSocket(wsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      ws.send(
        JSON.stringify({
          type: "meeting:join",
          code,
          displayNameOverride: displayName || undefined,
        }),
      );
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as SocketInbound;
        if (msg.type === "meeting:joined") {
          setSelf(msg.self);
          setParticipants(msg.participants);
          joinedRef.current = true;
          flushPending();
        } else if (msg.type === "presence:update") {
          setParticipants(msg.participants);
        }
        handlersRef.current.forEach((fn) => fn(msg));
      } catch {
        /* ignore */
      }
    };

    ws.onclose = () => {
      setConnected(false);
      joinedRef.current = false;
    };

    return () => {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "meeting:leave", code }));
        }
      } catch {
        /* ignore */
      }
      ws.close();
      wsRef.current = null;
    };
  }, [code, displayName, flushPending]);

  return { connected, self, participants, send, subscribe };
}
