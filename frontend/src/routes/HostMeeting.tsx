"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { createMeeting } from "@/lib/api/meetings";
import { useSessionStore } from "@/store/useSessionStore";

/**
 * Zoom-style "Host / start meeting" launch page:
 * Join from Zoom Workplace app | Join from browser
 */
export default function HostMeeting() {
  const router = useRouter();
  const setRole = useSessionStore((s) => s.setRole);
  const [showAppHint, setShowAppHint] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openApp() {
    setShowAppHint(true);
  }

  async function joinFromBrowser() {
    if (starting) return;
    setStarting(true);
    setError(null);
    setRole("host");
    try {
      const meeting = await createMeeting({ title: "Zoom Meeting", scheduledStartAt: null });
      router.push(`/meeting/${meeting.code}?role=host`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create meeting");
      setStarting(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col bg-white text-[#232333]">
      <header className="flex h-14 items-center justify-between px-6 md:px-10">
        <Link href="/" className="inline-flex items-center" aria-label="Zoom home">
          <img
            src="/assets/zoom/assets/zoommedia/logo-zoom@2x.png"
            alt="zoom"
            className="h-6 w-auto"
          />
        </Link>
        <div className="flex items-center gap-5 text-sm text-[#232333]">
          <a href="https://support.zoom.com/" className="hover:underline" target="_blank" rel="noreferrer">
            Support
          </a>
          <button type="button" className="inline-flex items-center gap-1 hover:underline">
            English
            <span aria-hidden className="text-[10px] leading-none">
              ▾
            </span>
          </button>
        </div>
      </header>

      <main className="relative flex flex-1 flex-col items-center px-4 pb-16 pt-16 md:pt-24">
        <h1 className="mb-10 text-center text-[40px] font-semibold leading-tight tracking-tight md:text-[44px]">
          Join meeting
        </h1>

        <div className="relative w-full max-w-[420px]">
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={openApp}
              className="w-full rounded-xl bg-[#0E72ED] px-6 py-3.5 text-base font-medium text-white transition hover:bg-[#0b63d1]"
            >
              Join from Zoom Workplace app
            </button>
            <button
              type="button"
              onClick={() => void joinFromBrowser()}
              disabled={starting}
              className="w-full rounded-xl border border-[#e0e0e0] bg-white px-6 py-3.5 text-base font-medium text-[#232333] transition hover:bg-[#f7f7f7] disabled:opacity-60"
            >
              {starting ? "Starting…" : "Join from browser"}
            </button>
          </div>

          {error && (
            <p className="mt-3 text-center text-sm text-[#cc3b33]">{error}</p>
          )}

          {showAppHint && (
            <div className="absolute left-full top-0 ml-4 hidden w-[260px] rounded-lg border border-[#e5e5e5] bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,0.12)] lg:block">
              <button
                type="button"
                onClick={() => setShowAppHint(false)}
                className="absolute right-2 top-2 rounded p-1 text-[#747487] hover:bg-[#f2f2f2]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="pr-4 text-sm font-semibold text-[#232333]">
                Did not open Zoom Workplace app?
              </p>
              <p className="mt-2 text-sm leading-snug text-[#747487]">
                Please{" "}
                <a
                  href="https://zoom.us/download"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#0E72ED] hover:underline"
                >
                  download
                </a>{" "}
                and install the app and click Join from Zoom Workplace app again.
              </p>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-[#747487]">
          Don&apos;t have the Zoom Workplace app installed?{" "}
          <a
            href="https://zoom.us/download"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[#0E72ED] hover:underline"
          >
            Download Now
          </a>
        </p>

        <p className="mt-10 max-w-md text-center text-xs leading-relaxed text-[#747487]">
          By joining a meeting, you agree to our{" "}
          <a href="https://www.zoom.com/en/trust/terms/" className="text-[#0E72ED] hover:underline" target="_blank" rel="noreferrer">
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="https://explore.zoom.us/en/privacy/" className="text-[#0E72ED] hover:underline" target="_blank" rel="noreferrer">
            Privacy Statement
          </a>
          .
        </p>
      </main>

      <footer className="border-t border-transparent px-4 pb-6 pt-2 text-center text-[11px] text-[#747487]">
        <p>©{new Date().getFullYear()} Zoom Communications, Inc. All rights reserved.</p>
        <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <a href="https://www.zoom.com/en/trust/" className="hover:underline" target="_blank" rel="noreferrer">
            Trust Center
          </a>
          <span aria-hidden>|</span>
          <a href="https://explore.zoom.us/en/acceptable-use/" className="hover:underline" target="_blank" rel="noreferrer">
            Acceptable Use Guidelines
          </a>
          <span aria-hidden>|</span>
          <a href="https://explore.zoom.us/en/legal/" className="hover:underline" target="_blank" rel="noreferrer">
            Legal &amp; Compliance
          </a>
          <span aria-hidden>|</span>
          <span>Do Not Sell My Personal Information</span>
          <span aria-hidden>|</span>
          <span>Cookie Preferences</span>
        </p>
      </footer>
    </div>
  );
}
