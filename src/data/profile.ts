import { z } from "zod";

/**
 * Identity and contact data used by the hero (rayen.zl), 01 — Lex (bio + symbol_table),
 * 05 — Run (contact column), the status bar and SEO metadata.
 * Phone number is intentionally absent: it only appears in the CV.
 */

export const ProfileSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  age: z.number().int().positive(),
  location: z.object({
    city: z.string(),
    country: z.string(),
    countryCode: z.string().length(2),
    /** IANA zone for the status-bar clock. */
    timezone: z.string(),
  }),
  headline: z.string().min(1),
  /** Hero subtitle under the name. The translated copy lives in messages/ (hero.subtitle). */
  tagline: z.string().min(1),
  /** `builds:` line of rayen.zl — what I ship. Code values, not translated. */
  builds: z
    .array(z.string().regex(/^[a-z]+$/))
    .min(1)
    .max(4),
  /** `stack:` line of rayen.zl — must be valid zl identifiers (the lexer reads them). */
  stack: z
    .array(z.string().regex(/^[A-Za-z][A-Za-z0-9]*$/))
    .min(1)
    .max(6),
  status: z.string().min(1),
  /** Short intro paragraphs for 01 — Lex, per locale. Tokenized at build time (lib/lexer/prose). */
  bio: z.object({
    en: z.array(z.string().min(1)).min(1).max(3),
    fr: z.array(z.string().min(1)).min(1).max(3),
  }),
  education: z.object({
    degree: z.string(),
    school: z.string(),
    graduationYear: z.number().int(),
  }),
  /** Spoken languages. `code` is ISO 639-1; labels are translated in messages/ (lex.languages). */
  languages: z.array(
    z.object({
      code: z.enum(["ar", "en", "fr"]),
      level: z.enum(["native", "fluent", "intermediate", "basic"]),
    }),
  ),
  contact: z.object({
    email: z.string().email(),
    linkedin: z.string().url(),
    github: z.string().url(),
  }),
  cv: z.object({
    en: z.string().startsWith("/"),
    fr: z.string().startsWith("/"),
    /** Flip to true once the PDFs exist in /public/cv/. Hides the download links until then. */
    available: z.boolean(),
  }),
  /** Optional portrait for the About section. null = no photo. */
  photo: z.object({ src: z.string().startsWith("/"), alt: z.string() }).nullable(),
});

export type Profile = z.infer<typeof ProfileSchema>;

export const profile = ProfileSchema.parse({
  firstName: "Rayen",
  lastName: "Zalila",
  age: 21,
  location: {
    city: "Sousse",
    country: "Tunisia",
    countryCode: "TN",
    timezone: "Africa/Tunis",
  },
  headline: "Software engineer · web & mobile",
  tagline: "Software engineer — I build products end-to-end, from database to pixel.",
  builds: ["web", "mobile", "data"],
  stack: ["React", "Next", "TypeScript", "Node", "PostgreSQL"],
  status: "open to opportunities",
  bio: {
    en: [
      "I'm Rayen, 21, a third-year Software Engineering student at École Polytechnique de Sousse, graduating in 2027.",
      "I like owning a product end to end — database, API, interface — and turning a vague need into something reliable people actually use. I built the Freeness mobile app for Android and iOS, and I'm building my own product, Unilane, from schema to UI.",
      "Next: more full-stack products, and a master's in Europe.",
    ],
    fr: [
      "Je suis Rayen, 21 ans, étudiant en troisième année de Génie Logiciel à l'École Polytechnique de Sousse, diplôme prévu en 2027.",
      "J'aime porter un produit de bout en bout — base de données, API, interface — et transformer un besoin flou en quelque chose de fiable, que les gens utilisent vraiment. J'ai développé l'application mobile Freeness pour Android et iOS, et je construis mon propre produit, Unilane, du schéma à l'interface.",
      "La suite : d'autres produits full-stack, et un master en Europe.",
    ],
  },
  education: {
    degree: "Licence en Génie Logiciel",
    school: "École Polytechnique de Sousse",
    graduationYear: 2027,
  },
  languages: [
    // Ordered by level: shown in this order in the symbol table.
    { code: "ar", level: "native" },
    { code: "en", level: "fluent" },
    { code: "fr", level: "intermediate" },
  ],
  contact: {
    email: "rayenzalila@gmail.com",
    linkedin: "https://www.linkedin.com/in/rayen-zalila/",
    github: "https://github.com/rayenzalila",
  },
  cv: {
    en: "/cv/rayen-zalila-cv-en.pdf",
    fr: "/cv/rayen-zalila-cv-fr.pdf",
    // TODO(rayen): add rayen-zalila-cv-en.pdf and rayen-zalila-cv-fr.pdf to public/cv/, then set to true.
    available: false,
  },
  // TODO(rayen): optional. Add a photo later if you want one in the About section.
  photo: null,
});
