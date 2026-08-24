"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { handleCloneLinkClick } from "@/zoom/cloneLinks.js";

/** Intercept harvested Zoom marketing links and route inside the Next.js app. */
export function useZoomMarketingLinks() {
  const router = useRouter();

  useEffect(() => {
    function onClick(event: MouseEvent) {
      handleCloneLinkClick(event, router);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);
}
