import { createHash } from "node:crypto";

/**
 * Pure helpers for the 04 — Link `git log --experience` graph. Server-only (node:crypto).
 */

/** Full 40-char SHA-1 of the commit title. Hash the English title so it is stable across locales. */
export function commitHash(title: string): string {
  return createHash("sha1").update(title).digest("hex");
}

/** 7-char short hash, like `git log --oneline`. */
export function shortHash(title: string): string {
  return commitHash(title).slice(0, 7);
}

/** What one lane draws inside one commit row. */
export type LaneCell = {
  /** Line from the top of the row down to the dot's centre. */
  top: boolean;
  /** Line from the dot's centre down to the bottom of the row. */
  bottom: boolean;
  /** "commit" = filled dot; "tip" = hollow ring (branch still running, no commit in this row). */
  dot: "commit" | "tip" | null;
};

export type GraphRow = {
  lanes: LaneCell[];
  /** Index of the farthest lane that forks off `main` in this row (horizontal connector), or null. */
  fork: number | null;
};

/**
 * Lays out the branch graph. `rowLanes[r]` = lane index of row r's commit (rows newest first);
 * lane 0 is `main`.
 * - Every branch forks off main at main's oldest commit (or the last row if main has none),
 *   and runs up to its newest commit. Branches that cover the same period run side by side.
 * - main runs from the first row down; a hollow ring marks its tip when the top row is
 *   another branch's commit (main is still in progress).
 */
export function layoutGraph(rowLanes: number[], laneCount: number): GraphRow[] {
  const n = rowLanes.length;
  const mainCommit = rowLanes.lastIndexOf(0);
  const forkRow = mainCommit === -1 ? n - 1 : mainCommit;

  const spans = Array.from({ length: laneCount }, (_, lane) => {
    if (lane === 0) return { first: 0, last: forkRow };
    const first = rowLanes.indexOf(lane);
    return first === -1 || first > forkRow ? null : { first, last: forkRow };
  });

  return rowLanes.map((commitLane, r) => {
    let fork: number | null = null;
    const lanes = spans.map((span, lane): LaneCell => {
      if (!span || r < span.first || r > span.last) return { top: false, bottom: false, dot: null };
      const forksHere = lane !== 0 && r === forkRow;
      if (forksHere) fork = Math.max(fork ?? 0, lane);
      return {
        top: r > span.first,
        bottom: r < span.last,
        dot: commitLane === lane ? "commit" : lane === 0 && r === 0 ? "tip" : null,
      };
    });
    return { lanes, fork };
  });
}

/** "YYYY" or "YYYY-MM". */
type PartialDate = string;

function parts(d: PartialDate) {
  const [y, m] = d.split("-");
  return { year: Number(y), month: m ? Number(m) : null };
}

/**
 * Date range in git-log style: "Oct 2026 → now", "Aug 2025 → Oct 2025", "2024 → 2027".
 * Both ends always carry their year, even within one year, so ranges read the same as on the
 * CV. Year-only when either end has no month.
 */
export function formatRange(
  start: PartialDate,
  end: PartialDate | null,
  locale: string,
  nowLabel: string,
): string {
  const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const s = parts(start);
  const monthName = (p: { year: number; month: number | null }) =>
    month.format(new Date(Date.UTC(p.year, (p.month ?? 1) - 1, 1)));

  if (end === null) {
    return `${s.month ? `${monthName(s)} ${s.year}` : s.year} → ${nowLabel}`;
  }
  const e = parts(end);
  if (!s.month || !e.month) return `${s.year} → ${e.year}`;
  return `${monthName(s)} ${s.year} → ${monthName(e)} ${e.year}`;
}
