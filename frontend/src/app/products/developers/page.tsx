"use client";

import dynamic from "next/dynamic";

const DevelopersProduct = dynamic(() => import("@/routes/DevelopersProduct"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#6b7c93]">
      Loading App Marketplace…
    </div>
  ),
});

export default function Page() {
  return <DevelopersProduct />;
}
