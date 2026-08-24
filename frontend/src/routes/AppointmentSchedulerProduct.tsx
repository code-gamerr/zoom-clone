"use client";

import { useLayoutEffect, useMemo } from "react";
import schedulerMarkup from "@/markup/scheduler.html";
import { useZoomMarketingInit } from "@/hooks/useZoomMarketingInit";
import { useZoomMarketingLinks } from "@/hooks/useZoomMarketingLinks";

type SchedulerMeta = {
  title: string;
  bodyClass: string;
  styles: string[];
  html: string;
};

function parseSchedulerMarkup(raw: string): SchedulerMeta {
  const title =
    raw.match(/<!-- zoom-scheduler-title:([^>]*) -->/)?.[1]?.trim() ||
    "Free Online Appointment Booking Software | Zoom";
  const bodyClass =
    raw.match(/<!-- zoom-scheduler-body-class:([^>]*) -->/)?.[1]?.trim() || "fonts-loaded";
  let styles: string[] = [];
  const stylesMatch = raw.match(/<!-- zoom-scheduler-styles:(\[[\s\S]*?\]) -->/);
  if (stylesMatch) {
    try {
      styles = JSON.parse(stylesMatch[1]) as string[];
    } catch {
      styles = [];
    }
  }
  if (styles.length === 0) {
    styles = [
      "/assets/scheduler/css/main.v1-ca41ee0500.css",
      "/assets/scheduler/css/swiper-bundle.min-ae40d1c786.css",
      "/assets/scheduler/css/2735.v1-bbeb725c2b.css",
    ];
  }
  const html = raw
    .replace(/<!-- zoom-scheduler-title:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-scheduler-body-class:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-scheduler-styles:\[[\s\S]*?\] -->\n?/g, "");

  return { title, bodyClass, styles, html };
}

function useSchedulerChrome(meta: SchedulerMeta) {
  useLayoutEffect(() => {
    const previousTitle = document.title;
    const previousBodyClass = document.body.className;
    const previousBodyAttr = document.body.getAttribute("data-layer-site");
    const previousOverflow = document.body.style.overflow;

    document.title = meta.title;
    document.body.className = `${meta.bodyClass} fonts-loaded`.trim();
    document.body.setAttribute("data-layer-site", "");
    document.body.setAttribute("data-lazy-images", "true");
    document.body.style.overflow = "hidden auto";

    const hrefs = [...meta.styles, "/assets/clone-overrides.css"];
    const links = hrefs.map((href) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      if (href.includes("main")) link.media = "screen,print";
      link.dataset.zoomScheduler = "true";
      document.head.appendChild(link);
      return link;
    });

    return () => {
      links.forEach((link) => link.remove());
      document.title = previousTitle;
      document.body.className = previousBodyClass;
      if (previousBodyAttr == null) document.body.removeAttribute("data-layer-site");
      else document.body.setAttribute("data-layer-site", previousBodyAttr);
      document.body.removeAttribute("data-lazy-images");
      document.body.style.overflow = previousOverflow;
    };
  }, [meta]);
}

export default function AppointmentSchedulerProduct() {
  const meta = useMemo(() => parseSchedulerMarkup(schedulerMarkup), []);
  useSchedulerChrome(meta);
  useZoomMarketingLinks();

  useZoomMarketingInit();

  return (
    <div
      className="zoom-scheduler-page"
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: meta.html }}
    />
  );
}
