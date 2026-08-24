"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAvailability,
  saveAvailability,
  type AvailabilityDay,
  type AvailabilitySchedule,
} from "@/lib/api/availability";

const DAYS: { key: keyof AvailabilitySchedule["days"]; label: string }[] = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

const TIME_OPTIONS: string[] = (() => {
  const out: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (const m of [0, 30]) {
      const period = h < 12 ? "AM" : "PM";
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      out.push(`${hour12}:${m === 0 ? "00" : "30"} ${period}`);
    }
  }
  return out;
})();

const TIMEZONES = [
  { value: "Asia/Kolkata", label: "(GMT+05:30) India Time - Mumbai" },
  { value: "America/Los_Angeles", label: "(GMT-08:00) Pacific Time - Los Angeles" },
  { value: "America/New_York", label: "(GMT-05:00) Eastern Time - New York" },
  { value: "Europe/London", label: "(GMT+00:00) UK Time - London" },
  { value: "UTC", label: "(GMT+00:00) UTC" },
];

function defaultDays(): AvailabilitySchedule["days"] {
  const open = (enabled: boolean): AvailabilityDay => ({
    enabled,
    start: "9:00 AM",
    end: "5:00 PM",
  });
  return {
    monday: open(true),
    tuesday: open(true),
    wednesday: open(true),
    thursday: open(true),
    friday: open(true),
    saturday: open(false),
    sunday: open(false),
  };
}

function defaultSchedule(): AvailabilitySchedule {
  return {
    id: "default",
    name: "My Availability",
    isDefault: true,
    timezone: "Asia/Kolkata",
    activeOnCount: 1,
    days: defaultDays(),
  };
}

