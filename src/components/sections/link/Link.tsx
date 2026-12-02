import { getLocale, getTranslations } from "next-intl/server";
import { branches, experience } from "@/data/experience";
import { commitHash, formatRange, layoutGraph } from "@/lib/gitlog";
import { STAGES } from "@/lib/stages";
import { SectionShell } from "../SectionShell";
import { GitLog } from "./GitLog";
import type { CommitView } from "./types";

/**
 * 04 · Link — experience and leadership as `git log --graph`. Server component: hashes, the
 * lane layout and every string are computed here, so the log is readable without JS.
 * <GitLog> adds the draw-down sequence and the expand animation.
 */
export async function Link() {
  const t = await getTranslations("link");
  const locale = (await getLocale()) === "fr" ? "fr" : "en";

  const laneOf = new Map(branches.map((b, i) => [b.id, i]));
  const graph = layoutGraph(
    experience.map((e) => laneOf.get(e.branch)!),
    branches.length,
  );

  const commits: CommitView[] = experience.map((e, i) => {
    const branch = branches[laneOf.get(e.branch)!]!;
    const sha = commitHash(`${e.role.en} @ ${branch.org}`);
    const badges: CommitView["badges"] = [];
    if (i === 0) badges.push({ kind: "head", label: "HEAD" });
    if (e.branch === "main") badges.push({ kind: "branch", label: "main" });
    if (e.tag) badges.push({ kind: "tag", label: `tag: ${e.tag}` });

    const type = [
      t(`kind.${e.kind}`),
      e.scope?.[locale],
      e.kind === "education" ? null : e.partTime ? t("partTime") : t("fullTime"),
      e.endExpected ? t("expected") : null,
    ].filter(Boolean);

    return {
      id: e.id,
      hash: sha.slice(0, 7),
      fullHash: sha,
      range: formatRange(e.start, e.end, locale, t("now")),
      role: e.role[locale],
      org: branch.org,
      scope: e.scope?.[locale],
      branch: branch.id,
      color: branch.color,
      badges,
      diff: e.diff.map((d) => ({ op: d.op, text: d.text[locale] })),
      typeLine: type.join(" · "),
      graph: graph[i]!,
    };
  });

  return (
    <SectionShell stage={STAGES[4]} className="border-t border-line">
      <h2 className="mb-3 font-display text-[clamp(36px,9vw,56px)] leading-[1.05] font-semibold tracking-[-0.01em]">
        {t("title")}
      </h2>
      <p className="mb-11 text-base text-muted">
        <span className="hidden md:inline">{t("subtitle")}</span>
        <span className="md:hidden">{t("subtitleTouch")}</span>
      </p>
      <GitLog commits={commits} colors={branches.map((b) => b.color)} />
    </SectionShell>
  );
}
