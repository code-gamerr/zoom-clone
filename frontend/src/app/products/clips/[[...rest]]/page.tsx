"use client";

import dynamic from "next/dynamic";

const ClipsProduct = dynamic(() => import("@/routes/ClipsProduct"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#6b7c93]">
      Loading Clips…
    </div>
  ),
});

export default function Page() {
  return <ClipsProduct />;
}
