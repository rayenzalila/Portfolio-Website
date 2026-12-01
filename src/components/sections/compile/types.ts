import type { StackTag } from "@/lib/stack";

export type Target = "web" | "mobile" | "data";
export type Filter = "all" | Target;

/** One project, fully resolved on the server for the current locale (serialisable). */
export type ArtifactView = {
  slug: string;
  name: string;
  monogram: string;
  oneLiner: string;
  roleShort: string;
  year: number;
  status: "shipped" | "in-build" | "completed";
  statusLabel: string;
  targets: Target[];
  /** Header value, e.g. "android/ios · web" (code vocabulary, not translated). */
  targetCode: string;
  /** Table "type" column, e.g. "mobile · web" (translated). */
  typeLabel: string;
  stack: StackTag[];
  featured: boolean;
  /** Placeholder pattern variant (0–3), stable per project. */
  pattern: number;
  images: { src: string; alt: string; width: number; height: number }[];
  loop?: string;
};
