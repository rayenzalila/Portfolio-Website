import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

/**
 * Next 16 renamed `middleware.ts` to `proxy.ts`. This one only does locale routing:
 * `/` → `/en` or `/fr` (from the Accept-Language header or the NEXT_LOCALE cookie).
 */
export default createMiddleware(routing);

export const config = {
  // Skip API routes, Next internals, Vercel internals and any file with an extension.
  matcher: "/((?!api|_next|_vercel|.*\..*).*)",
};
