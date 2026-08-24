import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import TopBar from "./TopBar";
import ControlBar from "./ControlBar";
import ChatPanel from "@/components/panels/ChatPanel";
import ParticipantsPanel from "@/components/panels/ParticipantsPanel";
import PollsPanel from "@/components/panels/PollsPanel";
import FloatingReactions, { type FloatingReaction } from "./FloatingReactions";
import RecordingIndicator from "./RecordingIndicator";
import DrawingCanvas, { type WhiteboardStroke } from "./DrawingCanvas";
import WaitingRoom from "./WaitingRoom";
import type { ChatMessageVM } from "@/components/panels/ChatPanel";
import type { PanelType } from "./types";
import { useMeetingSocket } from "@/hooks/useMeetingSocket";
import { useMeshWebRTC } from "@/hooks/useMeshWebRTC";
import { endMeeting, fetchWebRtcConfig, leaveMeeting } from "@/lib/api/meetings";
import { useSessionStore } from "@/store/useSessionStore";
import { colorForId, type ParticipantVM } from "@/lib/participantVM";
import { initials } from "@/lib/mock";
import type { MyVotes, Poll, PollResults } from "@/lib/polls";
import { useMeetingControlsStore } from "@/store/useMeetingControlsStore";

interface Props {
  roomId: string;
  name: string;
  micOn: boolean;
  webcamOn: boolean;
  onLeave: (reason?: string) => void;
}

