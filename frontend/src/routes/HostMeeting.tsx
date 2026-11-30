"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createMeeting } from "@/lib/api/meetings";
import { useSessionStore } from "@/store/useSessionStore";

/**
 * "Host / start meeting" launch page
 */
export default function HostMeeting() {
  const router = useRouter();
  const setRole = useSessionStore((s) => s.setRole);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function joinFromBrowser() {
    if (starting) return;
    setStarting(true);
    setError(null);
    setRole("host");
    try {
      const meeting = await createMeeting({ title: "Video Meeting", scheduledStartAt: null });
      router.push(`/meeting/${meeting.code}?role=host`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create meeting");
      setStarting(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col bg-white text-[#232333]">
      <header className="flex h-14 items-center justify-between px-6 md:px-10">
        <Link href="/" className="inline-flex items-center gap-2" aria-label="VideoMeet home">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600">
            <span className="text-lg font-bold text-white">V</span>
          </div>
          <span className="text-xl font-semibold text-gray-900">VideoMeet</span>
        </Link>
        <div className="flex items-center gap-5 text-sm text-[#232333]">
          <Link href="/portal" className="hover:underline">
            Dashboard
          </Link>
          <Link href="/join" className="hover:underline">
            Join Meeting
          </Link>
        </div>
      </header>

      <main className="relative flex flex-1 flex-col items-center px-4 pb-16 pt-16 md:pt-24">
        <h1 className="mb-10 text-center text-[40px] font-semibold leading-tight tracking-tight md:text-[44px]">
          Start a Meeting
        </h1>

        <div className="relative w-full max-w-[420px]">
          <button
            type="button"
            onClick={() => void joinFromBrowser()}
            disabled={starting}
            className="w-full rounded-xl bg-[#0E72ED] px-6 py-3.5 text-base font-medium text-white transition hover:bg-[#0b63d1] disabled:opacity-60"
          >
            {starting ? "Starting…" : "Start Meeting Now"}
          </button>

          {error && (
            <p className="mt-3 text-center text-sm text-[#cc3b33]">{error}</p>
          )}
        </div>

        <p className="mt-10 max-w-md text-center text-xs leading-relaxed text-[#747487]">
          Your meeting will start instantly with a unique meeting code that you can share with participants.
        </p>
      </main>

      <footer className="border-t border-transparent px-4 pb-6 pt-2 text-center text-[11px] text-[#747487]">
        <p>© {new Date().getFullYear()} VideoMeet. Open source video conferencing.</p>
      </footer>
    </div>
  );
}
