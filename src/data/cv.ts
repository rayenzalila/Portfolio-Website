import { z } from "zod";

/**
 * The CV, word for word as in cv-source/rayen-zalila-cv-{en,fr}.tex (the PDFs in public/cv/
 * are built from those). The /cv page renders this; when you edit the .tex files, edit this
 * file the same way so the page and the PDFs stay in sync.
 *
 * Typography follows the .tex: "--" → "–", "$|$" → "|", "'" → "’". In French, the space
 * before ":" or ";" is a no-break space ( ) so the colon never starts a line.
 */

/**
 * A bullet. `{ text, tight: true }` marks a line TeX squeezed in the PDF (it shrinks word
 * spaces to fit a line, up to a third); the page narrows that bullet's spaces the same way so
 * its lines break where the PDF's do.
 */
const Bullet = z.union([z.string(), z.object({ text: z.string(), tight: z.literal(true) })]);
export type CvBullet = z.infer<typeof Bullet>;

/** A run of text, optionally a link (underlined, like the PDF's \href{…}{\underline{…}}). */
const Segment = z.union([z.string(), z.object({ text: z.string(), href: z.string().url() })]);
export type CvSegment = z.infer<typeof Segment>;

/**
 * \resumeSubheading{title}{titleRight}{subtitle}{subtitleRight}: bold title + upright right
 * cell, italic subtitle + italic right cell. Education and Leadership put the place top right
 * and the dates below; Experience the other way round, exactly as the .tex does.
 */
const Entry = z.object({
  title: z.string(),
  titleRight: z.string(),
  subtitle: z.array(Segment),
  subtitleRight: z.string(),
  bullets: z.array(Bullet).min(1),
});

/** \resumeProjectHeading: bold name | italic stack, right date. */
const Project = z.object({
  name: z.string(),
  href: z.string().url().optional(),
  stack: z.string(),
  date: z.string(),
  bullets: z.array(Bullet).min(1),
});

const Section = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("entries"), title: z.string(), entries: z.array(Entry).min(1) }),
  z.object({ kind: z.literal("projects"), title: z.string(), projects: z.array(Project).min(1) }),
  z.object({
    kind: z.literal("skills"),
    title: z.string(),
    rows: z.array(z.object({ label: z.string(), value: z.string() })).min(1),
  }),
]);
export type CvSection = z.infer<typeof Section>;

const Cv = z.object({
  name: z.string(),
  /** The centred, underlined contact line. */
  links: z.array(z.object({ text: z.string(), href: z.string() })).min(1),
  sections: z.array(Section).min(1),
});
export type Cv = z.infer<typeof Cv>;

const NAME = "Rayen Zalila";
/** The live site, as the PDFs link to it. The /cv page turns these into same-tab paths. */
export const SITE = "https://rayenzalila.vercel.app";
const LINKS = [
  { text: "rayenzalila@gmail.com", href: "mailto:rayenzalila@gmail.com" },
  { text: "rayenzalila.vercel.app", href: "https://rayenzalila.vercel.app" },
  { text: "linkedin.com/in/rayen-zalila", href: "https://www.linkedin.com/in/rayen-zalila/" },
  { text: "github.com/rayenzalila", href: "https://github.com/rayenzalila" },
];
const FREENESS = { text: "Freeness.tn", href: "https://freeness.tn" };
const STACK = {
  unilane: "Next.js, TypeScript, Tailwind CSS, Express, PostgreSQL, Google OAuth",
  portfolio: "Next.js, TypeScript, Tailwind CSS, GSAP, Resend, Playwright",
  vitanova: "PHP, MySQL, JavaScript, HTML/CSS",
  bi: "Python, pandas, MariaDB, SQL, Power BI",
};

