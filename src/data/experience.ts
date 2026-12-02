import { z } from "zod";

/**
 * Timeline for the 04 — Link section (`git log --experience`).
 * - Commit hashes are derived from the English title ("role @ org") at render time.
 * - Branches: education is `main`; every other organization gets its own branch (lane),
 *   all drawn with the same weight. Roles are commits on their organization's branch.
 */

/** "YYYY-MM", or "YYYY" when only the year is known. */
const PartialDate = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, "Use YYYY-MM or YYYY");

/** A string in both site languages. */
const Localized = z.object({ en: z.string().min(1), fr: z.string().min(1) });

export const BranchSchema = z.object({
  /** Git branch name shown in the graph, e.g. "freeness". */
  id: z.string().regex(/^[a-z0-9-]+$/),
  org: z.string().min(1),
  /** Syntax colour of the lane (meaning: which branch). */
  color: z.enum(["str", "fn", "kw", "num"]),
});

export const ExperienceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(["work", "leadership", "education"]),
  /** Branch id from `branches`. */
  branch: z.string(),
  role: Localized,
  /** Optional qualifier shown after the org, e.g. "local conference". */
  scope: Localized.optional(),
  start: PartialDate,
  /** null = present. */
  end: PartialDate.nullable(),
  /** true if `end` is an expected date (e.g. graduation). */
  endExpected: z.boolean().default(false),
  partTime: z.boolean().default(false),
  /** Diff lines: "+" added / achieved, "~" changed / learned. The first one is the subject. */
  diff: z.array(z.object({ op: z.enum(["+", "~"]), text: Localized })),
  /** Optional git tag (milestone) shown on the commit. */
  tag: z.string().optional(),
});

export type Branch = z.infer<typeof BranchSchema>;
export type Experience = z.infer<typeof ExperienceSchema>;

/** Lane order, left to right. `main` (education) first, like the mockup. */
export const branches = z.array(BranchSchema).parse([
  { id: "main", org: "École Polytechnique de Sousse", color: "str" },
  { id: "freeness", org: "Freeness.tn", color: "fn" },
  { id: "aiesec", org: "AIESEC Hadrumet", color: "kw" },
]);

/** Newest first, like `git log`. */
export const experience = z
  .array(ExperienceSchema)
  .superRefine((items, ctx) => {
    const ids = new Set(branches.map((b) => b.id));
    for (const e of items) {
      if (!ids.has(e.branch)) {
        ctx.addIssue({ code: "custom", message: `${e.id}: unknown branch "${e.branch}"` });
      }
    }
  })
  .parse([
    {
      id: "freeness-bdm",
      kind: "work",
      branch: "freeness",
      role: { en: "Business Development Manager", fr: "Business Development Manager" },
      start: "2026-10",
      end: null,
      partTime: true,
      diff: [
        {
          op: "+",
          text: {
            en: "part-time, alongside final year",
            fr: "à temps partiel, en parallèle de la dernière année",
          },
        },
        {
          op: "~",
          text: {
            en: "moved from building the product to growing it, same company",
            fr: "passé du développement du produit à sa croissance, dans la même entreprise",
          },
        },
        // TODO(rayen): one concrete result as BDM (partners signed, clients, pipeline…)?
      ],
    },
    {
      id: "freeness-intern",
      kind: "work",
      branch: "freeness",
      role: { en: "Frontend Development Intern", fr: "Stagiaire en développement frontend" },
      start: "2026-06",
      end: "2026-09",
      diff: [
        {
          op: "+",
          text: {
            en: "built the Android/iOS app: onboarding, community, CV builder",
            fr: "développé l'app Android/iOS : onboarding, communauté, CV builder",
          },
        },
        {
          op: "+",
          text: {
            en: "redesigned web community and onboarding",
            fr: "refonte de la communauté et de l'onboarding web",
          },
        },
        {
          op: "~",
          text: {
            en: "fixed Netlify deploy previews in a monorepo",
            fr: "réparé les deploy previews Netlify dans un monorepo",
          },
        },
      ],
      tag: "v1.0-mobile-app-shipped",
    },
    {
      id: "aiesec-igv-tl",
      kind: "leadership",
      branch: "aiesec",
      role: {
        en: "Team Leader, incoming Global Volunteer",
        fr: "Team Leader, incoming Global Volunteer",
      },
      start: "2026-01",
      end: "2026-12",
      diff: [
        {
          op: "+",
          text: {
            en: "led a team of 5 for a full term",
            fr: "dirigé une équipe de 5 sur un mandat complet",
          },
        },
        {
          op: "+",
          // TODO(rayen): confirm this is the role where you automated recruitment, and with what tools.
          text: {
            en: "automated parts of the recruitment process",
            fr: "automatisé une partie du processus de recrutement",
          },
        },
      ],
    },
    {
      id: "aiesec-ocp",
      kind: "leadership",
      branch: "aiesec",
      role: { en: "Organizing Committee President", fr: "Président du comité d'organisation" },
      scope: { en: "local conference", fr: "conférence locale" },
      start: "2025-12",
      end: "2026-02",
      diff: [
        {
          op: "+",
          text: {
            en: "led an organizing committee of 15 across departments",
            fr: "dirigé un comité d'organisation de 15 personnes, tous pôles confondus",
          },
        },
        {
          op: "~",
          text: {
            en: "coordinated the work through the department VPs",
            fr: "coordonné le travail avec les VP de chaque pôle",
          },
        },
      ],
      // TODO(rayen): confirm the conference took place as planned (milestone tag).
      tag: "conference-delivered",
    },
    {
      id: "aiesec-ocvp-marketing",
      kind: "leadership",
      branch: "aiesec",
      role: { en: "OCVP Marketing", fr: "OCVP Marketing" },
      scope: { en: "local conference", fr: "conférence locale" },
      start: "2025-08",
      end: "2025-10",
      diff: [
        { op: "+", text: { en: "led a team of 3", fr: "dirigé une équipe de 3" } },
        // TODO(rayen): one more line (what the team delivered, in numbers)?
      ],
    },
    {
      id: "eps-licence",
      kind: "education",
      branch: "main",
      role: { en: "Licence en Génie Logiciel", fr: "Licence en Génie Logiciel" },
      start: "2024",
      end: "2027-06",
      endExpected: true,
      diff: [
        {
          op: "~",
          text: { en: "3rd year, graduating in 2027", fr: "en 3e année, diplôme en 2027" },
        },
      ],
    },
  ]);
