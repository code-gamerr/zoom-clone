/** Local fixtures for the Scheduler booking-pages display clone. SOURCE: captured scheduler.zoom.us/me/booking-pages DOM. */

export type BookingKind =
  | "one-to-one"
  | "any-host"
  | "all-hosts"
  | "one-to-many"
  | "one-off"
  | "poll";

export type BookingPage = {
  id: string;
  name: string;
  durationMins: number;
  kind: BookingKind;
  color: string;
  enabled: boolean;
};

export const KIND_LABEL: Record<BookingKind, string> = {
  "one-to-one": "One to one",
  "any-host": "Any host available",
  "all-hosts": "All hosts available",
  "one-to-many": "One to many",
  "one-off": "One-off",
  "poll": "Availability poll",
};

export const CREATE_TYPES: { kind: BookingKind; title: string; blurb: string }[] = [
  { kind: "one-to-one", title: "One to one", blurb: "Meet with one attendee. They can add guests if you allow it." },
  { kind: "any-host", title: "Any host available", blurb: "Rotate among team members. One attendee per booking." },
  { kind: "all-hosts", title: "All hosts available", blurb: "Book a time when every host is free." },
  { kind: "one-to-many", title: "One to many", blurb: "One session with multiple attendees and you as host." },
  { kind: "one-off", title: "One-off", blurb: "A meeting outside your regular booking pages." },
  { kind: "poll", title: "Availability poll", blurb: "Offer times and let invitees vote, then pick a slot." },
];

export const NAV_ITEMS = [
  { id: "booking-pages", label: "Booking pages" },
  { id: "scheduled-events", label: "Scheduled events" },
  { id: "availability", label: "Availability" },
  { id: "routing-forms", label: "Routing forms" },
  { id: "generated-links", label: "Generated links" },
  { id: "notification-settings", label: "Notification settings" },
  { id: "analytics", label: "Analytics" },
  { id: "integrations", label: "Integrations", badge: "New" },
] as const;

export const CHECKLIST = [
  { id: "connectCalendar", label: "Connect calendar" },
  { id: "bookTestMeeting", label: "Create a test booking" },
  { id: "addEmailSignature", label: "Add an email signature" },
  { id: "addBranding", label: "Add a logo" },
  { id: "personalizeLink", label: "Claim a custom URL" },
] as const;

export function defaultPages(displayName: string): BookingPage[] {
  const first = displayName.trim().split(/\s+/)[0] || "You";
  return [
    {
      id: "default-30",
      name: `30 mins with ${first}`,
      durationMins: 30,
      kind: "one-to-one",
      color: "#0099ff",
      enabled: true,
    },
  ];
}

export function slugFromName(name: string) {
  const s = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 24);
  return s || "you";
}

/** @deprecated Prefer API — kept for SSR/default fallback only */
export function loadPages(displayName: string): BookingPage[] {
  return defaultPages(displayName);
}

/** @deprecated Prefer API */
export function savePages(_pages: BookingPage[]) {
  /* no-op: pages persist via /api/booking-pages */
}
