import { z } from "zod";

/**
 * Timeline for the 04 — Link section (`git log --experience`).
 * Commit hashes are derived from `id` at render time, so they are not stored here.
 * Branch lanes are computed from overlapping date ranges at render time:
 * roles that ran at the same time land on parallel branches.
 */

/** "YYYY-MM", or "YYYY" when only the year is known. */
const PartialDate = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, "Use YYYY-MM or YYYY");

export const ExperienceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(["work", "leadership", "education"]),
  role: z.string().min(1),
  org: z.string().min(1),
  /** Optional qualifier shown after the org, e.g. "local conference". */
  scope: z.string().optional(),
  start: PartialDate,
  /** null = present. */
  end: PartialDate.nullable(),
  /** true if `end` is an expected date (e.g. graduation). */
  endExpected: z.boolean().default(false),
  partTime: z.boolean().default(false),
  /** Rendered as diff lines: "+" added, "~" changed/fixed. */
  diff: z.array(z.object({ op: z.enum(["+", "~"]), text: z.string().min(1) })),
  /** Optional git tag shown on the commit, e.g. "v1.0-shipped". */
  tag: z.string().optional(),
});

export type Experience = z.infer<typeof ExperienceSchema>;

/** Newest first, like `git log`. */
export const experience = z.array(ExperienceSchema).parse([
  {
    id: "freeness-bdm",
    kind: "work",
    role: "Business Development Manager",
    org: "Freeness.tn",
    start: "2026-10",
    end: null,
    partTime: true,
    diff: [{ op: "+", text: "part-time, alongside final year" }],
  },
  {
    id: "freeness-intern",
    kind: "work",
    role: "Frontend Development Intern",
    org: "Freeness.tn",
    start: "2026-06",
    end: "2026-09",
    diff: [
      { op: "+", text: "built the Android/iOS app: onboarding, community, CV builder" },
      { op: "+", text: "redesigned web community and onboarding" },
      { op: "~", text: "fixed Netlify deploy previews in a monorepo" },
    ],
    tag: "v1.0-shipped",
  },
  {
    id: "aiesec-igv-tl",
    kind: "leadership",
    role: "Team Leader, incoming Global Volunteer",
    org: "AIESEC Hadrumet",
    start: "2026-01",
    end: "2026-12",
    diff: [{ op: "+", text: "led a team of 5 for a full term" }],
  },
  {
    id: "aiesec-ocp",
    kind: "leadership",
    role: "Organizing Committee President",
    org: "AIESEC Hadrumet",
    scope: "local conference",
    start: "2025-12",
    end: "2026-02",
    diff: [
      {
        op: "+",
        text: "led the whole organizing committee: 15 people across departments, with their department VPs",
      },
    ],
  },
  {
    id: "aiesec-ocvp-marketing",
    kind: "leadership",
    role: "OCVP Marketing",
    org: "AIESEC Hadrumet",
    scope: "local conference",
    start: "2025-08",
    end: "2025-10",
    diff: [{ op: "+", text: "led a marketing team of 3" }],
  },
  {
    id: "eps-licence",
    kind: "education",
    role: "Licence en Génie Logiciel",
    org: "École Polytechnique de Sousse",
    start: "2024",
    end: "2027-06",
    endExpected: true,
    diff: [],
  },
]);