const en = {
  name: NAME,
  links: LINKS,
  sections: [
    {
      kind: "entries",
      title: "Education",
      entries: [
        {
          title: "École Polytechnique de Sousse",
          titleRight: "Sousse, Tunisia",
          subtitle: ["Bachelor’s Degree (Licence) in Software Engineering"],
          subtitleRight: "Sep. 2024 – June 2027 (expected)",
          bullets: [
            "Relevant coursework: SOA & Web Services, Distributed Applications, Mobile Development, Cloud & Virtualization, Big Data, Machine Learning, Cybersecurity, ERP & IS Integration, Networks, Software Testing",
          ],
        },
      ],
    },
    {
      kind: "entries",
      title: "Experience",
      entries: [
        {
          title: "Frontend Development Intern",
          titleRight: "June 2026 – Sep. 2026",
          subtitle: [FREENESS, " – Tunisian recruitment platform"],
          subtitleRight: "Tunisia",
          bullets: [
            "Shipped the Android & iOS app (6-screen onboarding, feed, profiles) using React Native, Expo and TypeScript",
            "Rebuilt the web community feed with live Supabase profiles using React, Vite, Tailwind and Framer Motion",
            "Turned sign-up into a 6-step guided onboarding by wiring a web wizard to Supabase RPCs with draft saving",
            "Unified Android/iOS UI and fixed failing Netlify deploy previews by resolving safe-area, font and build issues",
          ],
        },
      ],
    },
    {
      kind: "projects",
      title: "Projects",
      projects: [
        {
          name: "Unilane",
          href: `${SITE}/en/work/unilane`,
          stack: STACK.unilane,
          date: "2026 – Present",
          bullets: [
            "Built a study-abroad platform guiding Tunisian students from local documents to visa with a dated roadmap",
            "Created a 3-country university & scholarship catalogue with profile matching and document checklists",
            "Secured user data with PostgreSQL row-level security and Google sign-in on an Express + Neon backend",
          ],
        },
        {
          name: "Developer Portfolio",
          href: `${SITE}/en`,
          stack: STACK.portfolio,
          date: "Dec. 2026",
          bullets: [
            "Built a bilingual compiler-themed portfolio with a hand-written lexer and a custom BM25 search engine",
            "Reached Lighthouse 100 (Accessibility, Best Practices, SEO), backed by 78 unit and 71 end-to-end tests",
            "Built a contact pipeline with a Server Action, zod validation, rate limiting and transactional emails via Resend",
          ],
        },
        {
          name: "Vitanova",
          href: `${SITE}/en/work/vitanova`,
          stack: STACK.vitanova,
          date: "2025",
          bullets: [
            "Delivered solo a client e-commerce site: catalogue, cart, checkout, accounts and admin panel",
            "Hardened security with server-side prices, CSRF tokens, safe file uploads and output escaping",
          ],
        },
        {
          name: "Sales Data Warehouse & BI Dashboard",
          href: `${SITE}/en/work/bi-pipeline`,
          stack: STACK.bi,
          date: "2025 – 2026",
          bullets: [
            "Loaded 5,000+ transactions into a star schema warehouse (1 fact, 4 dimensions) via a Python ETL pipeline",
            "Answered 5 business questions (sales, profit, regions, seasonality) with an interactive Power BI dashboard",
          ],
        },
      ],
    },
    {
      kind: "entries",
      title: "Leadership",
      entries: [
        {
          title: "AIESEC in Hadrumet",
          titleRight: "Sousse, Tunisia",
          subtitle: ["Student-run international youth organization"],
          subtitleRight: "Aug. 2025 – Dec. 2026",
          bullets: [
            "Team Leader, incoming Global Volunteer (Jan. – Dec. 2026): led a team of 5 through a full term",
            "Organizing Committee President, local conference (Dec. 2025 – Feb. 2026): led a committee of 15",
            "Organizing Committee VP Marketing, local conference (Aug. – Oct. 2025): led a marketing team of 3",
          ],
        },
      ],
    },
    {
      kind: "skills",
      title: "Technical Skills",
      rows: [
        { label: "Languages", value: ": TypeScript, JavaScript, Python, PHP, SQL, HTML/CSS" },
        {
          label: "Frameworks & Libraries",
          value:
            ": React, Next.js, React Native, Expo, Node.js/Express, Tailwind, Framer Motion, GSAP",
        },
        { label: "Databases", value: ": PostgreSQL, Supabase, MySQL, MariaDB, Oracle" },
        {
          label: "Tools",
          value:
            ": Git, GitHub, Vercel, Netlify, Playwright, Vitest, Selenium, pandas, Power BI, UML",
        },
        {
          label: "AI-Assisted Development",
          value: ": Claude Code, Claude, Antigravity, MCP, prompt engineering",
        },
        {
          label: "Spoken Languages",
          value: ": Arabic (native), English (fluent), French (intermediate)",
        },
      ],
    },
  ],
} satisfies z.input<typeof Cv>;

