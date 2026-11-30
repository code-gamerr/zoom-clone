"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Video } from "lucide-react";
import Button from "@/components/ui/Button";
import { useUserStore } from "@/store/useUserStore";
import { useSessionStore } from "@/store/useSessionStore";
import { getMeeting, normalizeMeetingCode } from "@/lib/api/meetings";

export default function Join() {
  const router = useRouter();
  const { displayName, setDisplayName } = useUserStore();
  const setRole = useSessionStore((s) => s.setRole);
  const [meetingId, setMeetingId] = useState("");
  const [name, setName] = useState(displayName);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const canJoin = meetingId.trim().length > 0 && name.trim().length > 0;

  async function join() {
    if (!canJoin || joining) return;
    const id = normalizeMeetingCode(meetingId);
    setJoining(true);
    setError(null);
    try {
      const meeting = await getMeeting(id);
      if (meeting.status === "ended") {
        setError("This meeting has ended.");
        setJoining(false);
        return;
      }
      setDisplayName(name.trim());
      setRole("participant");
      router.push(`/meeting/${meeting.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Meeting not found");
      setJoining(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col bg-portal-bg">
      <header className="flex h-14 items-center border-b border-portal-border bg-portal-card px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2">
          <Video className="h-6 w-6 text-zoom-blue" />
          <span className="text-lg font-semibold text-text-on-light">VideoMeet</span>
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 md:px-6">
        <div className="w-full max-w-sm rounded-2xl bg-portal-card p-6 shadow-sm ring-1 ring-portal-border md:p-8">
          <h1 className="mb-6 text-center text-2xl font-semibold text-text-on-light">
            Join a Meeting
          </h1>
          <div className="space-y-3">
            <input
              value={meetingId}
              onChange={(e) => setMeetingId(e.target.value)}
              placeholder="Meeting ID"
              className="w-full rounded-lg border border-portal-border px-4 py-2.5 text-sm text-text-on-light outline-none focus:border-zoom-blue focus:ring-1 focus:ring-zoom-blue"
            />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="w-full rounded-lg border border-portal-border px-4 py-2.5 text-sm text-text-on-light outline-none focus:border-zoom-blue focus:ring-1 focus:ring-zoom-blue"
            />
            {error && <p className="text-sm text-leave">{error}</p>}
            <Button className="w-full" disabled={!canJoin || joining} onClick={() => void join()}>
              {joining ? "Checking…" : "Join"}
            </Button>
          </div>
          <p className="mt-4 text-center text-xs text-text-secondary">
            By clicking &quot;Join&quot;, you agree to our Terms of Service and Privacy Statement.
          </p>
        </div>
      </main>
    </div>
  );
}
