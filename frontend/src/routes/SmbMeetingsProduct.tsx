"use client";

import { useLayoutEffect, useMemo } from "react";
import smbMeetingsMarkup from "@/markup/smb-meetings.html";
import { useZoomMarketingInit } from "@/hooks/useZoomMarketingInit";
import { useZoomMarketingLinks } from "@/hooks/useZoomMarketingLinks";

type PageMeta = {
  title: string;
  bodyClass: string;
  styles: string[];
  html: string;
};

function parseMarkup(raw: string): PageMeta {
  const title =
    raw.match(/<!-- zoom-smb-meetings-title:([^>]*) -->/)?.[1]?.trim() ||
    "Zoom Meetings for Small Business | Zoom";
  const bodyClass =
    raw.match(/<!-- zoom-smb-meetings-body-class:([^>]*) -->/)?.[1]?.trim() || "fonts-loaded";
  let styles: string[] = [];
  const stylesMatch = raw.match(/<!-- zoom-smb-meetings-styles:(\[[\s\S]*?\]) -->/);
  if (stylesMatch) {
    try {
      styles = JSON.parse(stylesMatch[1]) as string[];
    } catch {
      styles = [];
    }
  }
  if (styles.length === 0) {
    styles = [
      "/assets/smb-meetings/css/main.v1-ca41ee0500.css",
      "/assets/smb-meetings/css/swiper-bundle.min-ae40d1c786.css",
    ];
  }
  const html = raw
    .replace(/<!-- zoom-smb-meetings-title:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-smb-meetings-body-class:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-smb-meetings-styles:\[[\s\S]*?\] -->\n?/g, "");

  return { title, bodyClass, styles, html };
}

function usePageChrome(meta: PageMeta) {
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
      link.dataset.zoomSmbMeetings = "true";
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

export default function SmbMeetingsProduct() {
  const meta = useMemo(() => parseMarkup(smbMeetingsMarkup), []);
  usePageChrome(meta);
  useZoomMarketingLinks();

  useZoomMarketingInit();

  return (
    <div
      className="zoom-smb-meetings-page"
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: meta.html }}
    />
  );
}
