"use client";

import dynamic from "next/dynamic";

const VoipPhoneProduct = dynamic(() => import("@/routes/VoipPhoneProduct"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#6b7c93]">
      Loading Phone…
    </div>
  ),
});

export default function Page() {
  return <VoipPhoneProduct />;
}
