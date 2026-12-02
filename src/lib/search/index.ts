import { createTranslator } from "next-intl";
import en from "../../../messages/en.json";
import fr from "../../../messages/fr.json";
import { branches, experience } from "@/data/experience";
import { profile } from "@/data/profile";
import { projects, projectsUsing } from "@/data/projects";
import { skills } from "@/data/skills";
import type { AppLocale } from "@/i18n/routing";
import { buildIndex, type SerializedIndex } from "@/lib/bm25";
import { STAGES } from "@/lib/stages";

/**
 * Builds the command palette's search index from the site's own content: the six sections,
 * the projects, each project page's headings, the skills and the experience timeline.
 * Runs at build time (the /api/search/[locale] route is prerendered); the browser downloads
 * the result once, the first time the palette is opened.
 */

export type SearchGroup = "pages" | "projects" | "skills";

export type SearchDoc = {
  id: string;
  group: SearchGroup;
  title: string;
  /** Short muted line next to the title (where it lives). */
  context: string;
  /** Longer text, used for the excerpt under a result when the match is in there. */
  body: string;
  /** Locale-less destination: "/" or "/work/{slug}", plus an optional #hash. */
  href: { pathname: string; hash?: string };
  /** Skill results also select that node in the skills tree. */
  skill?: string;
};

export type SearchPayload = { docs: SearchDoc[]; index: SerializedIndex };

/** Field weights: a match in a title counts 3×, in keywords 2×, in body text 1×. */
export const FIELD_WEIGHTS = { title: 3, keywords: 2, body: 1 } as const;

const MESSAGES = { en, fr } as const;

export function buildSearch(locale: AppLocale): SearchPayload {
  const t = createTranslator({ locale, messages: MESSAGES[locale], namespace: "palette" });
  const tt = createTranslator({ locale, messages: MESSAGES[locale] });
  const fields: { title: string; keywords: string; body: string }[] = [];
  const docs: SearchDoc[] = [];
  const add = (doc: SearchDoc, keywords: string) => {
    docs.push(doc);
    fields.push({ title: doc.title, keywords, body: doc.body });
  };

  /* ── Sections ── */
  const sectionBody: Record<string, string> = {
    source: tt("hero.subtitle"),
    lex: profile.bio[locale].join(" "),
    parse: tt("parse.title"),
    compile: tt("compile.title"),
    link: tt("link.subtitle"),
    run: tt("run.links.label"),
  };
  for (const stage of STAGES) {
    add(
      {
        id: `section:${stage.id}`,
        group: "pages",
        title: t(`sections.${stage.id}.title`),
        context: `// ${stage.index} ${tt(`stages.${stage.id}`)}`,
        body: sectionBody[stage.id],
        href: { pathname: "/", hash: stage.id },
      },
      `${stage.id} ${t(`sections.${stage.id}.keywords`)}`,
    );
  }

  /* ── Projects + their page headings ── */
  const label = (id: string) => {
    for (const d of skills) {
      const tool = d.tools.find((x) => x.id === id);
      if (tool) return locale === "fr" ? (tool.labelFr ?? tool.label) : tool.label;
    }
    return id;
  };
  for (const p of projects) {
    const stack = p.stack.map(label).join(", ");
    const pathname = `/work/${p.slug}`;
    add(
      {
        id: `project:${p.slug}`,
        group: "projects",
        title: p.name,
        context: `${tt(`projects.status.${p.status}`)} · ${p.year}`,
        body: [p.oneLiner[locale], ...p.features[locale], p.role[locale], p.context?.[locale]]
          .filter(Boolean)
          .join(". "),
        href: { pathname },
      },
      `${p.slug} ${stack} ${p.targets.map((x) => tt(`compile.filters.${x}`)).join(" ")}`,
    );

    const headings = {
      features: p.features[locale].join(". "),
      stack,
      links: [p.links.live, p.links.repo].filter(Boolean).join(" ") || p.oneLiner[locale],
    };
    for (const [key, body] of Object.entries(headings)) {
      add(
        {
          id: `heading:${p.slug}:${key}`,
          group: "pages",
          title: `${p.name} › ${t(`headings.${key as keyof typeof headings}`)}`,
          context: `// ${pathname.slice(1)}`,
          body,
          href: { pathname, hash: `${key}-label-${p.slug}` },
        },
        "",
      );
    }
  }

  /* ── Skills ── */
  for (const domain of skills) {
    const domainLabel = locale === "fr" ? (domain.labelFr ?? domain.label) : domain.label;
    for (const tool of domain.tools) {
      const used = projectsUsing(tool.id).map((p) => p.name);
      add(
        {
          id: `skill:${tool.id}`,
          group: "skills",
          title: label(tool.id),
          context: t("skillContext", { domain: domainLabel.toLowerCase() }),
          body: used.length > 0 ? t("usedIn", { projects: used.join(", ") }) : "",
          href: { pathname: "/", hash: "parse" },
          skill: tool.inTree ? tool.id : undefined,
        },
        `${tool.id.replace(/-/g, " ")} ${tool.id} ${domainLabel}`,
      );
    }
  }

  /* ── Experience ── */
  const orgOf = new Map(branches.map((b) => [b.id, b.org]));
  for (const e of experience) {
    const org = orgOf.get(e.branch) ?? e.branch;
    add(
      {
        id: `experience:${e.id}`,
        group: "pages",
        title: t("experienceAt", { role: e.role[locale], org }),
        context: `// 04 ${tt("stages.link")} · ${e.start.slice(0, 4)}`,
        body: [e.scope?.[locale], ...e.diff.map((d) => d.text[locale])].filter(Boolean).join(". "),
        href: { pathname: "/", hash: "link" },
      },
      `${tt(`link.kind.${e.kind}`)} ${e.branch}`,
    );
  }

  const index = buildIndex(
    fields.map((f, i) => ({ id: docs[i].id, fields: f })),
    { locale, fields: FIELD_WEIGHTS },
  );
  return { docs, index };
}
