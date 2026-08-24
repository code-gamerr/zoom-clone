"use client";

import { useLayoutEffect, useMemo } from "react";
import meetingsMarkup from "@/markup/meetings.html";
import { useZoomMarketingInit } from "@/hooks/useZoomMarketingInit";
import { useZoomMarketingLinks } from "@/hooks/useZoomMarketingLinks";

type MeetingsMeta = {
  title: string;
  bodyClass: string;
  styles: string[];
  html: string;
};

function parseMeetingsMarkup(raw: string): MeetingsMeta {
  const title =
    raw.match(/<!-- zoom-meetings-title:([^>]*) -->/)?.[1]?.trim() ||
    "Zoom Meetings: Conference Call Service | Zoom";
  const bodyClass =
    raw.match(/<!-- zoom-meetings-body-class:([^>]*) -->/)?.[1]?.trim() || "fonts-loaded";
  let styles: string[] = [];
  const stylesMatch = raw.match(/<!-- zoom-meetings-styles:(\[[\s\S]*?\]) -->/);
  if (stylesMatch) {
    try {
      styles = JSON.parse(stylesMatch[1]) as string[];
    } catch {
      styles = [];
    }
  }
  if (styles.length === 0) {
    styles = [
      "/assets/meetings/css/main.v1-ca41ee0500.css",
      "/assets/meetings/css/swiper-bundle.min-ae40d1c786.css",
      "/assets/meetings/css/2735.v1-bbeb725c2b.css",
    ];
  }
  const html = raw
    .replace(/<!-- zoom-meetings-title:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-meetings-body-class:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-meetings-styles:\[[\s\S]*?\] -->\n?/g, "");

  return { title, bodyClass, styles, html };
}

function useMeetingsChrome(meta: MeetingsMeta) {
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
      link.dataset.zoomMeetings = "true";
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

export default function MeetingsProduct() {
  const meta = useMemo(() => parseMeetingsMarkup(meetingsMarkup), []);
  useMeetingsChrome(meta);
  useZoomMarketingLinks();

  useZoomMarketingInit();

  return (
    <div
      className="zoom-meetings-page"
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: meta.html }}
    />
  );
}
