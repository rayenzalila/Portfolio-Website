import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { buildSearch } from "@/lib/search";

/**
 * GET /api/search/{en|fr} → the palette's BM25 index + result data, as JSON.
 * Both locales are prerendered at build time (generateStaticParams, no request data), so this
 * is a static file on the CDN: the browser fetches it the first time the palette opens.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: RouteContext<"/api/search/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return new Response("Not found", { status: 404 });
  return Response.json(buildSearch(locale));
}
