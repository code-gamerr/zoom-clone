import { api } from "./client";

export type AvailabilityDay = {
  enabled: boolean;
  start: string;
  end: string;
};

export type AvailabilitySchedule = {
  id: string;
  name: string;
  isDefault: boolean;
  timezone: string;
  activeOnCount: number;
  days: {
    monday: AvailabilityDay;
    tuesday: AvailabilityDay;
    wednesday: AvailabilityDay;
    thursday: AvailabilityDay;
    friday: AvailabilityDay;
    saturday: AvailabilityDay;
    sunday: AvailabilityDay;
  };
};

export async function fetchAvailability(): Promise<AvailabilitySchedule> {
  const res = await api<{ schedule: AvailabilitySchedule }>("/api/booking-pages/availability");
  return res.schedule;
}

export async function saveAvailability(schedule: AvailabilitySchedule): Promise<AvailabilitySchedule> {
  const res = await api<{ schedule: AvailabilitySchedule }>("/api/booking-pages/availability", {
    method: "PUT",
    body: JSON.stringify({ schedule }),
  });
  return res.schedule;
}
