import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Segfault } from "@/components/sections/fault/Segfault";

/**
 * The 404 page, prerendered once per locale. The proxy serves it for every URL that matches
 * no page, with status 404 (see proxy.ts).
 *
 * It renders the fault page directly instead of calling notFound(): under this dynamic root
 * layout, with Cache Components, notFound() from a page comes out as Next's client-only error
 * shell (no server HTML, so no theme script and nothing readable without JS). A [...rest]
 * catch-all fails the build: Next prerenders a param-less shell for it, and the layout reads
 * the pathname, which that shell can't provide.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("fault");
  return { title: { absolute: t("metaTitle") }, robots: { index: false, follow: true } };
}

export default function SegfaultPage() {
  return <Segfault />;
}
