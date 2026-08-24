import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveMarketingProductPath } from "@/lib/marketingRoutes";

const LOCALES = "en|de|es|fr|id|it|ja|ko|nl|pl|pt|ru|sv|tr|vi|zh-cn|zh-tw";

/** Strip /en/… locale prefix so harvested zoom.com paths resolve locally. */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const localeMatch = pathname.match(new RegExp(`^/(${LOCALES})(/.*)?$`, "i"));
  if (localeMatch) {
    const rest = localeMatch[2] || "/";
    return NextResponse.redirect(new URL(`${rest}${search}`, request.url));
  }

  const subpath = pathname.match(/^\/products\/([^/]+)\/.+/i);
  if (subpath) {
    const target = resolveMarketingProductPath(`/products/${subpath[1]}`);
    if (target !== "/products") {
      return NextResponse.redirect(new URL(target + search, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/en/:path*",
    "/de/:path*",
    "/es/:path*",
    "/fr/:path*",
    "/id/:path*",
    "/it/:path*",
    "/ja/:path*",
    "/ko/:path*",
    "/nl/:path*",
    "/pl/:path*",
    "/pt/:path*",
    "/ru/:path*",
    "/sv/:path*",
    "/tr/:path*",
    "/vi/:path*",
    "/zh-cn/:path*",
    "/zh-tw/:path*",
    "/products/:slug/:path*",
  ],
};
