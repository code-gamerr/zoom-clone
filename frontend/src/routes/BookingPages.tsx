"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useUserStore } from "@/store/useUserStore";
import { initials } from "@/lib/mock";
import {
  CHECKLIST,
  CREATE_TYPES,
  KIND_LABEL,
  NAV_ITEMS,
  type BookingKind,
  type BookingPage,
  slugFromName,
} from "@/lib/bookingPages";
import {
  absoluteInviteUrl,
  cancelBookingEvent,
  createBookingPage,
  deleteBookingPage,
  fetchBookingEvents,
  fetchBookingPages,
  saveBookingChecklist,
  updateBookingPage,
  type BookingEvent,
} from "@/lib/api/bookingPages";
import { fetchUpcomingMeetings, type Meeting } from "@/lib/api/meetings";
import ScheduleMeetingPanel from "@/components/scheduler/ScheduleMeetingPanel";
import AvailabilityPanel from "@/components/scheduler/AvailabilityPanel";
import "@/styles/booking-pages.css";

type TabId = (typeof NAV_ITEMS)[number]["id"] | "team-scheduling" | "settings";

function isTabId(value: string | null): value is TabId {
  if (!value) return false;
  return (
    NAV_ITEMS.some((item) => item.id === value) ||
    value === "team-scheduling" ||
    value === "settings"
  );
}

