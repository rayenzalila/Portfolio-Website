import { getTranslations } from "next-intl/server";
import { Segfault } from "@/components/sections/fault/Segfault";

/** notFound() anywhere under /[locale] (e.g. an unknown project slug): the same fault page. */
export default async function NotFound() {
  const t = await getTranslations("fault");
  return (
    <>
      <title>{t("metaTitle")}</title>
      <Segfault />
    </>
  );
}
