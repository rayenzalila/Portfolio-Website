import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { projects } from "./data/projects";
import { routing } from "./i18n/routing";

/**
 * Next 16 renamed `middleware.ts` to `proxy.ts`. Two jobs:
 * 1. Locale routing: `/` → `/en` or `/fr` (from the Accept-Language header or the NEXT_LOCALE cookie).
 * 2. Unknown project slugs get a real 404 status. The project page reads its slug inside
 *    <Suspense> (Partial Prefetching), so a notFound() there arrives after a 200 has been sent,
 *    and Cache Components doesn't allow `dynamicParams = false`. Rewriting to a path no route
 *    matches makes Next answer with its 404 page and status.
 */
const intl = createMiddleware(routing);

const SLUGS = new Set(projects.map((p) => p.slug));
const WORK_PATH = new RegExp(`^/(${routing.locales.join("|")})/work/([^/]+)/?$`);

export default function proxy(request: NextRequest) {
  const match = WORK_PATH.exec(request.nextUrl.pathname);
  if (match && !SLUGS.has(decodeURIComponent(match[2]))) {
    return NextResponse.rewrite(new URL(`/${match[1]}/work/${match[2]}/_404`, request.url));
  }
  return intl(request);
}

export const config = {
  // Skip API routes, Next internals, Vercel internals and any file with an extension.
  // The backslash is doubled so the regex gets `\.` (a literal dot); a single one vanished in
  // the JS string and the pattern excluded every path longer than one character.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
