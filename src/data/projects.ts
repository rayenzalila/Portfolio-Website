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
  alt: z.object({ en: z.string().min(1), fr: z.string().min(1) }),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

/** A string in both site languages. */
const Localized = z.object({ en: z.string().min(1), fr: z.string().min(1) });

export const ProjectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  /** Used for the placeholder visual when no screenshots exist (mockup: "FR", "UL", "VN"). */
  monogram: z.string().min(1).max(3),
  oneLiner: Localized,
  /** Optional short context line, e.g. "Client project". */
  context: Localized.optional(),
  features: z.object({
    en: z.array(z.string().min(1)).min(3).max(5),
    fr: z.array(z.string().min(1)).min(3).max(5),
  }),
  /** Skill ids from skills.ts, in display order: cards show the first 4, the table the first 2. */
  stack: z.array(z.string()).min(1),
  role: Localized,
  /** Card meta line (mockup: "intern", "founder & dev", "full-stack"). */
  roleShort: Localized,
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
    // No store links (App Store / Google Play) for any project, by choice.
  }),
  /** Empty array → generated placeholder visual. images[0] = card cover, images[1] = hover. */
  images: z.array(ImageSchema),
  /** Optional short muted loop (webm/mp4 under /public) played on card hover. */
  loop: z.string().startsWith("/").optional(),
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
    oneLiner: {
      en: "Mobile and web app for a Tunisian recruitment platform.",
      fr: "Application mobile et web pour une plateforme tunisienne de recrutement.",
    },
    features: {
      en: ["Candidate onboarding", "Community feed with profiles", "CV builder"],
      fr: ["Onboarding des candidats", "Fil communautaire avec profils", "Générateur de CV"],
    },
    stack: ["react-native", "expo", "supabase", "typescript", "react", "vite", "tailwind"],
    role: { en: "Frontend developer (internship)", fr: "Développeur frontend (stage)" },
    roleShort: { en: "intern", fr: "stagiaire" },
    year: 2026,
    status: "shipped",
    targets: ["mobile", "web"],
    featured: true,
    codePublic: false,
    links: { live: "https://freeness.tn" },
    // TODO(rayen): add screenshots to /public/work/freeness/ (2nd image = card hover)
    images: [],
  },
  {
    slug: "unilane",
    name: "Unilane",
    monogram: "UL",
    oneLiner: {
      en: "The study-abroad copilot for Tunisian students — one clear, step-by-step path from local documents to visa.",
      fr: "Le copilote des études à l’étranger pour les étudiants tunisiens : un parcours clair, étape par étape, des documents locaux jusqu’au visa.",
    },
    features: {
      en: [
        "Personal roadmap from Tunisian documents to visa, with deadlines",
        "University & scholarship catalogue across several countries",
        "Smart matching based on the student's profile and budget",
        "Document checklist per university",
        "Ask Dot: AI assistant answering from verified official sources",
      ],
      fr: [
        "Feuille de route personnelle, des documents tunisiens jusqu’au visa, avec les échéances",
        "Catalogue d’universités et de bourses dans plusieurs pays",
        "Suggestions adaptées au profil et au budget de l’étudiant",
        "Liste des documents à fournir pour chaque université",
        "Ask Dot : un assistant IA qui répond à partir de sources officielles vérifiées",
      ],
    },
    stack: ["nextjs", "express", "postgresql", "typescript", "tailwind", "google-oauth"],
    role: { en: "Founder & full-stack developer", fr: "Fondateur et développeur full-stack" },
    roleShort: { en: "founder & dev", fr: "fondateur & dev" },
    year: 2026,
    status: "in-build",
    targets: ["web"],
    featured: true,
    codePublic: false,
    links: {},
    // TODO(rayen): add screenshots to /public/work/unilane/ (2nd image = card hover)
    images: [],
  },
  {
    slug: "vitanova",
    name: "Vitanova",
    monogram: "VN",
    oneLiner: {
      en: "French-language e-commerce site for a natural supplements brand.",
      fr: "Site e-commerce en français pour une marque de compléments alimentaires naturels.",
    },
    context: {
      en: "Client project, also a school project",
      fr: "Projet client, réalisé aussi dans le cadre de l’école",
    },
    features: {
      en: ["Product catalogue", "Cart", "Checkout", "User accounts", "Admin panel"],
      fr: ["Catalogue produits", "Panier", "Commande", "Comptes clients", "Back-office"],
    },
    stack: ["php", "mysql", "javascript", "html", "css"],
    role: { en: "Solo full-stack developer", fr: "Développeur full-stack, en solo" },
    roleShort: { en: "full-stack", fr: "full-stack" },
    year: 2025,
    status: "shipped",
    targets: ["web"],
    featured: true,
    codePublic: false,
    links: {},
    // TODO(rayen): add screenshots to /public/work/vitanova/ (2nd image = card hover)
    images: [],
  },
  {
    slug: "bi-pipeline",
    name: "BI pipeline",
    monogram: "BI",
    oneLiner: {
      en: "Sales data warehouse and Power BI dashboard for a retail dataset.",
      fr: "Entrepôt de données de ventes et tableau de bord Power BI sur un jeu de données de commerce de détail.",
    },
    context: { en: "School project", fr: "Projet d’école" },
    features: {
      en: [
        "ETL pipeline in Python",
        "Star schema data warehouse",
        "Interactive Power BI dashboard",
      ],
      fr: [
        "Pipeline ETL en Python",
        "Entrepôt de données en schéma en étoile",
        "Tableau de bord Power BI interactif",
      ],
    },
    stack: ["mariadb", "power-bi", "python", "pandas", "sql"],
    role: { en: "Solo developer", fr: "Développeur, en solo" },
    roleShort: { en: "solo", fr: "solo" },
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

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

/** The artifact after this one, wrapping around: the "next artifact →" link. */
export function nextProject(slug: string): Project {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
}

/** Placeholder pattern variant (0–3), stable per project: the card and the page match. */
export function projectPattern(slug: string): number {
  return (
    Math.max(
      projects.findIndex((p) => p.slug === slug),
      0,
    ) % 4
  );
}
