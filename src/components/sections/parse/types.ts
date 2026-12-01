/** What the "used in" panel needs about a project (serialisable, built on the server). */
export type ProjectRef = {
  slug: string;
  name: string;
  /** e.g. "2026 · in build · web" (already translated). */
  meta: string;
};

export const projectHref = (slug: string) => `/work/${slug}`;
