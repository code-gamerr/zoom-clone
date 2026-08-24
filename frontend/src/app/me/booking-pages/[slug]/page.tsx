"use client";

import { use } from "react";
import PublicBookingPages from "@/routes/PublicBookingPages";

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return <PublicBookingPages slug={slug} />;
}