function Ico({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function ZoomWordmark() {
  return (
    <svg viewBox="0 0 114 26" width="92" height="20" aria-hidden="true">
      <path
        fill="currentColor"
        d="M23.7 25.3H3.6c-1.3 0-2.6-.7-3.2-1.9-.7-1.4-.4-3 .6-4.1L14.9 5.3H4.9C2.1 5.3 0 3.1 0 .3h18.5c1.3 0 2.6.7 3.2 1.9.7 1.4.4 3-.6 4.1L7.1 20.3h11.6c2.8 0 5 2.2 5 5zm79.6-25.3c-2.9 0-5.5 1.2-7.2 3.2-1.8-2-4.4-3.2-7.2-3.2-5.4 0-9.7 4.6-9.7 9.9v15.4c2.8 0 5-2.2 5-5V9.9c0-2.6 2-4.7 4.5-4.9 2.7-.1 4.9 2.1 4.9 4.7v10.6c0 2.8 2.2 5 5 5V9.9c0-2.6 2-4.7 4.5-4.9 2.7-.1 4.9 2.1 4.9 4.7v10.6c0 2.8 2.2 5 5 5V9.9c0-5.3-4.4-9.9-9.7-9.9zM49 12.8c0 7.1-5.8 12.8-12.8 12.8S23.3 19.9 23.3 12.8 29.1 0 36.2 0 49 5.8 49 12.8zm-5 0c0-4.3-3.5-7.8-7.9-7.8s-7.9 3.5-7.9 7.8 3.5 7.8 7.9 7.8 7.9-3.5 7.9-7.8zm32.7 0c0 7.1-5.8 12.8-12.8 12.8S50.9 19.9 50.9 12.8 56.7 0 63.8 0 76.7 5.8 76.7 12.8zm-5 0c0-4.3-3.5-7.8-7.9-7.8s-7.9 3.5-7.9 7.8 3.5 7.8 7.9 7.8 7.9-3.5 7.9-7.8z"
      />
    </svg>
  );
}

const NAV_PATH: Record<string, string> = {
  "booking-pages": "M3 3h10v2H3V3zm0 4h10v8H3V7zm2 2v4h6V9H5z",
  "scheduled-events":
    "M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1zm3.1 4.3L7.2 9.2 4.9 6.9l-.9.9 3.2 3.2 4.8-4.8-.9-.9z",
  availability: "M5 1v2h6V1h2v2h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h1V1h2zm9 6H2v7h12V7z",
  "routing-forms":
    "M3 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm5-1h7v2H8V7zm0 6h7v2H8v-2zM8 3h7v2H8V3z",
  "generated-links":
    "M6.3 9.7a1 1 0 0 1 0-1.4l3-3a1 1 0 1 1 1.4 1.4l-3 3a1 1 0 0 1-1.4 0zM4.5 6.2 3 7.7a3 3 0 0 0 4.3 4.3l1.5-1.5.9.9-1.5 1.5A4.2 4.2 0 0 1 2.1 7.7l1.5-1.5.9.9zm7-3.4 1.5-1.5A4.2 4.2 0 0 1 13.9 8.3l-1.5 1.5-.9-.9 1.5-1.5A3 3 0 0 0 8.7 3.1L7.2 4.6l-.9-.9 1.5-1.5A4.2 4.2 0 0 1 13.9 1.3z",
  "notification-settings": "M2 10.5 8 2l6 8.5-6 1.5-6-1.5zm5.2 1.2 1.1 3.3-1.9.8-1.1-2.7 1.9-1.4z",
  analytics: "M14 7V4h-2v3H9V2H7v5H4v3H2v2h2v3h2v-3h3v4h2v-4h3V9h2V7h-2z",
  integrations: "M7 2h2v3h3V3h2v3h-2v2h3v2h-3v2h2v3h-2v-2H9v3H7v-3H4v2H2v-3h2V9H1V7h3V5H3V2h2v2h2V2z",
};

function CalendarArt() {
  return (
    <svg width="180" height="120" viewBox="0 0 180 120" aria-hidden="true">
      <rect x="18" y="16" width="144" height="92" rx="10" fill="#fff" stroke="#d6e4f5" />
      <rect x="18" y="16" width="144" height="22" rx="10" fill="#0d6bde" />
      <rect x="18" y="28" width="144" height="10" fill="#0d6bde" />
      {[0, 1, 2, 3, 4].flatMap((col) =>
        [0, 1, 2].map((row) => (
          <rect
            key={`${col}-${row}`}
            x={32 + col * 24}
            y={46 + row * 18}
            width="14"
            height="12"
            rx="2"
            fill={row === 1 && col === 2 ? "#0d6bde" : row === 0 && col === 3 ? "#7eb6f6" : "#eef3f8"}
          />
        )),
      )}
    </svg>
  );
}

const TAB_COPY: Record<string, { title: string; body: string }> = {
  "routing-forms": {
    title: "Routing forms",
    body: "Route invitees to the right booking page based on their answers. Forms are not synced from Zoom.",
  },
  "generated-links": {
    title: "Generated links",
    body: "One-off and poll links you create would list here.",
  },
  "notification-settings": {
    title: "Notification settings",
    body: "Email and calendar invite options from Zoom Scheduler. This clone does not send mail.",
  },
  analytics: {
    title: "Analytics",
    body: "Booking counts and conversion stay on Zoom’s backend.",
  },
  integrations: {
    title: "Integrations",
    body: "Google Calendar, Microsoft 365, Zoom Calendar, and payments stay on Zoom. Use Connect on Booking pages for the local mock.",
  },
  "team-scheduling": {
    title: "Team scheduling",
    body: "Shared host pools require a Scheduler paid plan on Zoom.",
  },
  settings: {
    title: "Settings",
    body: "Profile, branding, and public page link. This clone uses your local display name.",
  },
};

export default function BookingPages() {
  const searchParams = useSearchParams();
  const storedName = useUserStore((s) => s.displayName);
  const displayName = storedName.trim() || "Arnav Singh";
  const firstName = displayName.split(/\s+/)[0] || "You";

  const initialTab = searchParams.get("tab");
  const [tab, setTab] = useState<TabId>(() => (isTabId(initialTab) ? initialTab : "booking-pages"));
  const [pages, setPages] = useState<BookingPage[]>([]);
  const [slug, setSlug] = useState(() => slugFromName(displayName));
  const [events, setEvents] = useState<BookingEvent[]>([]);
  const [hostMeetings, setHostMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [banner, setBanner] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [kind, setKind] = useState<BookingKind>("one-to-one");
  const [newName, setNewName] = useState("");
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const skipOverlayClose = useRef(false);
  const checklistReady = useRef(false);

  useEffect(() => {
    const next = searchParams.get("tab");
    if (isTabId(next)) setTab(next);
  }, [searchParams]);

  function openCreate() {
    skipOverlayClose.current = true;
    setCreateOpen(true);
    window.setTimeout(() => {
      skipOverlayClose.current = false;
    }, 0);
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const bundle = await fetchBookingPages(displayName);
        if (cancelled) return;
        setPages(bundle.items);
        setSlug(bundle.slug || slugFromName(displayName));
        setDone(bundle.checklist || {});
        setBanner(!(bundle.checklist?.connectCalendar));
        checklistReady.current = true;
      } catch {
        if (cancelled) return;
        setPages([]);
        setSlug(slugFromName(displayName));
        setLoadError("Could not load booking pages. Check that the API is running.");
        checklistReady.current = false;
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [displayName]);

  useEffect(() => {
    if (!checklistReady.current) return;
    const timer = window.setTimeout(() => {
      void saveBookingChecklist(done).catch(() => undefined);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [done]);

  useEffect(() => {
    if (tab !== "scheduled-events") return;
    let cancelled = false;
    setEventsError(null);
    void (async () => {
      try {
        const [items, upcoming] = await Promise.all([fetchBookingEvents(), fetchUpcomingMeetings()]);
        if (cancelled) return;
        setEvents(items);
        setHostMeetings(upcoming.filter((m) => m.status === "scheduled"));
      } catch {
        if (!cancelled) {
          setEvents([]);
          setHostMeetings([]);
          setEventsError("Could not load scheduled events.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const bookedCodes = useMemo(
    () => new Set(events.map((e) => e.meetingCode).filter(Boolean) as string[]),
    [events],
  );

  const hostOnlyMeetings = useMemo(
    () => hostMeetings.filter((m) => !bookedCodes.has(m.code)),
    [hostMeetings, bookedCodes],
  );

  const doneCount = CHECKLIST.filter((item) => done[item.id]).length;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter((page) => page.name.toLowerCase().includes(q));
  }, [pages, query]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2200);
  }

  function copyText(text: string, okMessage = "Link copied") {
    if (!text) {
      flash("Nothing to copy");
      return;
    }
    void navigator.clipboard?.writeText(text).then(
      () => flash(okMessage),
      () => flash("Could not copy — select the link manually"),
    );
  }

  function copyPublic() {
    copyText(`${window.location.origin}/me/booking-pages/${slug}`);
  }

  function copyMeetingLink(event: BookingEvent) {
    copyText(absoluteInviteUrl(event.inviteLink), "Meeting link copied");
  }

  async function createPage() {
    if (creating) return;
    const name = newName.trim() || `30 mins with ${firstName}`;
    setCreating(true);
    try {
      const next = await createBookingPage({ name, durationMins: 30, kind, color: "#0099ff" });
      setPages((prev) => [...prev, next]);
      setCreateOpen(false);
      setNewName("");
      setKind("one-to-one");
      setTab("booking-pages");
      setDone((d) => ({ ...d, bookTestMeeting: true }));
      flash("Booking page created");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create booking page";
      flash(message);
    } finally {
      setCreating(false);
    }
  }

  async function toggleEnabled(page: BookingPage) {
    try {
      const next = await updateBookingPage(page.id, { enabled: !page.enabled });
      setPages((prev) => prev.map((p) => (p.id === page.id ? next : p)));
      flash(next.enabled ? "Booking page enabled" : "Booking page disabled");
    } catch {
      flash("Could not update booking page");
    }
  }

  async function removePage(page: BookingPage) {
    if (!window.confirm(`Delete “${page.name}”? Future bookings for this page will be cancelled.`)) return;
    try {
      await deleteBookingPage(page.id);
      setPages((prev) => prev.filter((p) => p.id !== page.id));
      flash("Booking page deleted");
    } catch {
      flash("Could not delete booking page");
    }
  }

  async function cancelEvent(event: BookingEvent) {
    if (event.status === "cancelled") return;
    try {
      const next = await cancelBookingEvent(event.id);
      setEvents((prev) => prev.map((e) => (e.id === event.id ? next : e)));
      flash("Booking cancelled");
    } catch {
      flash("Could not cancel booking");
    }
  }

  return (
    <div className="zs">
      <header className="zs-header">
        <Link href="/" className="zs-brand" aria-label="Zoom">
          <span className="zs-brand-mark">
            <ZoomWordmark />
          </span>
          <span className="zs-brand-rule" />
          <p className="zs-brand-name">Scheduler</p>
        </Link>
        <div className="zs-avatar" aria-label={`${displayName} profile avatar`}>
          {initials(displayName)}
        </div>
      </header>

      <div className="zs-shell">
        <nav className="zs-nav" aria-label="Scheduler">
          <div className="zs-nav-top">
            <div className="zs-nav-title">
              Scheduler
              <span className="zs-badge">Basic</span>
            </div>
            <button
              type="button"
              className="zs-fab"
              aria-label="Create"
              aria-description="Add times others can book with you"
              data-testid="Create Booking Schedule"
              title="Add times others can book with you"
              onClick={openCreate}
            >
              <Ico d="M8 3.25a.75.75 0 0 1 .75.75v3.25H12a.75.75 0 0 1 0 1.5H8.75V12a.75.75 0 0 1-1.5 0V8.75H4a.75.75 0 0 1 0-1.5h3.25V4A.75.75 0 0 1 8 3.25Z" />
            </button>
          </div>

          <ul className="zs-nav-list">
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`zs-nav-item${tab === item.id ? " is-active" : ""}`}
                  onClick={() => setTab(item.id)}
                >
                  <Ico d={NAV_PATH[item.id]} />
                  <span className="zs-nav-item-label">{item.label}</span>
                  {"badge" in item && item.badge ? (
                    <span className="zs-badge zs-badge-new">{item.badge}</span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>

          <hr className="zs-hr" />
          <button
            type="button"
            className={`zs-nav-item${tab === "team-scheduling" ? " is-active" : ""}`}
            onClick={() => setTab("team-scheduling")}
          >
            <Ico d="M8 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM3 14V13c0-2.2 2.2-4 5-4s5 1.8 5 4v1H3z" />
            <span className="zs-nav-item-label">Team scheduling</span>
          </button>

          <div className="zs-nav-foot">
            <div className="zs-upgrade">
              <p>Upgrade to access unlimited booking pages and more.</p>
              <button
                type="button"
                className="zs-upgrade-btn"
                onClick={() => flash("Upgrade stays on Zoom in this clone")}
              >
                Upgrade
              </button>
            </div>

            {checklistOpen ? (
              <div className="zs-onboard">
                <div className="zs-onboard-head">
                  <h3>Get booked faster</h3>
                  <button
                    type="button"
                    className="zs-icon-btn"
                    aria-label="Collapse checklist"
                    onClick={() => setChecklistOpen(false)}
                  >
                    <Ico d="M4.2 3.4 8 7.2l3.8-3.8 1.1 1.1L9.1 8.3l3.8 3.8-1.1 1.1L8 9.4l-3.8 3.8-1.1-1.1 3.8-3.8-3.8-3.8 1.1-1.1z" />
                  </button>
                </div>
                <p className="zs-onboard-lead">Complete these and you&apos;re ready to share your link.</p>
                <div className="zs-progress">
                  <div className="zs-progress-bar">
                    <span style={{ width: `${(doneCount / CHECKLIST.length) * 100}%` }} />
                  </div>
                  <div className="zs-progress-n">{`${doneCount}/${CHECKLIST.length}`}</div>
                </div>
                {CHECKLIST.map((item) => (
                  <div
                    key={item.id}
                    className={`zs-check${done[item.id] ? " is-done" : ""}`}
                    role="button"
                    tabIndex={0}
                    data-testid={`checklist-step-${item.id}`}
                    onClick={() => setDone((d) => ({ ...d, [item.id]: !d[item.id] }))}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setDone((d) => ({ ...d, [item.id]: !d[item.id] }));
                      }
                    }}
                  >
                    <span className="zs-check-box" />
                    {item.label}
                  </div>
                ))}
              </div>
            ) : (
              <button
                type="button"
                className="zs-onboard-pill"
                data-testid="onboarding-checklist-pill"
                aria-label="Get booked faster"
                onClick={() => setChecklistOpen(true)}
              >
                <span className="zs-onboard-pill-icon">
                  <Ico
                    size={14}
                    d="M13.5 2.5H8a.6.6 0 0 0 0 1.2h5.5a.6.6 0 0 0 0-1.2zM13.5 7.4H8a.6.6 0 1 0 0 1.2h5.5a.6.6 0 0 0 0-1.2zM13.5 12.4H8a.6.6 0 1 0 0 1.2h5.5a.6.6 0 0 0 0-1.2zM5.9 2.6a.6.6 0 0 0-.85 0L3.64 4.01l-.6-.58a.6.6 0 1 0-.85.85l.86.79a.85.85 0 0 0 1.2 0L5.9 3.45a.6.6 0 0 0 0-.85zM5.9 10.4a.6.6 0 0 0-.85 0L3.64 11.81l-.6-.58a.6.6 0 1 0-.85.85l.86.79a.85.85 0 0 0 1.2 0L5.9 11.25a.6.6 0 0 0 0-.85z"
                  />
                </span>
                <span className="zs-onboard-pill-title">Get booked faster</span>
                <span className="zs-onboard-pill-n">{`${doneCount}/${CHECKLIST.length}`}</span>
              </button>
            )}

            <div className="zs-settings-row">
              <button
                type="button"
                className={`zs-nav-item${tab === "settings" ? " is-active" : ""}`}
                onClick={() => setTab("settings")}
                data-testid="settings"
              >
                <Ico d="M6.5 1h3l.5 2.2a5 5 0 0 1 1.6.9L13.8 3 16 6.5l-1.8 1.2v.6L16 9.5 13.8 13l-2.2-1.1a5 5 0 0 1-1.6.9L9.5 15h-3l-.5-2.2a5 5 0 0 1-1.6-.9L2.2 13 0 9.5l1.8-1.2v-.6L0 6.5 2.2 3l2.2 1.1a5 5 0 0 1 1.6-.9L6.5 1zM8 10.2A2.2 2.2 0 1 0 8 5.8a2.2 2.2 0 0 0 0 4.4z" />
                <span className="zs-nav-item-label">Settings</span>
              </button>
              <button type="button" className="zs-icon-btn" aria-label="Learn More" data-testid="helpMenu">
                <Ico d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1zm0 10.2a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6zM8 4.2c-1.3 0-2.3.9-2.3 2.1h1.4c0-.5.4-.8.9-.8s.9.3.9.8c0 .6-.5.8-1.1 1.2-.5.3-.9.7-.9 1.5v.4h1.4v-.3c0-.3.2-.5.7-.8.9-.5 1.5-1.1 1.5-2s-1-2.1-2.5-2.1z" />
              </button>
            </div>
          </div>
        </nav>

        <main className="zs-main">
          {tab === "booking-pages" ? (
            <>
              <div className="zs-page-head">
                <h1 className="zs-h1">Booking pages</h1>
              </div>
              <div className="zs-toolbar">
                <button type="button" className="zs-scope" aria-label="Select booking pages">
                  <Ico d="M8 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm0 7c2.2 0 4 1.3 4 3v3H4v-3c0-1.7 1.8-3 4-3z" />
                  {displayName}
                  <Ico d="M3 5.2 8 10l5-4.8L11.6 4 8 7.4 4.4 4 3 5.2z" size={10} />
                </button>
                {searchOpen ? (
                  <input
                    autoFocus
                    className="zs-search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onBlur={() => {
                      if (!query) setSearchOpen(false);
                    }}
                    placeholder="Search booking pages..."
                    aria-label="Search booking pages..."
                  />
                ) : (
                  <button
                    type="button"
                    className="zs-icon-btn"
                    aria-label="Search booking pages..."
                    onClick={() => setSearchOpen(true)}
                  >
                    <Ico d="M11 10.3A5.5 5.5 0 1 0 10.3 11l3.6 3.6 1.1-1.1-3.6-3.6zM6.5 10A3.5 3.5 0 1 1 10 6.5 3.5 3.5 0 0 1 6.5 10z" />
                  </button>
                )}
                <button type="button" className="zs-icon-btn" aria-label="Filter">
                  <Ico d="M1 3h14v1.5H1V3zm2 4.5h10V9H3V7.5zM5 12h6v1.5H5V12z" />
                </button>
                <button type="button" className="zs-icon-btn" aria-label="More Options">
                  <Ico d="M3 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm6.5 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z" />
                </button>
              </div>

              {banner ? (
                <div className="zs-banner" data-testid="connect-calendar-banner">
                  <div className="zs-banner-copy">
                    <h2>Connect calendar</h2>
                    <p>
                      New bookings get added automatically, and we&apos;ll check for conflicts so you&apos;re never
                      double-booked.
                    </p>
                    <button
                      type="button"
                      className="zs-btn-primary"
                      onClick={() => {
                        setBanner(false);
                        setDone((d) => ({ ...d, connectCalendar: true }));
                        flash("Calendar marked connected");
                      }}
                    >
                      Connect
                    </button>
                  </div>
                  <div className="zs-banner-art">
                    <CalendarArt />
                    <button
                      type="button"
                      className="zs-banner-close"
                      aria-label="Close"
                      onClick={() => setBanner(false)}
                    >
                      <Ico d="M4.2 3.4 8 7.2l3.8-3.8 1.1 1.1L9.1 8.3l3.8 3.8-1.1 1.1L8 9.4l-3.8 3.8-1.1-1.1 3.8-3.8-3.8-3.8 1.1-1.1z" />
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="zs-host">
                <div className="zs-avatar" style={{ width: 24, height: 24, fontSize: 10, borderRadius: 8 }}>
                  {initials(displayName)}
                </div>
                <p className="zs-host-name">
                  {displayName}
                  <span className="zs-host-you">(You)</span>
                </p>
                <button type="button" className="zs-public" onClick={copyPublic}>
                  Public page
                </button>
                <button type="button" className="zs-copy" aria-label="Copy to clipboard" onClick={copyPublic}>
                  <Ico d="M5 3h8v8H5V3zm-2 2h1v8h8v1H3V5z" />
                </button>
              </div>

              {loadError ? <p className="zs-placeholder zs-error">{loadError}</p> : null}

              {loading ? <p className="zs-placeholder">Loading booking pages…</p> : null}

              {!loading && !loadError && filtered.length === 0 ? (
                <p className="zs-placeholder">
                  {query.trim()
                    ? "No booking pages match your search."
                    : "No booking pages yet. Create one to share a bookable link."}
                </p>
              ) : null}

              {!loading
                ? filtered.map((page) => (
                <article key={page.id} className="zs-card" aria-label={page.name} style={{ marginBottom: 12 }}>
                  <div className="zs-card-accent" style={{ background: page.color }} />
                  <div className="zs-card-body">
                    <p className="zs-card-title">
                      {page.name}
                      {!page.enabled ? <span className="zs-host-you"> · Disabled</span> : null}
                    </p>
                    <p className="zs-card-meta">
                      {page.durationMins} mins, {KIND_LABEL[page.kind]}
                    </p>
                    <div className="zs-card-actions">
                      <button type="button" className="zs-chip" onClick={copyPublic}>
                        Share
                      </button>
                      <button type="button" className="zs-chip" onClick={() => void toggleEnabled(page)}>
                        {page.enabled ? "Disable" : "Enable"}
                      </button>
                      <button type="button" className="zs-chip" onClick={() => void removePage(page)}>
                        Delete
                      </button>
                      <button type="button" className="zs-chip" onClick={() => flash("Meeting summary stays local")}>
                        Enable meeting summary
                      </button>
                    </div>
                  </div>
                  <button type="button" className="zs-icon-btn zs-card-more" aria-label="More Actions">
                    <Ico d="M3 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm6.5 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z" />
                  </button>
                </article>
              ))
                : null}

              <div className="zs-empty" aria-label="emptyItem">
                <button type="button" className="zs-fab" aria-label="Create" onClick={openCreate}>
                  <Ico d="M8 3.25a.75.75 0 0 1 .75.75v3.25H12a.75.75 0 0 1 0 1.5H8.75V12a.75.75 0 0 1-1.5 0V8.75H4a.75.75 0 0 1 0-1.5h3.25V4A.75.75 0 0 1 8 3.25Z" />
                </button>
              </div>
            </>
          ) : tab === "scheduled-events" ? (
            <>
              <div className="zs-page-head">
                <h1 className="zs-h1">Scheduled events</h1>
              </div>
              <p className="zs-placeholder" style={{ marginBottom: 16 }}>
                Schedule a meeting with a date and time, or collect bookings from your public page.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 560 }}>
                <ScheduleMeetingPanel
                  onScheduled={(meeting) => {
                    setHostMeetings((prev) => [
                      {
                        id: meeting.id,
                        code: meeting.code,
                        title: meeting.title,
                        status: "scheduled",
                        hostUserId: 0,
                        scheduledStartAt: meeting.startsAt,
                        durationMinutes: meeting.durationMinutes,
                        inviteLink: meeting.inviteLink,
                        createdAt: new Date().toISOString(),
                        startedAt: null,
                        endedAt: null,
                      },
                      ...prev,
                    ]);
                    setDone((d) => ({ ...d, bookTestMeeting: true }));
                    flash("Meeting scheduled");
                  }}
                />

                {eventsError ? <p className="zs-placeholder zs-error">{eventsError}</p> : null}

                {!eventsError && events.length === 0 && hostOnlyMeetings.length === 0 ? (
                  <p className="zs-placeholder">
                    No events yet. Schedule above, or share your public booking page.
                  </p>
                ) : null}

                {hostOnlyMeetings.map((meeting) => {
                  const when = new Date(meeting.scheduledStartAt || meeting.createdAt);
                  return (
                    <article key={`m-${meeting.code}`} className="zs-card" aria-label={meeting.title}>
                      <div className="zs-card-accent" style={{ background: "#0d6bde" }} />
                      <div className="zs-card-body">
                        <p className="zs-card-title">{meeting.title}</p>
                        <p className="zs-card-meta">
                          Host scheduled ·{" "}
                          {when.toLocaleDateString(undefined, {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}{" "}
                          ·{" "}
                          {when.toLocaleTimeString(undefined, {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                          {meeting.durationMinutes ? ` · ${meeting.durationMinutes} mins` : ""} ·{" "}
                          {meeting.status}
                        </p>
                        <p className="zs-card-meta">Meeting {meeting.code}</p>
                        <div className="zs-card-actions">
                          {meeting.inviteLink ? (
                            <button
                              type="button"
                              className="zs-chip"
                              onClick={() =>
                                copyText(absoluteInviteUrl(meeting.inviteLink), "Meeting link copied")
                              }
                            >
                              Copy meeting link
                            </button>
                          ) : null}
                          {meeting.inviteLink ? (
                            <Link className="zs-chip" href={meeting.inviteLink}>
                              Open meeting
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  );
                })}

                {events.map((event) => {
                  const when = new Date(event.startsAt);
                  const dateLabel = when.toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });
                  const timeLabel = when.toLocaleTimeString(undefined, {
                    hour: "numeric",
                    minute: "2-digit",
                  });
                  return (
                    <article key={event.id} className="zs-card" aria-label={event.inviteeName}>
                      <div className="zs-card-accent" style={{ background: "#0d6bde" }} />
                      <div className="zs-card-body">
                        <p className="zs-card-title">{event.inviteeName}</p>
                        <p className="zs-card-meta">
                          {event.bookingPageName || "Booking"} · {dateLabel} · {timeLabel}
                          {event.durationMins ? ` · ${event.durationMins} mins` : ""} · {event.status}
                        </p>
                        {event.meetingCode ? (
                          <p className="zs-card-meta">Meeting {event.meetingCode}</p>
                        ) : null}
                        <div className="zs-card-actions">
                          {event.inviteLink ? (
                            <button type="button" className="zs-chip" onClick={() => copyMeetingLink(event)}>
                              Copy meeting link
                            </button>
                          ) : null}
                          {event.inviteLink ? (
                            <Link className="zs-chip" href={event.inviteLink}>
                              Open meeting
                            </Link>
                          ) : null}
                          {event.status === "scheduled" ? (
                            <button type="button" className="zs-chip" onClick={() => void cancelEvent(event)}>
                              Cancel
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : tab === "availability" ? (
            <AvailabilityPanel onFlash={flash} />
          ) : (
            <>
              <h1 className="zs-h1">{TAB_COPY[tab]?.title ?? "Scheduler"}</h1>
              <p className="zs-placeholder">{TAB_COPY[tab]?.body}</p>
            </>
          )}
        </main>
      </div>

      {createOpen ? (
        <div
          className="zs-overlay"
          role="presentation"
          onClick={(event) => {
            if (skipOverlayClose.current) return;
            if (event.target === event.currentTarget) setCreateOpen(false);
          }}
        >
          <div
            className="zs-dialog"
            role="dialog"
            aria-labelledby="create-booking-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="create-booking-title">Create booking page</h2>
            <p className="zs-dialog-lead">Add times others can book with you.</p>
            <div className="zs-type-grid">
              {CREATE_TYPES.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  className={`zs-type${kind === item.kind ? " is-on" : ""}`}
                  onClick={() => {
                    if (item.kind === "one-off") {
                      setCreateOpen(false);
                      setTab("scheduled-events");
                      return;
                    }
                    setKind(item.kind);
                  }}
                >
                  <strong>{item.title}</strong>
                  <span>{item.blurb}</span>
                </button>
              ))}
            </div>
            <label className="zs-field">
              Booking page name
              <input
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder={`30 mins with ${firstName}`}
              />
            </label>
            <div className="zs-dialog-actions">
              <button type="button" className="zs-btn-ghost" onClick={() => setCreateOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="zs-btn-primary"
                disabled={creating}
                onClick={() => void createPage()}
              >
                {creating ? "Creating…" : "Create"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? <div className="zs-toast">{toast}</div> : null}
    </div>
  );
}