function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export default function LocalMeeting({ roomId, name, micOn, webcamOn, onLeave }: Props) {
  const resetControls = useMeetingControlsStore((s) => s.reset);
  const locked = useMeetingControlsStore((s) => s.locked);
  const waitingRoomEnabled = useMeetingControlsStore((s) => s.waitingRoomEnabled);
  const permissions = useMeetingControlsStore((s) => s.permissions);
  const setLocked = useMeetingControlsStore((s) => s.setLocked);
  const setWaitingRoom = useMeetingControlsStore((s) => s.setWaitingRoom);
  const setPermission = useMeetingControlsStore((s) => s.setPermission);
  const applySnapshot = useMeetingControlsStore((s) => s.applySnapshot);
  const setRole = useSessionStore((s) => s.setRole);

  const [mic, setMic] = useState(micOn);
  const [cam, setCam] = useState(webcamOn);
  const [view, setView] = useState<"gallery" | "speaker">("speaker");
  const [panel, setPanel] = useState<PanelType>(null);
  const [elapsed, setElapsed] = useState(0);
  const [messages, setMessages] = useState<ChatMessageVM[]>([]);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [cameraTrack, setCameraTrack] = useState<MediaStreamTrack | null>(null);
  const [sharing, setSharing] = useState(false);
  const [whiteboard, setWhiteboard] = useState(false);
  const [wbStrokes, setWbStrokes] = useState<{ id: string; stroke: WhiteboardStroke }[]>([]);
  const [wbClearVersion, setWbClearVersion] = useState(0);
  const [inWaitingRoom, setInWaitingRoom] = useState(false);
  const [waitingRoom, setWaitingRoomList] = useState<{ userId: number; displayName: string }[]>(
    [],
  );
  const prevWaitingRef = useRef(false);
  const [handRaised, setHandRaised] = useState(false);
  const [raisedHands, setRaisedHands] = useState<Set<number>>(new Set());
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [results, setResults] = useState<PollResults>({});
  const [myVotes, setMyVotes] = useState<MyVotes>({});
  const [recording, setRecording] = useState(false);
  const [iceServers, setIceServers] = useState<RTCIceServer[]>([
    { urls: "stun:stun.l.google.com:19302" },
  ]);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunks = useRef<Blob[]>([]);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const sharingRef = useRef(false);
  const camBeforeShareRef = useRef(false);

  const { connected, self, participants, send, subscribe } = useMeetingSocket(roomId, name);

  useEffect(() => {
    resetControls();
  }, [resetControls]);

  useEffect(() => {
    void fetchWebRtcConfig()
      .then((c) => setIceServers(c.iceServers))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [toast]);

  // Acquire mic + optional camera once
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaError("Camera/mic need HTTPS (or localhost). Chat still works.");
        setLocalStream(null);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: webcamOn,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.getAudioTracks().forEach((t) => {
          t.enabled = micOn;
        });
        const v = stream.getVideoTracks()[0] ?? null;
        setCameraTrack(v);
        setLocalStream(stream);
        setMediaError(null);
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          stream.getAudioTracks().forEach((t) => {
            t.enabled = micOn;
          });
          setLocalStream(stream);
          setCam(false);
          setMediaError("Camera unavailable — audio only.");
        } catch {
          setMediaError("Camera/mic unavailable — you can still chat.");
          setLocalStream(null);
        }
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    localStream?.getAudioTracks().forEach((t) => {
      t.enabled = mic;
    });
  }, [mic, localStream]);

  const peerIds = useMemo(() => {
    // Waiting guests must not open WebRTC to anyone.
    if (inWaitingRoom) return [];
    const waitingIds = new Set(waitingRoom.map((w) => w.userId));
    return participants
      .filter((p) => p.userId !== self?.userId && !waitingIds.has(p.userId))
      .map((p) => p.userId);
  }, [participants, self?.userId, waitingRoom, inWaitingRoom]);
  const { remoteStreams, replaceVideoTrack } = useMeshWebRTC({
    code: roomId,
    selfId: self?.userId ?? null,
    peerIds,
    localStream,
    iceServers,
    send,
    subscribe,
  });

  const pushReaction = useCallback((emoji: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    const left = 20 + Math.random() * 60;
    setReactions((prev) => [...prev, { id, emoji, left }]);
    setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 3000);
  }, []);

  useEffect(() => {
    return subscribe((msg) => {
      if (msg.type === "meeting:joined") {
        if (msg.polls) setPolls(msg.polls);
        if (msg.chatHistory?.length) {
          setMessages(
            msg.chatHistory.map((m) => ({
              id: String(m.id),
              senderName: m.displayName,
              toName: "Everyone",
              message: m.body,
              timestamp: m.createdAt,
              isLocal: msg.self.userId === m.userId,
            })),
          );
        }
        if (msg.hostControls) applySnapshot(msg.hostControls);
        if (msg.self.role === "host" || msg.self.role === "participant") {
          setRole(msg.self.role);
        }
        if (msg.whiteboard) {
          setWhiteboard(!!msg.whiteboard.open);
          setWbStrokes(
            (msg.whiteboard.strokes ?? []).map((s) => ({
              id: s.id,
              stroke: s.stroke,
            })),
          );
          if (msg.whiteboard.open) {
            setToast("Whiteboard is open");
          }
        }
        if (typeof msg.waiting === "boolean") {
          setInWaitingRoom(msg.waiting);
        }
        if (msg.waitingRoom) {
          setWaitingRoomList(msg.waitingRoom);
        }
      } else if (msg.type === "chat:message") {
        setMessages((prev) => [
          ...prev,
          {
            id: String(msg.id),
            senderName: msg.displayName,
            toName: "Everyone",
            message: msg.body,
            timestamp: msg.createdAt,
            isLocal: self?.userId === msg.userId,
          },
        ]);
      } else if (msg.type === "meeting:ended") {
        onLeave("Host ended the meeting");
      } else if (msg.type === "host:mute" && self && msg.toUserId === self.userId) {
        setMic(false);
        setToast("You were muted by the host");
      } else if (msg.type === "host:remove" && self && msg.toUserId === self.userId) {
        onLeave(msg.reason || "Removed by host");
      } else if (msg.type === "host:stop-share" && self && msg.toUserId === self.userId) {
        void stopShareRef.current?.();
        setToast("The host stopped your screen share");
      } else if (msg.type === "host:control") {
        applySnapshot(msg.controls);
      } else if (msg.type === "reaction:message") {
        pushReaction(msg.emoji);
      } else if (msg.type === "hand:raise") {
        setRaisedHands((prev) => new Set(prev).add(msg.userId));
        if (self && msg.userId === self.userId) setHandRaised(true);
      } else if (msg.type === "hand:lower") {
        setRaisedHands((prev) => {
          const next = new Set(prev);
          next.delete(msg.userId);
          return next;
        });
        if (self && msg.userId === self.userId) setHandRaised(false);
      } else if (msg.type === "poll:created") {
        setPolls((prev) => [...prev.filter((p) => p.id !== msg.poll.id), msg.poll]);
        setPanel("polls");
      } else if (msg.type === "poll:results") {
        setResults((prev) => ({ ...prev, [msg.pollId]: msg.counts }));
        if (self && msg.voterId === self.userId) {
          setMyVotes((prev) => ({ ...prev, [msg.pollId]: msg.optionIndex }));
        }
      } else if (msg.type === "whiteboard:state") {
        setWhiteboard(msg.open);
        if (msg.open) {
          if (msg.strokes) {
            setWbStrokes(msg.strokes.map((s) => ({ id: s.id, stroke: s.stroke })));
          }
          if (!self || msg.fromUserId !== self.userId) {
            setToast(`${msg.displayName} opened the whiteboard`);
          }
        } else if (!self || msg.fromUserId !== self.userId) {
          setToast(`${msg.displayName} closed the whiteboard`);
        }
      } else if (msg.type === "whiteboard:stroke") {
        setWhiteboard(true);
        setWbStrokes((prev) => {
          if (prev.some((s) => s.id === msg.id)) return prev;
          return [...prev, { id: msg.id, stroke: msg.stroke }];
        });
      } else if (msg.type === "whiteboard:clear") {
        setWbStrokes([]);
        setWbClearVersion((v) => v + 1);
        if (!self || msg.fromUserId !== self.userId) {
          setToast(`${msg.displayName} cleared the whiteboard`);
        }
      } else if (msg.type === "waiting:set") {
        setWaitingRoomList(msg.waiting);
        if (self) {
          setInWaitingRoom(msg.waiting.some((w) => w.userId === self.userId));
        }
      } else if (msg.type === "waiting:admitted") {
        setInWaitingRoom(false);
        setToast("The host admitted you to the meeting");
      } else if (msg.type === "error") {
        setToast(msg.message || msg.code);
      }
    });
  }, [subscribe, self, onLeave, pushReaction, applySnapshot, setRole]);

  const isHost = self?.role === "host";

  const stopShareRef = useRef<(() => Promise<void>) | null>(null);

  // Waiting room: silence media while held; restore pre-join intent when admitted.
  useEffect(() => {
    if (inWaitingRoom) {
      setMic(false);
      setCam(false);
      localStream?.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
      localStream?.getVideoTracks().forEach((t) => {
        t.enabled = false;
      });
    } else if (prevWaitingRef.current) {
      setMic(micOn);
      setCam(webcamOn);
      localStream?.getAudioTracks().forEach((t) => {
        t.enabled = micOn;
      });
      localStream?.getVideoTracks().forEach((t) => {
        t.enabled = webcamOn;
      });
    }
    prevWaitingRef.current = inWaitingRoom;
  }, [inWaitingRoom, micOn, webcamOn, localStream]);
  useEffect(() => {
    if (!isHost && !permissions.unmute && mic) {
      setMic(false);
      setToast("The host disabled unmuting");
    }
  }, [permissions.unmute, isHost, mic]);

  // Host revoked share → stop local share for participants.
  useEffect(() => {
    if (!isHost && !permissions.share && sharing) {
      void stopShareRef.current?.();
      setToast("The host disabled screen sharing");
    }
  }, [permissions.share, isHost, sharing]);

  async function ensureCameraTrack(): Promise<MediaStreamTrack | null> {
    if (cameraTrack && cameraTrack.readyState === "live") return cameraTrack;
    try {
      const camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      const track = camStream.getVideoTracks()[0];
      setCameraTrack(track);
      if (localStream) {
        const old = localStream.getVideoTracks();
        old.forEach((t) => {
          localStream.removeTrack(t);
          t.stop();
        });
        localStream.addTrack(track);
      } else {
        setLocalStream(new MediaStream([track]));
      }
      return track;
    } catch {
      setToast("Could not access camera");
      return null;
    }
  }

  async function toggleWebcam() {
    if (sharing) {
      setToast("Stop sharing before toggling camera");
      return;
    }
    if (cam) {
      localStream?.getVideoTracks().forEach((t) => {
        t.enabled = false;
      });
      setCam(false);
      return;
    }
    const track = await ensureCameraTrack();
    if (!track) return;
    track.enabled = true;
    await replaceVideoTrack(track);
    setCam(true);
  }

  async function stopShare() {
    if (!sharingRef.current) return;
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    sharingRef.current = false;
    setSharing(false);

    const restoreCam = camBeforeShareRef.current;
    const audio = localStream?.getAudioTracks() ?? [];
    if (restoreCam) {
      const track = await ensureCameraTrack();
      if (track) {
        track.enabled = true;
        const next = new MediaStream([...audio, track]);
        setLocalStream(next);
        await replaceVideoTrack(track);
        setCam(true);
      } else {
        setLocalStream(audio.length ? new MediaStream(audio) : null);
        await replaceVideoTrack(null);
        setCam(false);
      }
    } else {
      // Leave camera off — drop display track from the outbound stream.
      if (cameraTrack) cameraTrack.enabled = false;
      setLocalStream(audio.length ? new MediaStream(audio) : null);
      await replaceVideoTrack(null);
      setCam(false);
    }
    setToast("Screen share stopped");
  }
  stopShareRef.current = stopShare;

  async function toggleShare() {
    if (sharingRef.current) {
      await stopShare();
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setToast("Screen share needs HTTPS (or localhost)");
      return;
    }

    try {
      const display = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const track = display.getVideoTracks()[0];
      if (!track) {
        display.getTracks().forEach((t) => t.stop());
        setToast("No screen track available");
        return;
      }
      screenStreamRef.current = display;
      track.onended = () => {
        void stopShareRef.current?.();
      };

      camBeforeShareRef.current = cam;

      // Keep mic; swap video to the display track on a NEW MediaStream so the
      // <video> element and WebRTC peers both pick up the change.
      const audio = localStream?.getAudioTracks() ?? [];
      const next = new MediaStream([...audio, track]);
      setLocalStream(next);
      await replaceVideoTrack(track);

      sharingRef.current = true;
      setSharing(true);
      setCam(true);
      setToast("Sharing your screen");
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError") {
        setToast("Screen share permission denied");
      } else if (name === "NotFoundError") {
        setToast("No screen/window available to share");
      } else if (name === "NotSupportedError") {
        setToast("Screen share not supported in this browser");
      } else {
        setToast("Screen share cancelled or blocked");
      }
    }
  }

  function toggleRecording() {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    const stream = localStream;
    if (!stream) {
      setToast("Nothing to record yet");
      return;
    }
    try {
      recordedChunks.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => {
        if (e.data.size) recordedChunks.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(recordedChunks.current, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `meeting-${roomId}-${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        setToast("Recording saved");
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
      setToast("Recording started (saved locally when stopped)");
    } catch {
      setToast("Recording not supported in this browser");
    }
  }

  async function handleLeave() {
    try {
      await leaveMeeting(roomId);
    } catch {
      /* ignore */
    }
    localStream?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    onLeave();
  }

  async function handleEnd() {
    try {
      await endMeeting(roomId);
    } catch {
      /* socket event will still navigate others */
    }
    localStream?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    onLeave("Meeting ended");
  }

  const participantVMs: ParticipantVM[] = participants.map((p) => ({
    id: String(p.userId),
    name: p.displayName,
    isLocal: p.userId === self?.userId,
    isHost: p.role === "host",
    micOn: p.userId === self?.userId ? mic : true,
    webcamOn: p.userId === self?.userId ? cam : remoteStreams.has(p.userId),
    handRaised: raisedHands.has(p.userId),
    color: colorForId(String(p.userId)),
  }));

  const waitingVMs = waitingRoom.map((w) => ({
    id: String(w.userId),
    name: w.displayName,
  }));

  const others = participants.filter((p) => p.userId !== self?.userId);

  if (inWaitingRoom) {
    return <WaitingRoom roomId={roomId} name={name} onLeave={() => void handleLeave()} />;
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#000000] text-white">
      <TopBar
        meetingId={roomId}
        elapsed={formatElapsed(elapsed)}
        view={view}
        onSetView={setView}
        meetingTitle={`${name || "User"}'s Zoom Meeting`}
      />

      <div className="relative flex min-h-0 flex-1">
        <div className="relative flex min-h-0 flex-1 flex-col bg-[#000000]">
          <RecordingIndicator active={recording} />
          {mediaError && (
            <div className="bg-amber-600/90 px-4 py-2 text-center text-sm">{mediaError}</div>
          )}
          {!connected && (
            <div className="bg-zoom-blue/90 px-4 py-1.5 text-center text-xs">Connecting…</div>
          )}
          {toast && (
            <div className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 rounded-lg bg-black/80 px-4 py-2 text-sm">
              {toast}
            </div>
          )}
          <FloatingReactions reactions={reactions} />
          <div
            className={
              whiteboard
                ? "flex flex-1 items-center justify-center overflow-auto p-4"
                : others.length === 0 && view === "speaker"
                  ? "relative flex flex-1 items-center justify-center overflow-hidden"
                  : "flex flex-1 flex-wrap items-center justify-center gap-3 overflow-auto p-4"
            }
          >
            {whiteboard ? (
              <div className="h-full max-h-[70vh] w-full max-w-4xl">
                <DrawingCanvas
                  remoteStrokes={wbStrokes}
                  clearVersion={wbClearVersion}
                  onStroke={(id, stroke) => {
                    setWbStrokes((prev) =>
                      prev.some((s) => s.id === id) ? prev : [...prev, { id, stroke }],
                    );
                    send({
                      type: "whiteboard:stroke",
                      code: roomId,
                      id,
                      stroke,
                    });
                  }}
                  onClear={() => {
                    setWbStrokes([]);
                    setWbClearVersion((v) => v + 1);
                    send({ type: "whiteboard:clear", code: roomId });
                  }}
                />
              </div>
            ) : (
              <>
                <Tile
                  name={`${name || "You"}${sharing ? " (Sharing)" : ""}${handRaised ? " ✋" : ""}`}
                  displayName={name || "You"}
                  stream={localStream}
                  videoRef={localVideoRef}
                  muted
                  micOn={mic}
                  camOn={cam || sharing}
                  color={colorForId(String(self?.userId ?? name))}
                  solo={others.length === 0 && view === "speaker"}
                  large={view === "speaker"}
                  sharing={sharing}
                />
                {others.map((p) => (
                  <Tile
                    key={p.userId}
                    name={`${p.displayName}${raisedHands.has(p.userId) ? " ✋" : ""}`}
                    displayName={p.displayName}
                    stream={remoteStreams.get(p.userId) ?? null}
                    micOn
                    camOn={remoteStreams.has(p.userId)}
                    color={colorForId(String(p.userId))}
                    large={view === "speaker"}
                  />
                ))}
              </>
            )}
          </div>
        </div>

        {panel === "chat" && (
          <ChatPanel
            messages={messages}
            onClose={() => setPanel(null)}
            onSend={async (text) => {
              send({ type: "chat:send", code: roomId, body: text });
            }}
            disabled={!isHost && !permissions.chat}
          />
        )}
        {panel === "participants" && (
          <ParticipantsPanel
            participants={participantVMs}
            onClose={() => setPanel(null)}
            isHost={!!isHost}
            waiting={waitingVMs}
            onAdmit={(id) =>
              send({ type: "waiting:admit", code: roomId, toUserId: Number(id) })
            }
            onDeny={(id) =>
              send({ type: "waiting:deny", code: roomId, toUserId: Number(id) })
            }
            onRaiseHand={() => {
              const next = !handRaised;
              send({ type: next ? "hand:raise" : "hand:lower", code: roomId });
              setHandRaised(next);
            }}
            onMuteAll={
              isHost
                ? () => {
                    for (const p of participants) {
                      if (p.userId === self?.userId) continue;
                      send({ type: "host:mute", code: roomId, toUserId: p.userId });
                    }
                    setToast("Mute all sent");
                  }
                : undefined
            }
            renderRowActions={
              isHost
                ? (participantId) => (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        className="rounded px-2 py-0.5 text-xs hover:bg-hover"
                        onClick={() =>
                          send({
                            type: "host:mute",
                            code: roomId,
                            toUserId: Number(participantId),
                          })
                        }
                      >
                        Mute
                      </button>
                      <button
                        type="button"
                        className="rounded px-2 py-0.5 text-xs text-leave hover:bg-hover"
                        onClick={() =>
                          send({
                            type: "host:remove",
                            code: roomId,
                            toUserId: Number(participantId),
                          })
                        }
                      >
                        Remove
                      </button>
                    </div>
                  )
                : undefined
            }
          />
        )}
        {panel === "polls" && (
          <PollsPanel
            isHost={!!isHost}
            polls={polls}
            results={results}
            myVotes={myVotes}
            onClose={() => setPanel(null)}
            onCreate={(question, options) => {
              send({ type: "poll:create", code: roomId, question, options });
            }}
            onVote={(pollId, optionIndex) => {
              send({ type: "poll:vote", code: roomId, pollId, optionIndex });
            }}
          />
        )}
      </div>

      <ControlBar
        micOn={mic}
        webcamOn={cam || sharing}
        isHost={!!isHost}
        participantCount={Math.max(participants.length, 1)}
        activePanel={panel}
        onToggleMic={() => {
          if (!isHost && !permissions.unmute && !mic) {
            setToast("The host has disabled unmuting");
            return;
          }
          setMic((v) => !v);
        }}
        onToggleWebcam={() => void toggleWebcam()}
        onOpenPanel={(p) => setPanel((cur) => (cur === p ? null : p))}
        onLeave={() => void handleLeave()}
        onEnd={isHost ? () => void handleEnd() : undefined}
        onShareScreen={() => {
          if (!isHost && !permissions.share) {
            setToast("The host has disabled screen sharing");
            return;
          }
          void toggleShare();
        }}
        screenSharing={sharing}
        onWhiteboard={() => {
          const next = !whiteboard;
          setWhiteboard(next);
          if (next) {
            setToast("Whiteboard open");
            send({ type: "whiteboard:open", code: roomId });
          } else {
            setToast("Whiteboard closed");
            send({ type: "whiteboard:close", code: roomId });
          }
        }}
        onReact={(emoji) => {
          send({ type: "reaction:send", code: roomId, emoji });
          pushReaction(emoji);
        }}
        onRaiseHand={() => {
          const next = !handRaised;
          send({ type: next ? "hand:raise" : "hand:lower", code: roomId });
          setHandRaised(next);
        }}
        onToggleRecording={() => toggleRecording()}
        recordingActive={recording}
        onAiClick={() => setToast("Zoom AI Companion — coming soon")}
        controls={{
          locked,
          waitingRoomEnabled,
          permissions,
        }}
        onToggleLock={() => {
          const next = !locked;
          setLocked(next);
          send({
            type: "host:control",
            code: roomId,
            controls: { locked: next, waitingRoomEnabled, permissions },
          });
          void fetch(`/api/meetings/${encodeURIComponent(roomId)}/lock`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ locked: next }),
          }).catch(() => undefined);
        }}
        onToggleWaitingRoom={() => {
          const next = !waitingRoomEnabled;
          setWaitingRoom(next);
          send({
            type: "host:control",
            code: roomId,
            controls: { locked, waitingRoomEnabled: next, permissions },
          });
        }}
        onTogglePermission={(p) => {
          const next = { ...permissions, [p]: !permissions[p] };
          setPermission(p, next[p]);
          send({
            type: "host:control",
            code: roomId,
            controls: { locked, waitingRoomEnabled, permissions: next },
          });
          if (!next.unmute) {
            for (const participant of participants) {
              if (participant.userId === self?.userId) continue;
              send({ type: "host:mute", code: roomId, toUserId: participant.userId });
            }
          }
          if (!next.share) {
            for (const participant of participants) {
              if (participant.userId === self?.userId) continue;
              send({ type: "host:stop-share", code: roomId, toUserId: participant.userId });
            }
          }
        }}
      />
    </div>
  );
}

