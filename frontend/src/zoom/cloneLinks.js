/**
 * Map harvested Zoom.com / zoom.us URLs to local clone routes.
 * Used by initHomepage (DOM rewrite) and React click handlers.
 */

const ZOOM_PRODUCT_SLUGS = {
  "zoom-meetings": "meetings",
  meetings: "meetings",
  "virtual-meetings": "meetings",
  "meeting-rooms": "meetings",
  "zoom-clips": "clips",
  clips: "clips",
  "screen-recorder": "clips",
  "zoom-phone": "voip-phone",
  phone: "voip-phone",
  "voip-phone": "voip-phone",
  "zoom-team-chat": "team-chat",
  "team-chat": "team-chat",
  chat: "team-chat",
  "mail-and-calendar": "email-calendar",
  "email-calendar": "email-calendar",
  "mail-calendar": "email-calendar",
  "zoom-scheduler": "appointment-scheduler",
  scheduler: "appointment-scheduler",
  "appointment-scheduler": "appointment-scheduler",
  "zoom-whiteboard": "online-whiteboard",
  "online-whiteboard": "online-whiteboard",
  whiteboard: "online-whiteboard",
  "zoom-rooms": "meetings",
  workvivo: "meetings",
  canvas: "canvas",
  "ai-productivity-suite": "ai-productivity-suite",
  "ai-assistant": "zoommate",
  "ai-companion": "zoommate",
  zoommate: "zoommate",
  "my-notes": "my-notes",
  "virtual-agent": "virtual-agent",
  "contact-center": "contact-center",
  "webinars-events": "webinars-events",
  "revenue-accelerator": "revenue-accelerator",
  bonsai: "bonsai",
  brighthire: "brighthire",
  marketplace: "developers",
  "video-sdk": "developers",
  "co-browse": "developers",
  "conversation-intelligence": "revenue-accelerator",
};

/** Harvested static pages — no external APIs or keys. */
const HARVESTED_PRODUCT_PATHS = {
  meetings: "/products/meetings",
  clips: "/products/clips",
  "voip-phone": "/products/voip-phone",
  "team-chat": "/products/team-chat",
  "email-calendar": "/products/email-calendar",
  "appointment-scheduler": "/products/appointment-scheduler",
  "online-whiteboard": "/products/online-whiteboard",
  developers: "/products/developers",
};

const LOCAL_PREFIXES = [
  "/products",
  "/small-business",
  "/contact-sales",
  "/portal",
  "/host",
  "/join",
  "/schedule",
  "/me/",
];

function stripLocale(pathname) {
  return pathname.replace(/^\/(en|de|es|fr|id|it|ja|ko|nl|pl|pt|ru|sv|tr|vi|zh-cn|zh-tw)(?=\/|$)/i, "") || "/";
}

function normalizeProductPath(pathname) {
  const clean = stripLocale(pathname).replace(/\/+$/, "") || "/";
  const match = clean.match(/^\/products\/([^/]+)/i);
  if (!match) return null;
  const slug = (ZOOM_PRODUCT_SLUGS[match[1].toLowerCase()] || match[1].toLowerCase());
  return HARVESTED_PRODUCT_PATHS[slug] || "/products";
}

/**
 * @param {string} href
 * @returns {string | null} local path, or null if should stay external / unchanged
 */
