import { useLayoutEffect } from "react";
import { hydrateLazyMedia } from "@/zoom/hydrateLazyMedia.js";

/** Sync lazy-media hydration + Zoom marketing component bootstrap for cloned pages. */
export function useZoomMarketingInit() {
  useLayoutEffect(() => {
    hydrateLazyMedia(document);

    let cancelled = false;
    void import("@/zoom/initHomepage.js").then(({ initHomepage }) => {
      if (cancelled) return;
      void initHomepage().then(() => {
        if (!cancelled) hydrateLazyMedia(document);
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);
}
