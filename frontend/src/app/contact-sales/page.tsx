"use client";

import dynamic from "next/dynamic";

const ContactSales = dynamic(() => import("@/routes/ContactSales"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#6b7c93]">
      Loading Contact Sales…
    </div>
  ),
});

export default function Page() {
  return <ContactSales />;
}
