"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import PreJoin from "@/components/meeting/PreJoin";
import LocalMeeting from "@/components/meeting/LocalMeeting";
import { getMeeting, joinMeeting, normalizeMeetingCode } from "@/lib/api/meetings";
import { useUserStore } from "@/store/useUserStore";
import { useSessionStore } from "@/store/useSessionStore";

import { PORTAL_TOAST_KEY } from "@/lib/portalToast";

export default function MeetingRoom() {
  const params = useParams<{ roomId: string }>();
  const rawId = typeof params.roomId === "string" ? params.roomId : "";
  const roomId = normalizeMeetingCode(rawId);
  const router = useRouter();
  const displayName = useUserStore((s) => s.displayName);

  const [joined, setJoined] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [webcamOn, setWebcamOn] = useState(true);
  const [gateError, setGateError] = useState<string | null>(null);

  const leave = (reason?: string) => {
    if (reason) {
      try {
        sessionStorage.setItem(PORTAL_TOAST_KEY, reason);
      } catch {
        /* ignore */
      }
    }
    router.push("/portal");
  };

  if (!roomId) {
    return (
      <CredentialsGate
        title="Invalid meeting"
        message="This meeting link is not valid. Start or join a meeting from the home page."
      />
    );
  }

  const handleJoin = async ({
    micOn: m,
    webcamOn: w,
    name,
  }: {
    micOn: boolean;
    webcamOn: boolean;
    name: string;
  }) => {
    setMicOn(m);
    setWebcamOn(w);
    setGateError(null);
    try {
      await getMeeting(roomId);
      const joined = await joinMeeting(roomId, name || displayName);
      if (joined.participant.role === "host" || joined.participant.role === "participant") {
        useSessionStore.getState().setRole(joined.participant.role as "host" | "participant");
      }
      setJoined(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not join meeting. Check the ID and try again.";
      setGateError(message);
      throw new Error(message);
    }
  };

  if (!joined) {
    return (
      <>
        <PreJoin onJoin={handleJoin} />
        {gateError && (
          <p className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-leave px-4 py-2 text-sm text-white">
            {gateError}
          </p>
        )}
      </>
    );
  }

  return (
    <LocalMeeting
      key={roomId}
      roomId={roomId}
      name={displayName}
      micOn={micOn}
      webcamOn={webcamOn}
      onLeave={leave}
    />
  );
}

function CredentialsGate({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 bg-portal-bg px-4 text-center">
      <h1 className="text-xl font-semibold text-text-on-light">{title}</h1>
      <p className="max-w-md text-sm text-text-secondary">{message}</p>
      <Link href="/" className="text-sm font-medium text-zoom-blue hover:underline">
        Back to home
      </Link>
    </div>
  );
}

