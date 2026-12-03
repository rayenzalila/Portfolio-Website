import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { isKnownRoute, LOCALIZED } from "./lib/routes";
import { routing } from "./i18n/routing";

/**
 * Next 16 renamed `middleware.ts` to `proxy.ts`. Two jobs:
 * 1. Locale routing: `/` → `/en` or `/fr` (from the Accept-Language header or the NEXT_LOCALE cookie).
 * 2. 404s. A localized URL that matches no page (including an unknown project slug) gets
 *    /{locale}/segfault, the "segmentation fault" page, with a real 404 status, inside the
 *    site layout and in the visitor's language. Rewriting here is needed because the project page
 *    reads its slug inside <Suspense> (Partial Prefetching): a notFound() there arrives after a
 *    200 has been sent. lib/routes holds the route table; project slugs come from projects.ts.
 */
const intl = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const locale = LOCALIZED.exec(pathname)?.[1];
  if (locale && !isKnownRoute(pathname)) {
    const target = new URL(`/${locale}/segfault`, request.url);
    // Client-side navigations (RSC payload requests) just get the page; status is irrelevant.
    if (request.headers.has("rsc")) return NextResponse.rewrite(target);
    // A full page load gets the prerendered 404 page with a real 404 status. Next ignores the
    // status of a rewrite, so the page is fetched (a static, cached file) and re-sent.
    const page = await fetch(target, { headers: { accept: "text/html" } });
    return new NextResponse(page.body, {
      status: 404,
      headers: { "content-type": page.headers.get("content-type") ?? "text/html; charset=utf-8" },
    });
  }
  return intl(request);
}

export const config = {
  // Skip API routes, Next internals, Vercel internals and any file with an extension.
  // The backslash is doubled so the regex gets `\.` (a literal dot); a single one vanished in
  // the JS string and the pattern excluded every path longer than one character.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
