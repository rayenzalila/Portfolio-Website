import { z } from "zod";

/**
 * Skills tree for the 02 — Parse section (root → domains → tools).
 *
 * Every technology mentioned anywhere on the site lives here, with a stable `id`.
 * Projects reference these ids in their `stack`, so the "used in" panel is derived
 * from data, never hand-maintained. `inTree: false` keeps a tool out of the drawn
 * tree (to match the mockup) while still letting projects reference it.
 */

export const ToolSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "kebab-case id"),
  label: z.string().min(1),
  /** French label, only when it differs from `label`. */
  labelFr: z.string().min(1).optional(),
  inTree: z.boolean().default(true),
});

export const DomainSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  label: z.string().min(1),
  labelFr: z.string().min(1).optional(),
  tools: z.array(ToolSchema).min(1),
});

export const SkillsSchema = z
  .array(DomainSchema)
  .min(1)
  .superRefine((domains, ctx) => {
    const seen = new Set<string>();
    for (const tool of domains.flatMap((d) => d.tools)) {
      if (seen.has(tool.id)) {
        ctx.addIssue({ code: "custom", message: `Duplicate tool id: ${tool.id}` });
      }
      seen.add(tool.id);
    }
  });

export type Tool = z.infer<typeof ToolSchema>;
export type Domain = z.infer<typeof DomainSchema>;

export const skills = SkillsSchema.parse([
  {
    id: "frontend",
    label: "Frontend",
    tools: [
      { id: "react", label: "React" },
      { id: "nextjs", label: "Next.js" },
      { id: "typescript", label: "TypeScript" },
      { id: "tailwind", label: "Tailwind" },
      { id: "vite", label: "Vite", inTree: false },
      { id: "javascript", label: "JavaScript", inTree: false },
      { id: "html", label: "HTML", inTree: false },
      { id: "css", label: "CSS", inTree: false },
    ],
  },
  {
    id: "mobile",
    label: "Mobile",
    tools: [
      { id: "react-native", label: "React Native" },
      { id: "expo", label: "Expo" },
    ],
  },
  {
    id: "backend",
    label: "Backend",
    tools: [
      { id: "express", label: "Node / Express" },
      { id: "supabase", label: "Supabase" },
      { id: "php", label: "PHP" },
      { id: "google-oauth", label: "Google OAuth", inTree: false },
    ],
  },
  {
    id: "data",
    label: "Data",
    labelFr: "Données",
    tools: [
      { id: "postgresql", label: "PostgreSQL" },
      { id: "mysql", label: "MySQL" },
      // Oracle DBA practicals (coursework). Not used in any listed project.
      { id: "oracle", label: "Oracle" },
      { id: "power-bi", label: "Power BI" },
      { id: "mariadb", label: "MariaDB", inTree: false },
      { id: "sql", label: "SQL", inTree: false },
    ],
  },
  {
    id: "quality",
    label: "Quality",
    labelFr: "Qualité",
    tools: [
      // ISTQB syllabus, coursework only (not a certification).
      { id: "software-testing", label: "Software testing", labelFr: "Tests logiciels" },
      { id: "selenium", label: "Selenium" },
      { id: "uml", label: "UML" },
    ],
  },
  {
    id: "scripting",
    label: "Scripting",
    tools: [
      { id: "python", label: "Python" },
      { id: "pandas", label: "pandas" },
    ],
  },
]);

/** Flat lookup: tool id → tool. */
export const toolsById: ReadonlyMap<string, Tool> = new Map(
  skills.flatMap((d) => d.tools.map((t) => [t.id, t] as const)),
);
