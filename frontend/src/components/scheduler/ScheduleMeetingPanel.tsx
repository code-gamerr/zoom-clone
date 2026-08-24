"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { createMeeting } from "@/lib/api/meetings";
import { absoluteInviteUrl } from "@/lib/api/bookingPages";
import { useMeetingsStore } from "@/store/useMeetingsStore";
import { useUserStore } from "@/store/useUserStore";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function defaultDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function defaultTime(): string {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export type ScheduledMeetingResult = {
  id: number;
  code: string;
  title: string;
  inviteLink: string;
  startsAt: string;
  durationMinutes: number;
};

type Props = {
  onScheduled?: (meeting: ScheduledMeetingResult) => void;
};

export default function ScheduleMeetingPanel({ onScheduled }: Props) {
  const addMeeting = useMeetingsStore((s) => s.addMeeting);
  const displayName = useUserStore((s) => s.displayName);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState(defaultTime);
  const [duration, setDuration] = useState(30);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<ScheduledMeetingResult | null>(null);
  const [copied, setCopied] = useState(false);

  const startsAt = useMemo(() => new Date(`${date}T${time}:00`), [date, time]);

  async function save() {
    if (Number.isNaN(startsAt.getTime())) {
      setError("Pick a valid date and time");
      return;
    }
    if (startsAt.getTime() < Date.now() - 60_000) {
      setError("Start time must be in the future");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const topic = title.trim() || "Meeting";
      const meeting = await createMeeting({
        title: topic,
        scheduledStartAt: startsAt.toISOString(),
        durationMinutes: duration,
      });
      const inviteLink = meeting.inviteLink || `/meeting/${meeting.code}`;
      const result: ScheduledMeetingResult = {
        id: meeting.id,
        code: meeting.code,
        title: meeting.title,
        inviteLink,
        startsAt: meeting.scheduledStartAt || startsAt.toISOString(),
        durationMinutes: duration,
      };
      addMeeting({
        id: String(meeting.id),
        topic: meeting.title,
        roomId: meeting.code,
        startsAt: result.startsAt,
        durationMinutes: duration,
        hostName: displayName || "Host",
        videoOn: true,
        muteOnEntry: true,
      });
      setCreated(result);
      onScheduled?.(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to schedule meeting");
    } finally {
      setSaving(false);
    }
  }

  async function copyLink() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(absoluteInviteUrl(created.inviteLink));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy link");
    }
  }

  function reset() {
    setCreated(null);
    setTitle("");
    setDate(defaultDate());
    setTime(defaultTime());
    setDuration(30);
    setError(null);
    setCopied(false);
  }

  if (created) {
    const when = new Date(created.startsAt);
    return (
      <article className="zs-card zs-schedule-panel" aria-label="Meeting scheduled">
        <div className="zs-card-accent" style={{ background: "#0d6bde" }} />
        <div className="zs-card-body">
          <p className="zs-card-title">Meeting scheduled</p>
          <p className="zs-card-meta">{created.title}</p>
          <p className="zs-card-meta">
            {when.toLocaleDateString(undefined, {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
            {" · "}
            {when.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
            {" · "}
            {created.durationMinutes} mins
          </p>
          <p className="zs-card-meta zs-schedule-link">{absoluteInviteUrl(created.inviteLink)}</p>
          <div className="zs-card-actions">
            <button type="button" className="zs-chip" onClick={() => void copyLink()}>
              {copied ? "Copied" : "Copy meeting link"}
            </button>
            <Link className="zs-chip" href={created.inviteLink}>
              Open meeting
            </Link>
            <button type="button" className="zs-chip" onClick={reset}>
              Schedule another
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="zs-card zs-schedule-panel" aria-label="Schedule a meeting">
      <div className="zs-card-accent" style={{ background: "#0d6bde" }} />
      <div className="zs-card-body">
        <p className="zs-card-title">Schedule a meeting</p>
        <p className="zs-card-meta">Like Google Meet — pick date and time, then share the link.</p>

        <label className="zs-field">
          Title (optional)
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add title"
            maxLength={120}
          />
        </label>

        <div className="zs-schedule-grid">
          <label className="zs-field">
            Date
            <input type="date" value={date} min={defaultDate()} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="zs-field">
            Time
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        </div>

        <label className="zs-field">
          Duration
          <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {[15, 30, 45, 60, 90, 120].map((d) => (
              <option key={d} value={d}>
                {d} minutes
              </option>
            ))}
          </select>
        </label>

        {error ? <p className="zs-placeholder zs-error">{error}</p> : null}

        <div className="zs-dialog-actions" style={{ justifyContent: "flex-start", marginTop: 4 }}>
          <button type="button" className="zs-btn-primary" disabled={saving} onClick={() => void save()}>
            {saving ? "Creating…" : "Save"}
          </button>
        </div>
      </div>
    </article>
  );
}
