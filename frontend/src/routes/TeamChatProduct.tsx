"use client";

import { useLayoutEffect, useMemo } from "react";
import teamChatMarkup from "@/markup/team-chat.html";
import { useZoomMarketingInit } from "@/hooks/useZoomMarketingInit";
import { useZoomMarketingLinks } from "@/hooks/useZoomMarketingLinks";

type PageMeta = {
  title: string;
  bodyClass: string;
  styles: string[];
  html: string;
};

const PRODUCT_HREF_FIXES: [RegExp, string][] = [
  [/href="\/products\/chat"/g, 'href="/products/team-chat"'],
  [/href="\/products\/phone"/g, 'href="/products/voip-phone"'],
  [/href="\/products\/mail-calendar"/g, 'href="/products/email-calendar"'],
  [/href="\/products\/ai-assistant"/g, 'href="/products/zoommate"'],
  [/href="\/en\/products\/([^"/?#]+)\/?"/g, 'href="/products/$1"'],
];

function parseMarkup(raw: string): PageMeta {
  const title =
    raw.match(/<!-- zoom-team-chat-title:([^>]*) -->/)?.[1]?.trim() ||
    "Zoom Chat: Team Messaging | Zoom";
  const bodyClass =
    raw.match(/<!-- zoom-team-chat-body-class:([^>]*) -->/)?.[1]?.trim() || "fonts-loaded";
  let styles: string[] = [];
  const stylesMatch = raw.match(/<!-- zoom-team-chat-styles:(\[[\s\S]*?\]) -->/);
  if (stylesMatch) {
    try {
      styles = JSON.parse(stylesMatch[1]) as string[];
    } catch {
      styles = [];
    }
  }
  if (styles.length === 0) {
    styles = [
      "/assets/team-chat/css/main.v1-ca41ee0500.css",
      "/assets/team-chat/css/2735.v1-bbeb725c2b.css",
    ];
  }

  let html = raw
    .replace(/<!-- zoom-team-chat-title:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-team-chat-body-class:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-team-chat-styles:\[[\s\S]*?\] -->\n?/g, "");

  for (const [re, to] of PRODUCT_HREF_FIXES) {
    html = html.replace(re, to);
  }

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
      link.dataset.zoomTeamChat = "true";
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

export default function TeamChatProduct() {
  const meta = useMemo(() => parseMarkup(teamChatMarkup), []);
  usePageChrome(meta);
  useZoomMarketingLinks();

  useZoomMarketingInit();

  return (
    <div
      className="zoom-team-chat-page"
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: meta.html }}
    />
  );
}
