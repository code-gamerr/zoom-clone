import { api } from "./client";

export interface Meeting {
  id: number;
  code: string;
  title: string;
  description?: string | null;
  status: "scheduled" | "live" | "ended" | string;
  hostUserId: number;
  hostDisplayName?: string | null;
  scheduledStartAt: string | null;
  durationMinutes?: number | null;
  inviteLink?: string | null;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
  participantCount?: number;
  maxParticipants?: number;
}

export async function createMeeting(input: {
  title: string;
  description?: string;
  scheduledStartAt?: string | null;
  durationMinutes?: number | null;
}): Promise<Meeting> {
  const res = await api<{ meeting: Meeting }>("/api/meetings", {
    method: "POST",
    body: JSON.stringify({
      title: input.title,
      description: input.description ?? null,
      scheduledStartAt: input.scheduledStartAt ?? null,
      durationMinutes: input.durationMinutes ?? null,
    }),
  });
  return res.meeting;
}

export async function getMeeting(code: string): Promise<Meeting> {
  const res = await api<{ meeting: Meeting }>(`/api/meetings/${encodeURIComponent(code)}`);
  return res.meeting;
}

export async function joinMeeting(
  code: string,
  displayNameOverride?: string,
): Promise<{ meeting: Meeting; participant: { userId: number; role: string; displayName: string } }> {
  return api(`/api/meetings/${encodeURIComponent(code)}/join`, {
    method: "POST",
    body: JSON.stringify({ displayNameOverride: displayNameOverride ?? null }),
  });
}

export async function endMeeting(code: string): Promise<void> {
  await api(`/api/meetings/${encodeURIComponent(code)}/end`, { method: "POST" });
}

export async function leaveMeeting(code: string): Promise<void> {
  await api(`/api/meetings/${encodeURIComponent(code)}/leave`, { method: "POST" });
}

export async function fetchUpcomingMeetings(): Promise<Meeting[]> {
  const res = await api<{ items: Meeting[] }>("/api/meetings/upcoming");
  return res.items;
}

export async function fetchDashboard(): Promise<{
  upcoming: Meeting[];
  recent: Meeting[];
  user: { id: number; email: string; displayName: string };
}> {
  return api("/api/dashboard");
}

export async function fetchWebRtcConfig(): Promise<{
  iceServers: RTCIceServer[];
  maxParticipants: number;
  topology: string;
}> {
  return api("/api/webrtc/config");
}

/** Normalize pasted Zoom-style codes (dashes/spaces). */
export function normalizeMeetingCode(code: string): string {
  return code.replace(/[-\s]/g, "").toUpperCase();
}
