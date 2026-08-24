import { useEffect, useRef, useState, useCallback } from "react";
import type { SocketInbound } from "@/hooks/useMeetingSocket";

type SendFn = (payload: Record<string, unknown>) => void;
type SubscribeFn = (fn: (msg: SocketInbound) => void) => () => void;

interface Options {
  code: string;
  selfId: number | null;
  peerIds: number[];
  localStream: MediaStream | null;
  iceServers: RTCIceServer[];
  send: SendFn;
  subscribe: SubscribeFn;
}

/**
 * Mesh WebRTC between all peers in the room.
 * Higher userId offers to lower userId. Late local media triggers renegotiation.
 */
export function useMeshWebRTC({
  code,
  selfId,
  peerIds,
  localStream,
  iceServers,
  send,
  subscribe,
}: Options) {
  const pcsRef = useRef<Map<number, RTCPeerConnection>>(new Map());
  const makingOfferRef = useRef<Map<number, boolean>>(new Map());
  const pendingIceRef = useRef<Map<number, RTCIceCandidateInit[]>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(localStream);
  localStreamRef.current = localStream;
  const [remoteStreams, setRemoteStreams] = useState<Map<number, MediaStream>>(new Map());

  const attachLocalTracks = useCallback((pc: RTCPeerConnection, stream: MediaStream | null) => {
    if (!stream) return false;
    let added = false;
    const senders = pc.getSenders();
    for (const track of stream.getTracks()) {
      const existing = senders.find((s) => s.track?.kind === track.kind);
      if (existing) {
        if (existing.track?.id !== track.id) {
          void existing.replaceTrack(track);
          added = true;
        }
      } else {
        pc.addTrack(track, stream);
        added = true;
      }
    }
    return added;
  }, []);

  const flushIce = useCallback(async (remoteId: number, pc: RTCPeerConnection) => {
    const queued = pendingIceRef.current.get(remoteId) ?? [];
    pendingIceRef.current.set(remoteId, []);
    for (const c of queued) {
      try {
        await pc.addIceCandidate(c);
      } catch {
        /* ignore */
      }
    }
  }, []);

  const renegotiate = useCallback(
    async (remoteId: number, pc: RTCPeerConnection, opts?: { force?: boolean }) => {
      if (selfId == null) return;
      // Default: only the higher id offers (avoids glare). Force when we just
      // added a local track (e.g. screen share) so the lower id can still push.
      if (!opts?.force && selfId <= remoteId) return;
      if (pc.signalingState !== "stable") return;
      if (makingOfferRef.current.get(remoteId)) return;
      makingOfferRef.current.set(remoteId, true);
      try {
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        if (pc.signalingState !== "stable") return;
        await pc.setLocalDescription(offer);
        send({ type: "webrtc:offer", code, toUserId: remoteId, sdp: pc.localDescription });
      } finally {
        makingOfferRef.current.set(remoteId, false);
      }
    },
    [selfId, code, send],
  );

  const replaceVideoTrack = useCallback(
    async (track: MediaStreamTrack | null) => {
      for (const [remoteId, pc] of pcsRef.current) {
        const videoSender = pc.getSenders().find((s) => s.track?.kind === "video");
        if (videoSender) {
          try {
            await videoSender.replaceTrack(track);
            // replaceTrack is enough when an m-line already exists
            continue;
          } catch (err) {
            console.warn("replaceTrack failed", err);
          }
        }
        if (track) {
          const stream = localStreamRef.current ?? new MediaStream([track]);
          pc.addTrack(track, stream);
          // New m-line: force offer from this peer (even if lower userId).
          void renegotiate(remoteId, pc, { force: true });
        } else if (!videoSender) {
          /* nothing to clear */
        }
      }
    },
    [renegotiate],
  );

  useEffect(() => {
    if (selfId == null) return;

    const ensurePc = (remoteId: number) => {
      let pc = pcsRef.current.get(remoteId);
      if (pc) return pc;

      pc = new RTCPeerConnection({
        iceServers:
          iceServers.length > 0
            ? iceServers
            : [
                { urls: "stun:stun.l.google.com:19302" },
                { urls: "stun:stun1.l.google.com:19302" },
              ],
      });
      pcsRef.current.set(remoteId, pc);
      pendingIceRef.current.set(remoteId, []);

      attachLocalTracks(pc, localStreamRef.current);

      pc.ontrack = (ev) => {
        setRemoteStreams((prev) => {
          const next = new Map(prev);
          let stream = next.get(remoteId);
          if (!stream) {
            stream = ev.streams[0] ? new MediaStream(ev.streams[0].getTracks()) : new MediaStream();
            next.set(remoteId, stream);
          }
          if (!stream.getTracks().some((t) => t.id === ev.track.id)) {
            stream.addTrack(ev.track);
          }
          return new Map(next);
        });
      };

      pc.onicecandidate = (ev) => {
        if (!ev.candidate) return;
        send({
          type: "webrtc:ice",
          code,
          toUserId: remoteId,
          candidate: ev.candidate.toJSON(),
        });
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed") {
          try {
            pc.restartIce();
          } catch {
            /* ignore */
          }
        }
      };

      return pc;
    };

    for (const id of peerIds) {
      if (id === selfId) continue;
      const pc = ensurePc(id);
      attachLocalTracks(pc, localStreamRef.current);
      void renegotiate(id, pc);
    }

    for (const id of [...pcsRef.current.keys()]) {
      if (id === selfId) continue;
      if (!peerIds.includes(id)) {
        pcsRef.current.get(id)?.close();
        pcsRef.current.delete(id);
        pendingIceRef.current.delete(id);
        makingOfferRef.current.delete(id);
        setRemoteStreams((prev) => {
          const next = new Map(prev);
          next.delete(id);
          return next;
        });
      }
    }

    const unsub = subscribe(async (msg) => {
      if (msg.type === "webrtc:offer" && msg.fromUserId !== selfId) {
        const pc = ensurePc(msg.fromUserId);
        attachLocalTracks(pc, localStreamRef.current);
        const polite = selfId < msg.fromUserId;
        const offerCollision =
          !!makingOfferRef.current.get(msg.fromUserId) || pc.signalingState !== "stable";
        if (offerCollision && !polite) return;
        try {
          await pc.setRemoteDescription(msg.sdp);
          await flushIce(msg.fromUserId, pc);
          attachLocalTracks(pc, localStreamRef.current);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          send({
            type: "webrtc:answer",
            code,
            toUserId: msg.fromUserId,
            sdp: pc.localDescription,
          });
        } catch (err) {
          console.warn("webrtc offer handling failed", err);
        }
      } else if (msg.type === "webrtc:answer" && msg.fromUserId !== selfId) {
        const pc = pcsRef.current.get(msg.fromUserId);
        if (!pc) return;
        try {
          if (pc.signalingState === "have-local-offer") {
            await pc.setRemoteDescription(msg.sdp);
            await flushIce(msg.fromUserId, pc);
          }
        } catch (err) {
          console.warn("webrtc answer handling failed", err);
        }
      } else if (msg.type === "webrtc:ice" && msg.fromUserId !== selfId) {
        const pc = pcsRef.current.get(msg.fromUserId) ?? ensurePc(msg.fromUserId);
        if (!msg.candidate) return;
        if (!pc.remoteDescription) {
          const q = pendingIceRef.current.get(msg.fromUserId) ?? [];
          q.push(msg.candidate);
          pendingIceRef.current.set(msg.fromUserId, q);
          return;
        }
        try {
          await pc.addIceCandidate(msg.candidate);
        } catch {
          /* ignore */
        }
      }
    });

    return () => {
      unsub();
    };
  }, [
    code,
    selfId,
    peerIds.join(","),
    iceServers,
    send,
    subscribe,
    attachLocalTracks,
    renegotiate,
    flushIce,
  ]);

  useEffect(() => {
    if (!localStream || selfId == null) return;
    for (const [remoteId, pc] of pcsRef.current) {
      attachLocalTracks(pc, localStream);
      void renegotiate(remoteId, pc);
    }
  }, [localStream, selfId, attachLocalTracks, renegotiate]);

  useEffect(() => {
    return () => {
      for (const pc of pcsRef.current.values()) pc.close();
      pcsRef.current.clear();
      pendingIceRef.current.clear();
      makingOfferRef.current.clear();
    };
  }, []);

  return { remoteStreams, replaceVideoTrack };
}
