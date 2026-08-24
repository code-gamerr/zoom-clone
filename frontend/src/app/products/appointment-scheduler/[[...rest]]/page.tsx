"use client";

import dynamic from "next/dynamic";

const AppointmentSchedulerProduct = dynamic(() => import("@/routes/AppointmentSchedulerProduct"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#6b7c93]">
      Loading Scheduler…
    </div>
  ),
});

export default function Page() {
  return <AppointmentSchedulerProduct />;
}