export function mapCloneHref(href) {
  if (!href) return null;
  const trimmed = href.trim();
  if (
    !trimmed ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("javascript:") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:")
  ) {
    return null;
  }

  if (trimmed.startsWith("/")) {
    const localized = stripLocale(trimmed);
    const product = normalizeProductPath(localized);
    if (product) return product;
    if (LOCAL_PREFIXES.some((p) => localized === p || localized.startsWith(`${p}/`))) {
      return localized.replace(/\/+$/, "") || "/";
    }
    if (localized === "/") return "/";
    return null;
  }

  let url;
  try {
    url = new URL(trimmed, "https://www.zoom.com");
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "");
  const path = stripLocale(url.pathname).replace(/\/+$/, "") || "/";

  if (host === "scheduler.zoom.us") {
    if (path.includes("booking-pages")) return "/me/booking-pages";
    return "/schedule";
  }

  if (host === "support.zoom.com" || host === "support.zoom.us") {
    return "/contact-sales";
  }

  if (host === "app.zoom.us" || host === "applications.zoom.us") {
    return "/portal";
  }

  if (host === "developers.zoom.us" || host === "marketplace.zoom.us") {
    if (path.includes("meeting-sdk") || path.includes("video-sdk")) return "/products/developers";
    if (path.includes("marketplace")) return "/products/developers";
    return "/products/developers";
  }

  if (host.endsWith(".zoom.us")) {
    if (path.includes("/join")) return "/join";
    if (path.includes("/start") || path.includes("/signup")) return "/host";
    if (path.includes("/signin") || path.includes("/profile") || path.includes("/logout")) return "/portal";
    if (path.includes("/pricing") || path.includes("/buy")) return "/contact-sales";
    if (path.includes("/download")) return "/products";
    if (path.includes("/contact")) return "/contact-sales";
    return "/portal";
  }

  if (host === "community.zoom.com" || host === "blog.zoom.us" || host === "learning.zoom.us") {
    return "/contact-sales";
  }

  if (host === "click.zoom.com") {
    if (path.includes("gartner") || path.includes("contact") || path.includes("demo")) return "/contact-sales";
    if (path.includes("my-notes") || path.includes("product")) return "/products";
    return "/contact-sales";
  }

  if (host === "workvivo.com") return "/products";

  if (host === "zoom.com") {
    if (path === "/" || path === "") return "/";
    if (path.includes("/contact-sales") || path.includes("/pricing")) return "/contact-sales";
    if (path.includes("/customer-stories")) return "/#customer-stories-container";
    if (path.includes("/industry") || path.includes("/audiences") || path.includes("/solutions")) {
      return "/products";
    }
    if (path.includes("/small-business")) {
      const sb = path.match(/small-business\/([^/]+)/);
      return sb ? `/small-business/${sb[1]}` : "/small-business/meetings";
    }
    const product = normalizeProductPath(path);
    if (product) return product;
    if (/^\/(de|es|fr|id|it|ja|ko|nl|pl|pt|ru|sv|tr|vi|zh-cn|zh-tw)$/i.test(path)) return "/";
    return "/products";
  }

  return null;
}

/**
 * Rewrite anchor hrefs in harvested markup after React injection.
 * @param {ParentNode} root
 */
export function rewriteCloneLinks(root = document) {
  root.querySelectorAll("a[href]").forEach((anchor) => {
    const href = anchor.getAttribute("href");
    const local = mapCloneHref(href);
    if (local) anchor.setAttribute("href", local);
  });

  root.querySelectorAll("form[action]").forEach((form) => {
    const action = form.getAttribute("action");
    const local = mapCloneHref(action);
    if (local) form.setAttribute("action", local);
  });
}

/**
 * @param {MouseEvent} event
 * @param {{ push: (path: string) => void }} router
 */
export function handleCloneLinkClick(event, router) {
  const link = event.target?.closest?.("a");
  if (!link) return;

  const href = link.getAttribute("href") || "";
  const label = (link.textContent || "").trim().toLowerCase();
  const local = mapCloneHref(href);

  if (label === "join a meeting" || label === "join" || href.includes("zoom.us/join")) {
    event.preventDefault();
    router.push("/join");
    return;
  }

  if (
    label.includes("host a meeting") ||
    label === "sign up for free" ||
    label === "sign up free" ||
    label === "try for free" ||
    label === "get started" ||
    href.includes("zoom.us/signup") ||
    href.includes("zoom.us/start")
  ) {
    event.preventDefault();
    router.push(label === "buy now" || href.includes("zoom.us/buy") ? "/contact-sales" : "/host");
    return;
  }

  if (label.includes("contact sales") || href.includes("contact-sales")) {
    event.preventDefault();
    router.push("/contact-sales");
    return;
  }

  if (local) {
    event.preventDefault();
    const target = local.includes("#") ? local : local;
    if (target.startsWith("/#")) {
      const id = target.slice(2);
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      window.history.replaceState(null, "", `/#${id}`);
      return;
    }
    router.push(target);
  }
}
