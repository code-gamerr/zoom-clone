"use client";

import { useLayoutEffect, useMemo } from "react";
import contactSalesMarkup from "@/markup/contact-sales.html";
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
  [/href="\/en\/contact\/contact-sales\/?"/g, 'href="/contact-sales"'],
  [/href="\/en\/contact\/?"/g, 'href="/contact-sales"'],
  [/href="\/en\/products\/([^"/?#]+)\/?"/g, 'href="/products/$1"'],
];

function parseMarkup(raw: string): PageMeta {
  const title =
    raw.match(/<!-- zoom-contact-sales-title:([^>]*) -->/)?.[1]?.trim() ||
    "Contact Sales | Zoom";
  const bodyClass =
    raw.match(/<!-- zoom-contact-sales-body-class:([^>]*) -->/)?.[1]?.trim() || "fonts-loaded";
  let styles: string[] = [];
  const stylesMatch = raw.match(/<!-- zoom-contact-sales-styles:(\[[\s\S]*?\]) -->/);
  if (stylesMatch) {
    try {
      styles = JSON.parse(stylesMatch[1]) as string[];
    } catch {
      styles = [];
    }
  }
  if (styles.length === 0) {
    styles = [
      "/assets/contact-sales/css/main.v1.css",
      "/assets/contact-sales/css/2735.v1.css",
    ];
  }

  let html = raw
    .replace(/<!-- zoom-contact-sales-title:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-contact-sales-body-class:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-contact-sales-styles:\[[\s\S]*?\] -->\n?/g, "");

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
      link.dataset.zoomContactSales = "true";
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

export default function ContactSales() {
  const meta = useMemo(() => parseMarkup(contactSalesMarkup), []);
  usePageChrome(meta);
  useZoomMarketingLinks();

  useZoomMarketingInit();

  return (
    <div
      className="zoom-contact-sales-page"
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: meta.html }}
    />
  );
}
