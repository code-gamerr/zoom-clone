"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Video, Plus, Calendar, Clock, X } from "lucide-react";
import ActionTile from "@/components/home/ActionTile";
import { createMeeting, fetchDashboard, type Meeting } from "@/lib/api/meetings";
import { useMeetingsStore } from "@/store/useMeetingsStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useUserStore } from "@/store/useUserStore";
import { PORTAL_TOAST_KEY } from "@/lib/portalToast";

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function Home() {
  const router = useRouter();
  const now = useClock();
  const localMeetings = useMeetingsStore((s) => s.meetings);
  const setRole = useSessionStore((s) => s.setRole);
  const setDisplayName = useUserStore((s) => s.setDisplayName);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [apiUpcoming, setApiUpcoming] = useState<Meeting[]>([]);
  const [apiRecent, setApiRecent] = useState<Meeting[]>([]);

  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    try {
      const msg = sessionStorage.getItem(PORTAL_TOAST_KEY);
      if (msg) {
        sessionStorage.removeItem(PORTAL_TOAST_KEY);
        setToast(msg);
      }
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    void fetchDashboard()
      .then((dash) => {
        setApiUpcoming(dash.upcoming);
        setApiRecent(dash.recent);
        if (dash.user?.displayName) setDisplayName(dash.user.displayName);
      })
      .catch(() => undefined);
  }, [setDisplayName]);

  const upcoming = useMemo(() => {
    const fromLocal = localMeetings.map((m) => ({
      key: m.id,
      topic: m.topic,
      startsAt: m.startsAt,
      durationMinutes: m.durationMinutes,
      roomId: m.roomId,
    }));
    const fromApi = apiUpcoming.map((m) => ({
      key: `api-${m.code}`,
      topic: m.title,
      startsAt: m.scheduledStartAt || m.createdAt,
      durationMinutes: m.durationMinutes || 30,
      roomId: m.code,
    }));
    const seen = new Set<string>();
    const merged = [...fromLocal, ...fromApi].filter((m) => {
      if (seen.has(m.roomId)) return false;
      seen.add(m.roomId);
      return true;
    });
    return merged.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }, [localMeetings, apiUpcoming]);

  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  async function startInstant() {
    setStarting(true);
    setStartError(null);
    setRole("host");
    try {
      const meeting = await createMeeting({ title: "Zoom Meeting", scheduledStartAt: null });
      router.push(`/meeting/${meeting.code}?role=host`);
    } catch (err) {
      setStartError(err instanceof Error ? err.message : "Failed to create meeting");
      setStarting(false);
    }
  }

  return (
    <div className="min-h-screen bg-portal-bg">
      {toast && (
        <div className="fixed left-1/2 top-4 z-50 flex -translate-x-1/2 items-center gap-3 rounded-lg bg-leave px-4 py-2.5 text-sm text-white shadow-lg">
          <span>{toast}</span>
          <button
            onClick={() => setToast(null)}
            className="rounded p-0.5 hover:bg-white/20"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <header className="flex h-14 items-center justify-between border-b border-portal-border bg-portal-card px-4 md:px-6">
        <div className="flex items-center gap-2">
          <Video className="h-6 w-6 text-zoom-blue" />
          <span className="text-lg font-semibold text-text-on-light">Zoom</span>
        </div>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zoom-blue text-sm font-medium text-white">
          Z
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 md:px-6">
        <div className="mb-10 text-center">
          <div className="flex items-center justify-center gap-2 text-text-secondary">
            <Clock className="h-4 w-4" />
            <span className="text-sm">{date}</span>
          </div>
          <div className="mt-1 text-4xl font-light tabular-nums text-text-on-light md:text-6xl">
            {time}
          </div>
        </div>

        <div className="mx-auto grid max-w-xl grid-cols-3 gap-4">
          <ActionTile icon={Video} label="New Meeting" color="#f56b3d" onClick={startInstant} />
          <ActionTile icon={Plus} label="Join" color="#2d8cff" onClick={() => router.push("/join")} />
          <ActionTile
            icon={Calendar}
            label="Schedule"
            color="#2d8cff"
            onClick={() => router.push("/me/booking-pages?tab=scheduled-events")}
          />
        </div>

        {starting && (
          <p className="mt-4 text-center text-sm text-text-secondary">Creating meeting…</p>
        )}
        {startError && <p className="mt-4 text-center text-sm text-leave">{startError}</p>}

        <section className="mx-auto mt-12 max-w-2xl">
          <h2 className="mb-3 text-sm font-semibold text-text-on-light">Upcoming meetings</h2>
          {upcoming.length === 0 ? (
            <div className="rounded-xl border border-dashed border-portal-border bg-portal-card p-8 text-center text-sm text-text-secondary">
              No upcoming meetings. Click <span className="font-medium">Schedule</span> to plan one.
            </div>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((m) => (
                <li
                  key={m.key}
                  className="flex items-center justify-between rounded-xl bg-portal-card p-4 shadow-sm ring-1 ring-portal-border"
                >
                  <div>
                    <p className="font-medium text-text-on-light">{m.topic}</p>
                    <p className="text-xs text-text-secondary">
                      {new Date(m.startsAt).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {m.durationMinutes} min · ID {m.roomId}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setRole("host");
                      router.push(`/meeting/${m.roomId}`);
                    }}
                    className="rounded-md bg-zoom-blue px-4 py-1.5 text-sm font-medium text-white hover:bg-zoom-blue-hover"
                  >
                    Start
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mx-auto mt-10 max-w-2xl">
          <h2 className="mb-3 text-sm font-semibold text-text-on-light">Recent meetings</h2>
          {apiRecent.length === 0 ? (
            <div className="rounded-xl border border-dashed border-portal-border bg-portal-card p-6 text-center text-sm text-text-secondary">
              No recent meetings yet.
            </div>
          ) : (
            <ul className="space-y-2">
              {apiRecent.map((m) => (
                <li
                  key={m.code}
                  className="flex items-center justify-between rounded-xl bg-portal-card p-4 shadow-sm ring-1 ring-portal-border"
                >
                  <div>
                    <p className="font-medium text-text-on-light">{m.title}</p>
                    <p className="text-xs text-text-secondary">
                      {m.status} · ID {m.code}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
