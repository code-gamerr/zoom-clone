"use client";

import { useLayoutEffect, useMemo } from "react";
import developersMarkup from "@/markup/developers.html";
import { rewriteCloneLinks } from "@/zoom/cloneLinks.js";
import { useZoomMarketingLinks } from "@/hooks/useZoomMarketingLinks";

type PageMeta = {
  title: string;
  bodyClass: string;
  styles: string[];
  html: string;
};

const HREF_FIXES: [RegExp, string][] = [
  [/href="https:\/\/marketplace\.zoom\.us\/?"/g, 'href="/products/developers"'],
  [/href="https:\/\/marketplace\.zoom\.us\/[^"]*"/g, 'href="/products/developers"'],
  [/href="https:\/\/developers\.zoom\.us[^"]*"/g, 'href="/products/developers"'],
  [/href="https:\/\/www\.zoom\.com\/?"/g, 'href="/"'],
  [/href="https:\/\/www\.zoom\.com\/en\/?"/g, 'href="/"'],
  [/href="https:\/\/zoom\.us\/[^"]*signin[^"]*"/gi, 'href="/portal"'],
  [/href="https:\/\/zoom\.us\/[^"]*signup[^"]*"/gi, 'href="/host"'],
  [/href="\/apps\/([^"/?#]+)"/g, 'href="/products/developers"'],
];

function parseMarkup(raw: string): PageMeta {
  const title =
    raw.match(/<!-- zoom-developers-title:([^>]*) -->/)?.[1]?.trim() || "App Marketplace";
  const bodyClass =
    raw.match(/<!-- zoom-developers-body-class:([^>]*) -->/)?.[1]?.trim() || "marketplace-clone";
  let styles: string[] = [];
  const stylesMatch = raw.match(/<!-- zoom-developers-styles:(\[[\s\S]*?\]) -->/);
  if (stylesMatch) {
    try {
      styles = JSON.parse(stylesMatch[1]) as string[];
    } catch {
      styles = [];
    }
  }
  if (styles.length === 0) {
    styles = ["/assets/developers/css/index.css"];
  }

  let html = raw
    .replace(/<!-- zoom-developers-title:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-developers-body-class:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-developers-styles:\[[\s\S]*?\] -->\n?/g, "");

  for (const [re, to] of HREF_FIXES) {
    html = html.replace(re, to);
  }

  return { title, bodyClass, styles, html };
}

function usePageChrome(meta: PageMeta) {
  useLayoutEffect(() => {
    const previousTitle = document.title;
    const previousBodyClass = document.body.className;
    const previousOverflow = document.body.style.overflow;
    const previousMargin = document.body.style.margin;
    const previousBg = document.body.style.background;

    document.title = meta.title;
    document.body.className = meta.bodyClass;
    document.body.style.overflow = "auto";
    document.body.style.margin = "0";
    document.body.style.background = "#fff";

    const hrefs = [...meta.styles, "/assets/clone-overrides.css"];
    const links = hrefs.map((href) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.zoomDevelopers = "true";
      document.head.appendChild(link);
      return link;
    });

    return () => {
      links.forEach((link) => link.remove());
      document.title = previousTitle;
      document.body.className = previousBodyClass;
      document.body.style.overflow = previousOverflow;
      document.body.style.margin = previousMargin;
      document.body.style.background = previousBg;
    };
  }, [meta]);
}

export default function DevelopersProduct() {
  const meta = useMemo(() => parseMarkup(developersMarkup), []);
  usePageChrome(meta);
  useZoomMarketingLinks();

  useLayoutEffect(() => {
    rewriteCloneLinks(document);
  }, []);

  return (
    <div
      className="zoom-developers-page marketplace-clone"
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: meta.html }}
    />
  );
}