function Tile({
  name,
  displayName,
  stream,
  videoRef,
  muted,
  micOn,
  camOn,
  color,
  large,
  solo,
  sharing,
}: {
  name: string;
  displayName: string;
  stream: MediaStream | null;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
  muted?: boolean;
  micOn: boolean;
  camOn: boolean;
  color: string;
  large?: boolean;
  /** Full-bleed speaker stage (matches Zoom solo view). */
  solo?: boolean;
  sharing?: boolean;
}) {
  const innerRef = useRef<HTMLVideoElement | null>(null);
  const letter = initials(displayName.replace(/[✋(].*$/, "").trim() || "U");
  const videoTrackId = stream?.getVideoTracks()[0]?.id ?? "";

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    // Always re-bind when the stream or its video track changes (screen share swap).
    el.srcObject = stream;
    if (stream && camOn) {
      void el.play().catch(() => undefined);
    }
    if (videoRef) {
      (videoRef as React.MutableRefObject<HTMLVideoElement | null>).current = el;
    }
  }, [stream, videoRef, camOn, videoTrackId]);

  const badge = (
    <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 rounded bg-black/55 px-2 py-1 text-xs text-white">
      {!micOn ? (
        <MicOff className="h-3.5 w-3.5 shrink-0 text-[#F05C54]" strokeWidth={2.5} />
      ) : (
        <Mic className="h-3.5 w-3.5 shrink-0 text-white/90" strokeWidth={2} />
      )}
      <span className="max-w-[200px] truncate font-medium">{name}</span>
    </div>
  );

  const showVideo = Boolean(camOn && stream && stream.getVideoTracks().some((t) => t.readyState === "live"));
  const fit = sharing ? "object-contain bg-black" : "object-cover";

  if (solo) {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-black">
        <video
          ref={innerRef}
          autoPlay
          playsInline
          muted={muted}
          className={`absolute inset-0 h-full w-full ${fit} ${showVideo ? "block" : "hidden"}`}
        />
        {!showVideo && (
          <div
            className="flex h-[120px] w-[120px] items-center justify-center rounded-md text-[48px] font-semibold text-white shadow-sm"
            style={{ backgroundColor: color }}
          >
            {letter}
          </div>
        )}
        {badge}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-lg bg-[#242424] ${
        large ? "h-full max-h-[72vh] w-full max-w-5xl" : "h-48 w-72"
      }`}
    >
      <video
        ref={innerRef}
        autoPlay
        playsInline
        muted={muted}
        className={`h-full w-full ${fit} ${showVideo ? "block" : "hidden"}`}
      />
      {!showVideo && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="flex h-24 w-24 items-center justify-center rounded-md text-3xl font-semibold text-white"
            style={{ backgroundColor: color }}
          >
            {letter}
          </div>
        </div>
      )}
      {badge}
    </div>
  );
}


