/**
 * Zoom.com CMS slug → local harvested marketing route.
 * Unlisted slugs fall back to /products (view-all hub).
 */
export const HARVESTED_PRODUCT_PATHS: Record<string, string> = {
  meetings: "/products/meetings",
  "zoom-meetings": "/products/meetings",
  "virtual-meetings": "/products/meetings",
  "meeting-rooms": "/products/meetings",

  clips: "/products/clips",
  "zoom-clips": "/products/clips",
  "screen-recorder": "/products/clips",

  phone: "/products/voip-phone",
  "voip-phone": "/products/voip-phone",
  "zoom-phone": "/products/voip-phone",

  chat: "/products/team-chat",
  "team-chat": "/products/team-chat",
  "zoom-team-chat": "/products/team-chat",

  "mail-calendar": "/products/email-calendar",
  "email-calendar": "/products/email-calendar",
  "mail-and-calendar": "/products/email-calendar",

  scheduler: "/products/appointment-scheduler",
  "appointment-scheduler": "/products/appointment-scheduler",
  "zoom-scheduler": "/products/appointment-scheduler",

  whiteboard: "/products/online-whiteboard",
  "online-whiteboard": "/products/online-whiteboard",
  "zoom-whiteboard": "/products/online-whiteboard",

  developers: "/products/developers",
  marketplace: "/products/developers",
};

/** Resolve any /products/<slug> or /products/<slug>/... path to a local marketing URL. */
export function resolveMarketingProductPath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, "") || "/";
  const match = clean.match(/^\/products\/([^/]+)(?:\/(.*))?$/i);
  if (!match) return "/products";

  const slug = match[1].toLowerCase();
  const harvested = HARVESTED_PRODUCT_PATHS[slug];
  if (harvested) return harvested;

  return "/products";
}
