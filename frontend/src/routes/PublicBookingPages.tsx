"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  absoluteInviteUrl,
  bookPublicSlot,
  fetchPublicBookingProfile,
  type BookingEvent,
  type PublicBookingProfile,
} from "@/lib/api/bookingPages";
import type { BookingPage } from "@/lib/bookingPages";
import { KIND_LABEL } from "@/lib/bookingPages";
import { ApiError } from "@/lib/api/client";
import "@/styles/booking-pages.css";

function minLocalDatetimeValue(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function localInputToIso(value: string): string {
  const d = new Date(value);
  return d.toISOString();
}

export default function PublicBookingPages({ slug }: { slug: string }) {
  const [profile, setProfile] = useState<PublicBookingProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inviteeName, setInviteeName] = useState("");
  const [inviteeEmail, setInviteeEmail] = useState("");
  const [startsLocal, setStartsLocal] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState<BookingEvent | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const next = await fetchPublicBookingProfile(slug);
        if (cancelled) return;
        setProfile(next);
        setSelectedId(next.pages[0]?.id ?? null);
      } catch (err) {
        if (cancelled) return;
        const message =
          err instanceof ApiError && err.status === 404
            ? "This booking page was not found."
            : "Could not load this booking page.";
        setError(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const selected: BookingPage | null = useMemo(() => {
    if (!profile || !selectedId) return null;
    return profile.pages.find((p) => p.id === selectedId) ?? null;
  }, [profile, selectedId]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2200);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selected || submitting) return;
    if (!inviteeName.trim() || !startsLocal) {
      flash("Name and date/time are required");
      return;
    }
    setSubmitting(true);
    try {
      const result = await bookPublicSlot(slug, selected.id, {
        inviteeName: inviteeName.trim(),
        inviteeEmail: inviteeEmail.trim() || undefined,
        startsAt: localInputToIso(startsLocal),
      });
      setBooked(result);
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not book this slot");
    } finally {
      setSubmitting(false);
    }
  }

  function copyMeetingLink() {
    if (!booked?.inviteLink) return;
    void navigator.clipboard?.writeText(absoluteInviteUrl(booked.inviteLink)).then(
      () => flash("Meeting link copied"),
      () => flash("Could not copy"),
    );
  }

  if (loading) {
    return (
      <div className="zs zs-public-shell">
        <p className="zs-placeholder">Loading…</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="zs zs-public-shell">
        <h1 className="zs-h1">Booking unavailable</h1>
        <p className="zs-placeholder zs-error">{error || "Not found"}</p>
        <Link href="/me/booking-pages" className="zs-public">
          Back to Scheduler
        </Link>
      </div>
    );
  }

  if (booked) {
    const when = new Date(booked.startsAt);
    return (
      <div className="zs zs-public-shell">
        <h1 className="zs-h1">You’re booked</h1>
        <p className="zs-placeholder">
          {booked.bookingPageName || "Meeting"} with {profile.displayName}
        </p>
        <article className="zs-card" style={{ maxWidth: 480, marginTop: 16 }}>
          <div className="zs-card-accent" style={{ background: "#0d6bde" }} />
          <div className="zs-card-body">
            <p className="zs-card-title">{when.toLocaleString()}</p>
            <p className="zs-card-meta">
              {booked.durationMins ? `${booked.durationMins} mins · ` : ""}
              {booked.inviteeName}
            </p>
            {booked.meetingCode ? <p className="zs-card-meta">Meeting {booked.meetingCode}</p> : null}
            <div className="zs-card-actions">
              <button type="button" className="zs-chip" onClick={copyMeetingLink}>
                Copy meeting link
              </button>
              {booked.inviteLink ? (
                <Link className="zs-chip" href={booked.inviteLink}>
                  Join meeting
                </Link>
              ) : null}
            </div>
          </div>
        </article>
        {toast ? <div className="zs-toast">{toast}</div> : null}
      </div>
    );
  }

  return (
    <div className="zs zs-public-shell">
      <p className="zs-eyebrow">{profile.displayName}</p>
      <h1 className="zs-h1">Book a meeting</h1>
      <p className="zs-placeholder">Pick a booking type, then choose a date and time. Times are shown in your local timezone.</p>

      {profile.pages.length === 0 ? (
        <p className="zs-placeholder">This host has no enabled booking pages right now.</p>
      ) : (
        <form className="zs-public-form" onSubmit={(e) => void onSubmit(e)}>
          <div className="zs-type-grid" style={{ marginBottom: 16 }}>
            {profile.pages.map((page) => (
              <button
                key={page.id}
                type="button"
                className={`zs-type${selectedId === page.id ? " is-on" : ""}`}
                onClick={() => setSelectedId(page.id)}
              >
                <strong>{page.name}</strong>
                <span>
                  {page.durationMins} mins · {KIND_LABEL[page.kind] || page.kind}
                </span>
              </button>
            ))}
          </div>

          <label className="zs-field">
            Your name
            <input
              value={inviteeName}
              onChange={(e) => setInviteeName(e.target.value)}
              placeholder="Jane Doe"
              required
              maxLength={80}
            />
          </label>
          <label className="zs-field">
            Email (optional)
            <input
              type="email"
              value={inviteeEmail}
              onChange={(e) => setInviteeEmail(e.target.value)}
              placeholder="you@example.com"
              maxLength={254}
            />
          </label>
          <label className="zs-field">
            Date and time
            <input
              type="datetime-local"
              value={startsLocal}
              min={minLocalDatetimeValue()}
              onChange={(e) => setStartsLocal(e.target.value)}
              required
            />
          </label>

          <div className="zs-dialog-actions" style={{ justifyContent: "flex-start", marginTop: 8 }}>
            <button type="submit" className="zs-btn-primary" disabled={submitting || !selected}>
              {submitting ? "Booking…" : "Confirm booking"}
            </button>
          </div>
        </form>
      )}

      {toast ? <div className="zs-toast">{toast}</div> : null}
    </div>
  );
}
