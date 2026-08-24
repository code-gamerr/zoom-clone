"use client";

import { useLayoutEffect } from "react";
import { useZoomMarketingInit } from "@/hooks/useZoomMarketingInit";
import { useZoomMarketingLinks } from "@/hooks/useZoomMarketingLinks";

export default function ZoomHomeClient() {
  useZoomMarketingLinks();
  useZoomMarketingInit();

  useLayoutEffect(() => {
    document.title = "One platform to connect | Zoom";
    document.body.classList.add("fonts-loaded");
    document.body.setAttribute("data-layer-site", "");
  }, []);

  return null;
}
