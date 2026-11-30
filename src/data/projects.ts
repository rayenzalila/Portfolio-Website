import { z } from "zod";
import { toolsById } from "./skills";

/**
 * Build artifacts for the 03 — Compile section and the /work/[slug] pages.
 * Page format (CLAUDE.md): one-line pitch → gallery → 3–5 features → stack → role → links.
 */

export const ProjectStatusSchema = z.enum(["shipped", "in-build", "completed"]);
export const TargetSchema = z.enum(["web", "mobile", "data"]);

export const ImageSchema = z.object({
  /** Path under /public, e.g. "/work/unilane/roadmap.png". */
  src: z.string().startsWith("/"),
  alt: z.string().min(1),
});

export const ProjectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  /** Used for the placeholder visual when no screenshots exist (mockup: "FR", "UL", "VN"). */
  monogram: z.string().min(1).max(3),
  oneLiner: z.string().min(1),
  /** Optional short context line, e.g. "Client project". */
  context: z.string().optional(),
  features: z.array(z.string().min(1)).min(3).max(5),
  /** Skill ids from skills.ts, in display order. */
  stack: z.array(z.string()).min(1),
  role: z.string().min(1),
  year: z.number().int().min(2020).max(2100),
  status: ProjectStatusSchema,
  /** Drives the filter chips: all / web / mobile / data. */
  targets: z.array(TargetSchema).min(1),
  featured: z.boolean(),
  /** Whether the source code is public. Private repos show "code: private". */
  codePublic: z.boolean(),
  links: z.object({
    live: z.string().url().optional(),
    repo: z.string().url().optional(),
  }),
  /** Empty array → placeholder visual. */
  images: z.array(ImageSchema),
});

export const ProjectsSchema = z.array(ProjectSchema).superRefine((projects, ctx) => {
  const slugs = new Set<string>();
  for (const p of projects) {
    if (slugs.has(p.slug)) ctx.addIssue({ code: "custom", message: `Duplicate slug: ${p.slug}` });
    slugs.add(p.slug);
    for (const id of p.stack) {
      if (!toolsById.has(id)) {
        ctx.addIssue({
          code: "custom",
          message: `${p.slug}: unknown stack id "${id}" (add it to skills.ts)`,
        });
      }
    }
    if (p.links.repo && !p.codePublic) {
      ctx.addIssue({ code: "custom", message: `${p.slug}: repo link on a private project` });
    }
  }
  const featured = projects.filter((p) => p.featured).length;
  if (featured !== 3) {
    ctx.addIssue({
      code: "custom",
      message: `Exactly 3 featured projects required, got ${featured}`,
    });
  }
});

export type Project = z.infer<typeof ProjectSchema>;

export const projects = ProjectsSchema.parse([
  {
    slug: "freeness",
    name: "Freeness app",
    monogram: "FR",
    oneLiner: "Mobile and web app for a Tunisian recruitment platform.",
    features: ["Candidate onboarding", "Community feed with profiles", "CV builder"],
    stack: ["react-native", "expo", "react", "vite", "typescript", "tailwind", "supabase"],
    role: "Frontend developer (internship)",
    year: 2026,
    status: "shipped",
    targets: ["mobile", "web"],
    featured: true,
    codePublic: false,
    links: { live: "https://freeness.tn" },
    // TODO(rayen): add screenshots to /public/work/freeness/
    images: [],
  },
  {
    slug: "unilane",
    name: "Unilane",
    monogram: "UL",
    oneLiner:
      "The study-abroad copilot for Tunisian students — one clear, step-by-step path from local documents to visa.",
    features: [
      "Personal roadmap from Tunisian documents to visa, with deadlines",
      "University & scholarship catalogue across several countries",
      "Smart matching based on the student's profile and budget",
      "Document checklist per university",
      "Ask Dot: AI assistant answering from verified official sources",
    ],
    stack: ["nextjs", "tailwind", "typescript", "express", "postgresql", "google-oauth"],
    role: "Founder & full-stack developer",
    year: 2026,
    status: "in-build",
    targets: ["web"],
    featured: true,
    codePublic: false,
    links: {},
    // TODO(rayen): add screenshots to /public/work/unilane/
    images: [],
  },
  {
    slug: "vitanova",
    name: "Vitanova",
    monogram: "VN",
    oneLiner: "French-language e-commerce site for a natural supplements brand.",
    context: "Client project, also a school project",
    features: ["Product catalogue", "Cart", "Checkout", "User accounts", "Admin panel"],
    stack: ["php", "mysql", "html", "css", "javascript"],
    role: "Solo full-stack developer",
    year: 2025,
    status: "shipped",
    targets: ["web"],
    featured: true,
    codePublic: false,
    links: {},
    // TODO(rayen): add screenshots to /public/work/vitanova/
    images: [],
  },
  {
    slug: "bi-pipeline",
    name: "BI pipeline",
    monogram: "BI",
    oneLiner: "Sales data warehouse and Power BI dashboard for a retail dataset.",
    context: "School project",
    features: [
      "ETL pipeline in Python",
      "Star schema data warehouse",
      "Interactive Power BI dashboard",
    ],
    stack: ["python", "pandas", "mariadb", "sql", "power-bi"],
    role: "Solo developer",
    year: 2025,
    status: "completed",
    targets: ["data"],
    featured: false,
    codePublic: false,
    links: {},
    images: [], // placeholder visual by choice
  },
]);

/** Skill id → projects that use it. Feeds the "used in" panel of the skills tree. */
export function projectsUsing(toolId: string): Project[] {
  return projects.filter((p) => p.stack.includes(toolId));
}
