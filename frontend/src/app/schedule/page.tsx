import { redirect } from "next/navigation";

/** Schedule lives inside Zoom Scheduler booking pages. */
export default function SchedulePage() {
  redirect("/me/booking-pages?tab=scheduled-events");
}
