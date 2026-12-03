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

/** A run of text, optionally a link (rendered like the PDF's \href, i.e. not underlined). */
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
const LINKS = [
  { text: "rayenzalila@gmail.com", href: "mailto:rayenzalila@gmail.com" },
  { text: "rayenzalila.vercel.app", href: "https://rayenzalila.vercel.app" },
  { text: "linkedin.com/in/rayen-zalila", href: "https://www.linkedin.com/in/rayen-zalila/" },
  { text: "github.com/rayenzalila", href: "https://github.com/rayenzalila" },
];
const FREENESS = { text: "Freeness.tn", href: "https://freeness.tn" };
const PORTFOLIO_URL = "https://rayenzalila.vercel.app";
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
            "Built the Android & iOS app with React Native, Expo and TypeScript: 6-screen onboarding, community feed, profiles",
            "Rebuilt the web community feed (React, Vite, Tailwind, Framer Motion) with live Supabase profile data",
            "Built a 6-step web onboarding wizard on Supabase RPCs and redesigned the CV Builder interface",
            "Fixed Android UI parity issues and failing Netlify deploy previews in a monorepo",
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
          stack: STACK.unilane,
          date: "2026 – Present",
          bullets: [
            "Study-abroad platform for Tunisian students: a personal roadmap from local documents to visa, with deadlines",
            "University & scholarship catalogue with profile-based matching and per-university document checklists",
            "Express + PostgreSQL (Neon) backend with row-level security and Google sign-in; FR/AR/EN interface",
          ],
        },
        {
          name: "Developer Portfolio",
          href: PORTFOLIO_URL,
          stack: STACK.portfolio,
          date: "Dec. 2026",
          bullets: [
            "Bilingual (EN/FR) compiler-themed portfolio with a hand-written lexer and a custom BM25 search engine",
            "Built a contact form with a Server Action, zod validation, rate limiting and transactional emails via Resend",
            "Lighthouse 100 in Accessibility, Best Practices and SEO; Vitest + Playwright tests; deployed on Vercel",
          ],
        },
        {
          name: "Vitanova",
          stack: STACK.vitanova,
          date: "2025",
          bullets: [
            "Solo-built French e-commerce site for a supplements brand (client): catalogue, cart, checkout, accounts",
            "Built an admin panel to manage products and orders on a MySQL database, without frameworks",
          ],
        },
        {
          name: "Sales Data Warehouse & BI Dashboard",
          stack: STACK.bi,
          date: "2025 – 2026",
          bullets: [
            "Python ETL pipeline into a star schema warehouse (1 fact, 4 dimensions) with 5,000+ transactions",
            "Designed an interactive Power BI dashboard analysing sales, profit, regional performance and seasonality",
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
            {
              text: "Développé l’application mobile Android/iOS (React Native, Expo, TypeScript) : onboarding, fil communautaire, profils",
              tight: true,
            },
            "Refondu le fil communautaire web (React, Vite, Tailwind, Framer Motion) avec des profils Supabase",
            "Développé un onboarding web en 6 étapes basé sur des RPC Supabase et refondu l’interface du CV Builder",
            "Corrigé les écarts d’interface sur Android et les échecs des déploiements de prévisualisation Netlify (monorepo)",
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
          stack: STACK.unilane,
          date: "2026 – Aujourd’hui",
          bullets: [
            "Plateforme d’accompagnement aux études à l’étranger : feuille de route personnalisée, des documents au visa",
            "Catalogue d’universités et de bourses avec recommandations selon le profil et documents requis par université",
            "Backend Express + PostgreSQL (Neon) avec Row-Level Security et connexion Google ; interface FR/AR/EN",
          ],
        },
        {
          name: "Portfolio développeur",
          href: PORTFOLIO_URL,
          stack: STACK.portfolio,
          date: "Déc. 2026",
          bullets: [
            "Portfolio bilingue (EN/FR) sur le thème d’un compilateur, avec analyseur lexical et moteur de recherche BM25 maison",
            "Formulaire de contact : Server Action, validation zod, limitation de débit et e-mails via Resend",
            {
              text: "Score Lighthouse de 100 en accessibilité, bonnes pratiques et SEO ; tests Vitest + Playwright ; déployé sur Vercel",
              tight: true,
            },
          ],
        },
        {
          name: "Vitanova",
          stack: STACK.vitanova,
          date: "2025",
          bullets: [
            "Site e-commerce en français pour une marque de compléments naturels, réalisé seul pour un client",
            "Catalogue, panier, commande, comptes utilisateurs et back-office de gestion sur MySQL, sans framework",
          ],
        },
        {
          name: "Entrepôt de données et tableau de bord BI",
          stack: STACK.bi,
          date: "2025 – 2026",
          bullets: [
            "Pipeline ETL en Python vers un entrepôt en étoile (1 table de faits, 4 dimensions), 5 000+ transactions",
            "Tableau de bord Power BI interactif : ventes, profit, performance régionale et saisonnalité",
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
