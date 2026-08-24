"use client";

import dynamic from "next/dynamic";

const EmailCalendarProduct = dynamic(() => import("@/routes/EmailCalendarProduct"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#6b7c93]">
      Loading Mail & Calendar…
    </div>
  ),
});

export default function Page() {
  return <EmailCalendarProduct />;
}
