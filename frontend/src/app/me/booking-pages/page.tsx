"use client";

import { Suspense } from "react";
import BookingPages from "@/routes/BookingPages";

export default function Page() {
  return (
    <Suspense fallback={<div className="zs" style={{ padding: 24 }}>Loading Scheduler…</div>}>
      <BookingPages />
    </Suspense>
  );
}
