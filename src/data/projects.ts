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
  /** Gallery, in display order. Empty array → generated placeholder visual. */
  images: z.array(ImageSchema),
  /** Which two gallery images the card shows (by src). Default: the first two. */
  card: z.object({ cover: z.string(), hover: z.string() }).optional(),
  /** Demo video shown above the gallery. Never autoplays; starts muted. */
  video: z
    .object({ src: z.string().startsWith("/"), poster: z.string().startsWith("/") })
    .optional(),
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
    for (const src of p.card ? [p.card.cover, p.card.hover] : []) {
      if (!p.images.some((img) => img.src === src)) {
        ctx.addIssue({ code: "custom", message: `${p.slug}: card image "${src}" not in images` });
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

/**
 * Screenshots in /public/work/<slug>/, named <slug>-<file>.png. All are exported already framed
 * at 1780×930, so the site adds no frame and never crops them. Each row: [file, alt en, alt fr].
 */
function shots(slug: string, rows: [file: string, en: string, fr: string][]) {
  return rows.map(([file, en, fr]) => ({
    src: `/work/${slug}/${slug}-${file}.png`,
    alt: { en, fr },
    width: 1780,
    height: 930,
  }));
}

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
    links: {},
    images: shots("freeness", [
      ["1-onboarding-goal", "Onboarding: choosing a work goal", "Onboarding : choix de l’objectif"],
      [
        "2-onboarding-domain",
        "Onboarding: choosing job domains",
        "Onboarding : choix des domaines",
      ],
      [
        "3-onboarding-location",
        "Onboarding: work mode and cities",
        "Onboarding : mode de travail et villes",
      ],
      ["4-jobs", "Job offers with search and filters", "Offres d’emploi avec recherche et filtres"],
      ["5-community", "Community feed", "Fil de la communauté"],
      [
        "6-mobile",
        "Mobile app: swiping job offers and reading one",
        "Application mobile : tri des offres par balayage et détail d’une offre",
      ],
    ]),
    card: {
      cover: "/work/freeness/freeness-6-mobile.png",
      hover: "/work/freeness/freeness-1-onboarding-goal.png",
    },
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
    images: shots("unilane", [
      ["01-home-dark", "Home page, dark theme", "Page d’accueil, thème sombre"],
      ["02-home-light", "Home page, light theme", "Page d’accueil, thème clair"],
      [
        "03-programmes",
        "Programme catalogue with filters",
        "Catalogue des formations avec filtres",
      ],
      [
        "04-programme-page",
        "Programme page with tuition and next deadline",
        "Fiche d’une formation avec frais et prochaine échéance",
      ],
      ["05-scholarships", "Scholarship search", "Recherche de bourses"],
      ["06-dashboard-light", "Student dashboard, light theme", "Tableau de bord, thème clair"],
      ["07-dashboard-dark", "Student dashboard, dark theme", "Tableau de bord, thème sombre"],
      ["08-route", "Step-by-step route", "Parcours étape par étape"],
      ["09-documents", "Document tracker", "Suivi des documents"],
      [
        "10-ask-unilane",
        "AI assistant answering with cited sources",
        "Assistant IA qui répond en citant ses sources",
      ],
      ["11-compare", "Side-by-side programme comparison", "Comparaison de formations"],
      [
        "12-mobile-light",
        "Mobile screens, light theme: home, programme and documents",
        "Écrans mobiles, thème clair : accueil, formation et documents",
      ],
      [
        "13-mobile-dark",
        "Mobile screens, dark theme: route, assistant and deadlines",
        "Écrans mobiles, thème sombre : parcours, assistant et échéances",
      ],
    ]),
    card: {
      cover: "/work/unilane/unilane-01-home-dark.png",
      hover: "/work/unilane/unilane-06-dashboard-light.png",
    },
    video: {
      src: "/work/unilane/unilane-ad.mp4",
      poster: "/work/unilane/unilane-01-home-dark.png",
    },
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
    images: shots("vitanova", [
      ["1-home", "Home page: featured products", "Accueil : produits phares"],
      ["2-shop", "Shop with search and filters", "Boutique avec recherche et filtres"],
      ["3-product", "Product page", "Fiche produit"],
      ["4-cart", "Cart with order summary", "Panier et récapitulatif"],
      ["5-checkout", "Checkout with delivery details", "Commande et informations de livraison"],
      ["6-confirmation", "Order confirmation", "Confirmation de commande"],
      ["7-account", "Customer account with order history", "Compte client et historique"],
      ["8-admin-dashboard", "Admin analytics dashboard", "Back-office : tableau de bord"],
      ["9-admin-products", "Admin product management", "Back-office : gestion des produits"],
      [
        "10-mobile",
        "Mobile screens: home and product page",
        "Écrans mobiles : accueil et fiche produit",
      ],
    ]),
    card: {
      cover: "/work/vitanova/vitanova-1-home.png",
      hover: "/work/vitanova/vitanova-8-admin-dashboard.png",
    },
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

/** The card's [cover, hover] images. Empty when the project has no screenshots. */
export function cardImages(project: Project): Project["images"] {
  const { images, card } = project;
  if (!card) return images.slice(0, 2);
  return [card.cover, card.hover].map((src) => images.find((img) => img.src === src)!);
}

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
