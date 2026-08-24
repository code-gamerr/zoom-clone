"use client";

import { useLayoutEffect, useMemo } from "react";
import productsMarkup from "@/markup/products.html";
import { useZoomMarketingInit } from "@/hooks/useZoomMarketingInit";
import { useZoomMarketingLinks } from "@/hooks/useZoomMarketingLinks";

type ProductsMeta = {
  title: string;
  bodyClass: string;
  styles: string[];
  html: string;
};

/** Zoom CMS slugs → local /products/[slug] routes (SOURCE: harvest map). */
const PRODUCT_HREF_FIXES: [RegExp, string][] = [
  [/href="\/products\/phone"/g, 'href="/products/voip-phone"'],
  [/href="\/products\/chat"/g, 'href="/products/team-chat"'],
  [/href="\/products\/mail-calendar"/g, 'href="/products/email-calendar"'],
  [/href="\/products\/whiteboard"/g, 'href="/products/online-whiteboard"'],
  [/href="\/products\/screen-recorder"/g, 'href="/products/clips"'],
  [/href="\/products\/conversation-intelligence"/g, 'href="/products/revenue-accelerator"'],
  [/href="\/products\/ai-assistant"/g, 'href="/products/zoommate"'],
  [/href="\/products\/ai-companion"/g, 'href="/products/zoommate"'],
  [/href="\/products\/meeting-rooms"/g, 'href="/products/meetings"'],
  [/href="\/products\/collaboration-tools"/g, 'href="/products"'],
  [/href="\/products\/business-services"/g, 'href="/products"'],
  [/href="\/en\/products\/ai-assistant\/features\/ai-note-taking\/?"/g, 'href="/products/my-notes"'],
  [/href="\/en\/products\/([^"/?#]+)\/?"/g, 'href="/products/$1"'],
];

function parseProductsMarkup(raw: string): ProductsMeta {
  const title =
    raw.match(/<!-- zoom-products-title:([^>]*) -->/)?.[1]?.trim() ||
    "One platform for limitless human connection | Zoom";
  const bodyClass =
    raw.match(/<!-- zoom-products-body-class:([^>]*) -->/)?.[1]?.trim() || "fonts-loaded";
  let styles: string[] = [];
  const stylesMatch = raw.match(/<!-- zoom-products-styles:(\[[\s\S]*?\]) -->/);
  if (stylesMatch) {
    try {
      styles = JSON.parse(stylesMatch[1]) as string[];
    } catch {
      styles = [];
    }
  }
  if (styles.length === 0) {
    styles = [
      "/assets/products/css/main.v1-ca41ee0500.css",
      "/assets/products/css/2735.v1-bbeb725c2b.css",
    ];
  }

  let html = raw
    .replace(/<!-- zoom-products-title:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-products-body-class:[^>]* -->\n?/g, "")
    .replace(/<!-- zoom-products-styles:\[[\s\S]*?\] -->\n?/g, "");

  for (const [re, to] of PRODUCT_HREF_FIXES) {
    html = html.replace(re, to);
  }

  return { title, bodyClass, styles, html };
}

function useProductsChrome(meta: ProductsMeta) {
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
      link.dataset.zoomProducts = "true";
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

export default function ProductsPage() {
  const meta = useMemo(() => parseProductsMarkup(productsMarkup), []);
  useProductsChrome(meta);
  useZoomMarketingLinks();

  useZoomMarketingInit();

  return (
    <div
      className="zoom-products-page"
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: meta.html }}
    />
  );
}
