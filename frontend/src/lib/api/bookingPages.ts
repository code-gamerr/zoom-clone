import { api } from "./client";
import type { BookingKind, BookingPage } from "@/lib/bookingPages";

export type BookingChecklist = Record<string, boolean>;

export type BookingEvent = {
  id: string;
  bookingPageId: string;
  bookingPageName?: string | null;
  inviteeName: string;
  inviteeEmail?: string | null;
  startsAt: string;
  durationMins?: number | null;
  status: string;
  meetingId?: number | null;
  meetingCode?: string | null;
  inviteLink?: string | null;
  createdAt: string;
};

export type BookingPagesBundle = {
  items: BookingPage[];
  slug: string;
  displayName: string;
  checklist: BookingChecklist;
};

export type PublicBookingProfile = {
  slug: string;
  displayName: string;
  pages: BookingPage[];
};

export async function fetchBookingPages(preferredName?: string): Promise<BookingPagesBundle> {
  const q = preferredName ? `?preferredName=${encodeURIComponent(preferredName)}` : "";
  return api(`/api/booking-pages${q}`);
}

export async function createBookingPage(input: {
  name: string;
  durationMins?: number;
  kind?: BookingKind;
  color?: string;
  enabled?: boolean;
}): Promise<BookingPage> {
  const res = await api<{ bookingPage: BookingPage }>("/api/booking-pages", {
    method: "POST",
    body: JSON.stringify({
      name: input.name,
      durationMins: input.durationMins ?? 30,
      kind: input.kind ?? "one-to-one",
      color: input.color ?? "#0099ff",
      enabled: input.enabled ?? true,
    }),
  });
  return res.bookingPage;
}

export async function updateBookingPage(
  id: string,
  patch: Partial<{
    name: string;
    durationMins: number;
    kind: BookingKind;
    color: string;
    enabled: boolean;
    sortOrder: number;
  }>,
): Promise<BookingPage> {
  const res = await api<{ bookingPage: BookingPage }>(`/api/booking-pages/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return res.bookingPage;
}

export async function deleteBookingPage(id: string): Promise<void> {
  await api(`/api/booking-pages/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function fetchBookingChecklist(): Promise<BookingChecklist> {
  const res = await api<{ done: BookingChecklist }>("/api/booking-pages/checklist");
  return res.done;
}

export async function saveBookingChecklist(done: BookingChecklist): Promise<BookingChecklist> {
  const res = await api<{ done: BookingChecklist }>("/api/booking-pages/checklist", {
    method: "PUT",
    body: JSON.stringify({ done }),
  });
  return res.done;
}

export async function fetchBookingEvents(): Promise<BookingEvent[]> {
  const res = await api<{ items: BookingEvent[] }>("/api/booking-pages/events");
  return res.items;
}

export async function cancelBookingEvent(id: string): Promise<BookingEvent> {
  const res = await api<{ event: BookingEvent }>(`/api/booking-pages/events/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "cancelled" }),
  });
  return res.event;
}

export async function fetchPublicBookingProfile(slug: string): Promise<PublicBookingProfile> {
  return api(`/api/booking-pages/public/${encodeURIComponent(slug)}`);
}

export async function bookPublicSlot(
  slug: string,
  pageId: string,
  input: { inviteeName: string; inviteeEmail?: string; startsAt: string },
): Promise<BookingEvent> {
  const res = await api<{ event: BookingEvent }>(
    `/api/booking-pages/public/${encodeURIComponent(slug)}/${encodeURIComponent(pageId)}/book`,
    {
      method: "POST",
      body: JSON.stringify({
        inviteeName: input.inviteeName,
        inviteeEmail: input.inviteeEmail || null,
        startsAt: input.startsAt,
      }),
    },
  );
  return res.event;
}

export function absoluteInviteUrl(inviteLink: string | null | undefined): string {
  if (!inviteLink) return "";
  if (inviteLink.startsWith("http://") || inviteLink.startsWith("https://")) return inviteLink;
  if (typeof window === "undefined") return inviteLink;
  return `${window.location.origin}${inviteLink.startsWith("/") ? "" : "/"}${inviteLink}`;
}
