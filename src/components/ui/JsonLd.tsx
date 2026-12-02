import { jsonLd } from "@/lib/seo";

/** schema.org structured data. Server-rendered, so crawlers read it without running JS. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
