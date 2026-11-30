/**
 * The six compiler stages = the six homepage sections, in order.
 * The rail, the status bar and the section ids all come from this one list.
 */
export const STAGES = [
  { id: "source", index: "00" },
  { id: "lex", index: "01" },
  { id: "parse", index: "02" },
  { id: "compile", index: "03" },
  { id: "link", index: "04" },
  { id: "run", index: "05" },
] as const;

export type StageId = (typeof STAGES)[number]["id"];
export type Stage = (typeof STAGES)[number];
