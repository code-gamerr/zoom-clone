import homepageMarkup from "@/markup/homepage.html";
import ZoomHomeClient from "@/routes/ZoomHomeClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "One platform to connect | Zoom",
};

const HOMEPAGE_STYLES = [
  "/assets/zoom/main.css",
  "/assets/clone-overrides.css",
  "/assets/zoom/swiper-bundle.min.css",
] as const;

export default function Page() {
  return (
    <>
      {HOMEPAGE_STYLES.map((href) => (
        <link
          key={href}
          rel="stylesheet"
          href={href}
          media={href.endsWith("main.css") ? "screen,print" : undefined}
        />
      ))}
      <div
        className="zoom-homepage"
        style={{ display: "contents" }}
        dangerouslySetInnerHTML={{ __html: homepageMarkup }}
      />
      <ZoomHomeClient />
    </>
  );
}
