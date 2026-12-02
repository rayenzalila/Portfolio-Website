import type { GraphRow } from "@/lib/gitlog";

export type LaneColor = "str" | "fn" | "kw" | "num";

/** One commit row, fully resolved for the current locale on the server. */
export type CommitView = {
  id: string;
  hash: string;
  fullHash: string;
  range: string;
  role: string;
  org: string;
  scope?: string;
  branch: string;
  color: LaneColor;
  /** Badges after the title: HEAD, main, tag: … */
  badges: { kind: "head" | "branch" | "tag"; label: string }[];
  diff: { op: "+" | "~"; text: string }[];
  /** "work · part-time", "leadership · local conference" … */
  typeLine: string;
  graph: GraphRow;
};