const fr = {
  name: NAME,
  links: LINKS,
  sections: [
    {
      kind: "entries",
      title: "Formation",
      entries: [
        {
          title: "École Polytechnique de Sousse",
          titleRight: "Sousse, Tunisie",
          subtitle: ["Licence en Génie Logiciel"],
          subtitleRight: "Sept. 2024 – Juin 2027 (prévu)",
          bullets: [
            {
              text: "Matières clés : Architecture SOA et services web, Applications réparties, Développement mobile, Virtualisation et cloud, Big Data, Machine Learning, Sécurité informatique, ERP et intégration des SI, Réseaux, Test logiciel",
              tight: true,
            },
          ],
        },
      ],
    },
    {
      kind: "entries",
      title: "Expérience",
      entries: [
        {
          title: "Stagiaire Développeur Frontend",
          titleRight: "Juin 2026 – Sept. 2026",
          subtitle: [FREENESS, " – plateforme tunisienne de recrutement"],
          subtitleRight: "Tunisie",
          bullets: [
            "Livré l’app Android et iOS (onboarding en 6 écrans, fil, profils) en React Native, Expo et TypeScript",
            "Refondu le fil communautaire web avec profils Supabase en direct (React, Vite, Tailwind, Framer Motion)",
            "Simplifié l’inscription en un onboarding guidé en 6 étapes relié à des RPC Supabase, avec brouillon",
            "Unifié l’interface Android/iOS et rétabli les déploiements Netlify (safe-area, polices, build du monorepo)",
          ],
        },
      ],
    },
    {
      kind: "projects",
      title: "Projets",
      projects: [
        {
          name: "Unilane",
          href: `${SITE}/fr/work/unilane`,
          stack: STACK.unilane,
          date: "2026 – Aujourd’hui",
          bullets: [
            "Créé une plateforme qui guide les étudiants tunisiens des documents locaux au visa avec une feuille de route",
            "Conçu un catalogue d’universités et de bourses sur 3 pays, avec recommandations et documents requis",
            "Sécurisé les données (Row-Level Security PostgreSQL, connexion Google) sur un backend Express + Neon",
          ],
        },
        {
          name: "Portfolio développeur",
          href: `${SITE}/fr`,
          stack: STACK.portfolio,
          date: "Déc. 2026",
          bullets: [
            "Créé un portfolio bilingue sur le thème d’un compilateur, avec analyseur lexical et moteur BM25 maison",
            "Atteint un score Lighthouse de 100 (accessibilité, bonnes pratiques, SEO) avec 149 tests automatisés",
            "Mis en place un formulaire de contact : Server Action, validation zod, limitation de débit, e-mails Resend",
          ],
        },
        {
          name: "Vitanova",
          href: `${SITE}/fr/work/vitanova`,
          stack: STACK.vitanova,
          date: "2025",
          bullets: [
            "Livré seul un site e-commerce client : catalogue, panier, commande, comptes et back-office",
            "Renforcé la sécurité : prix vérifiés côté serveur, jetons CSRF, uploads sécurisés, échappement des sorties",
          ],
        },
        {
          name: "Entrepôt de données et tableau de bord BI",
          href: `${SITE}/fr/work/bi-pipeline`,
          stack: STACK.bi,
          date: "2025 – 2026",
          bullets: [
            "Chargé 5 000+ transactions dans un entrepôt en étoile (1 fait, 4 dimensions) via un ETL en Python",
            "Répondu à 5 questions métier (ventes, profit, régions, saisonnalité) avec un tableau de bord Power BI",
          ],
        },
      ],
    },
    {
      kind: "entries",
      title: "Vie associative",
      entries: [
        {
          title: "AIESEC in Hadrumet",
          titleRight: "Sousse, Tunisie",
          subtitle: ["Organisation internationale de jeunes gérée par des étudiants"],
          subtitleRight: "Août 2025 – Déc. 2026",
          bullets: [
            "Team Leader, incoming Global Volunteer (janv. – déc. 2026) : encadrement d’une équipe de 5 sur un mandat",
            "Président du comité d’organisation, conférence locale (déc. 2025 – févr. 2026) : comité de 15 personnes",
            "VP Marketing du comité d’organisation, conférence locale (août – oct. 2025) : équipe marketing de 3",
          ],
        },
      ],
    },
    {
      kind: "skills",
      title: "Compétences techniques",
      rows: [
        { label: "Langages", value: " : TypeScript, JavaScript, Python, PHP, SQL, HTML/CSS" },
        {
          label: "Frameworks",
          value:
            " : React, Next.js, React Native, Expo, Node.js/Express, Tailwind, Framer Motion, GSAP",
        },
        {
          label: "Bases de données",
          value: " : PostgreSQL, Supabase, MySQL, MariaDB, Oracle",
        },
        {
          label: "Outils",
          value:
            " : Git, GitHub, Vercel, Netlify, Playwright, Vitest, Selenium, pandas, Power BI, UML",
        },
        {
          label: "Développement assisté par IA",
          value: " : Claude Code, Claude, Antigravity, MCP, prompt engineering",
        },
        {
          label: "Langues",
          value: " : arabe (langue maternelle), anglais (courant), français (intermédiaire)",
        },
      ],
    },
  ],
} satisfies z.input<typeof Cv>;

export const cv = { en: Cv.parse(en), fr: Cv.parse(fr) } as const;
export type CvLang = keyof typeof cv;
export const CV_LANGS = ["en", "fr"] as const satisfies readonly CvLang[];
export const isCvLang = (v: unknown): v is CvLang => v === "en" || v === "fr";
