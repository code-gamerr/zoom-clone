"use client";

import dynamic from "next/dynamic";

const TeamChatProduct = dynamic(() => import("@/routes/TeamChatProduct"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#6b7c93]">
      Loading Team Chat…
    </div>
  ),
});

export default function Page() {
  return <TeamChatProduct />;
}