function Ico({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

type Props = {
  onFlash?: (message: string) => void;
};

export default function AvailabilityPanel({ onFlash }: Props) {
  const [schedule, setSchedule] = useState<AvailabilitySchedule>(defaultSchedule);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await fetchAvailability();
        if (!cancelled && next) setSchedule(next);
      } catch {
        /* keep defaults */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback(
    async (next: AvailabilitySchedule) => {
      setSchedule(next);
      setSaving(true);
      try {
        const saved = await saveAvailability(next);
        setSchedule(saved);
      } catch {
        onFlash?.("Could not save availability");
      } finally {
        setSaving(false);
      }
    },
    [onFlash],
  );

  function updateDay(key: keyof AvailabilitySchedule["days"], patch: Partial<AvailabilityDay>) {
    const next: AvailabilitySchedule = {
      ...schedule,
      days: {
        ...schedule.days,
        [key]: { ...schedule.days[key], ...patch },
      },
    };
    void persist(next);
  }

  function copyHours(from: keyof AvailabilitySchedule["days"]) {
    const source = schedule.days[from];
    const days = { ...schedule.days };
    for (const day of DAYS) {
      if (day.key === from) continue;
      days[day.key] = { ...source };
    }
    void persist({ ...schedule, days });
    onFlash?.("Hours copied to all days");
  }

  if (loading) {
    return <p className="zs-placeholder">Loading availability…</p>;
  }

  return (
    <div className="zs-avail">
      <div className="zs-page-head">
        <h1 className="zs-h1">Availability</h1>
      </div>
      <p className="zs-avail-lead">
        Set your available hours. Select, edit or create a new schedule that you can apply to any event
        types.
      </p>

      <div className="zs-avail-toolbar">
        <button type="button" className="zs-avail-select" aria-label="Availability schedule">
          <span className="zs-avail-star" aria-hidden="true">
            ★
          </span>
          <span className="zs-avail-select-label">
            {schedule.name}
            {schedule.isDefault ? " (Default)" : ""}
          </span>
          <Ico d="M3 5.2 8 10l5-4.8L11.6 4 8 7.4 4.4 4 3 5.2z" size={10} />
        </button>

        <button type="button" className="zs-avail-select zs-avail-select-sm">
          <span>
            Active on <strong>{schedule.activeOnCount} Booking Schedules</strong>
          </span>
          <Ico d="M3 5.2 8 10l5-4.8L11.6 4 8 7.4 4.4 4 3 5.2z" size={10} />
        </button>

        <button
          type="button"
          className="zs-btn-primary zs-avail-create"
          onClick={() => onFlash?.("Create Availability stays local on Basic")}
        >
          + Create Availability
        </button>
      </div>

      <div className="zs-avail-card">
        <div className="zs-avail-hours">
          {DAYS.map((day) => {
            const row = schedule.days[day.key];
            return (
              <div key={day.key} className={`zs-avail-row${!row.enabled ? " is-off" : ""}`}>
                <label className="zs-avail-day">
                  <input
                    type="checkbox"
                    checked={row.enabled}
                    onChange={(e) => updateDay(day.key, { enabled: e.target.checked })}
                  />
                  <span>{day.label}</span>
                </label>

                <div className="zs-avail-times">
                  <select
                    value={row.start}
                    disabled={!row.enabled}
                    onChange={(e) => updateDay(day.key, { start: e.target.value })}
                    aria-label={`${day.label} start`}
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={`s-${t}`} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <span className="zs-avail-dash">–</span>
                  <select
                    value={row.end}
                    disabled={!row.enabled}
                    onChange={(e) => updateDay(day.key, { end: e.target.value })}
                    aria-label={`${day.label} end`}
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={`e-${t}`} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="zs-avail-row-actions">
                  <button
                    type="button"
                    className="zs-icon-btn"
                    aria-label={`Add hours for ${day.label}`}
                    disabled={!row.enabled}
                    onClick={() => onFlash?.("Multiple ranges stay on Zoom paid plans")}
                  >
                    <Ico d="M8 3.25a.75.75 0 0 1 .75.75v3.25H12a.75.75 0 0 1 0 1.5H8.75V12a.75.75 0 0 1-1.5 0V8.75H4a.75.75 0 0 1 0-1.5h3.25V4A.75.75 0 0 1 8 3.25Z" />
                  </button>
                  <button
                    type="button"
                    className="zs-icon-btn"
                    aria-label={`Copy ${day.label} hours to all days`}
                    disabled={!row.enabled}
                    onClick={() => copyHours(day.key)}
                  >
                    <Ico d="M5 3h8v8H5V3zm-2 2h1v8h8v1H3V5z" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="zs-avail-side">
          <label className="zs-field">
            Timezone
            <select
              value={schedule.timezone}
              onChange={(e) => void persist({ ...schedule, timezone: e.target.value })}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </label>

          <div className="zs-avail-specific">
            <p className="zs-avail-specific-label">Add date-specific hours (Optional)</p>
            <button
              type="button"
              className="zs-avail-add"
              onClick={() => onFlash?.("Date-specific hours stay local mock")}
            >
              + Add
            </button>
          </div>
        </aside>
      </div>

      <div className="zs-avail-footer">
        <div className="zs-avail-footer-left">
          <button
            type="button"
            className="zs-avail-foot-btn"
            onClick={() => {
              const name = window.prompt("Schedule name", schedule.name);
              if (name?.trim()) void persist({ ...schedule, name: name.trim().slice(0, 80) });
            }}
          >
            <Ico d="M11.5 1.5 14.5 4.5 5.5 13.5H2.5v-3z" />
            Edit Name
          </button>
          <button
            type="button"
            className="zs-avail-foot-btn"
            onClick={() => onFlash?.("Duplicate stays on Zoom in this clone")}
          >
            <Ico d="M5 3h8v8H5V3zm-2 2h1v8h8v1H3V5z" />
            Duplicate
          </button>
          <button
            type="button"
            className="zs-avail-foot-btn"
            onClick={() => {
              void persist({ ...schedule, isDefault: true });
              onFlash?.("Set as default");
            }}
          >
            <Ico d="M8 1.5 9.8 5.8 14.5 6.4 11 9.6 12 14.5 8 12.2 4 14.5 5 9.6 1.5 6.4 6.2 5.8z" />
            Set as default
          </button>
        </div>
        <button
          type="button"
          className="zs-avail-foot-btn zs-avail-delete"
          onClick={() => onFlash?.("Cannot delete the only availability schedule")}
        >
          <Ico d="M5 3h6l1 1h2v1.5H2V4h2l1-1zm1 3.5h1.5V13H6V6.5zm3.5 0H11V13H9.5V6.5z" />
          Delete
        </button>
      </div>

      {saving ? <p className="zs-avail-saving">Saving…</p> : null}
    </div>
  );
}
