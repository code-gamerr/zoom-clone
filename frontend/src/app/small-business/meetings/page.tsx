"use client";

import dynamic from "next/dynamic";

const SmbMeetingsProduct = dynamic(() => import("@/routes/SmbMeetingsProduct"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#6b7c93]">
      Loading Meetings…
    </div>
  ),
});

export default function Page() {
  return <SmbMeetingsProduct />;
}
