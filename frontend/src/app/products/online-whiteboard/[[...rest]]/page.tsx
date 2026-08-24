"use client";

import dynamic from "next/dynamic";

const WhiteboardProduct = dynamic(() => import("@/routes/WhiteboardProduct"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#6b7c93]">
      Loading Whiteboard…
    </div>
  ),
});

/** Feature / use-case subpaths from zoom.com — same harvested page, no API. */
export default function Page() {
  return <WhiteboardProduct />;
}
