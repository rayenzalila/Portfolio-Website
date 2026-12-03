/**
 * Stack tag colours, client-safe (no data import): lib/stack maps tools to these tokens from
 * skills.ts on the server; client components only need the class names.
 */
export type StackToken = "fn" | "kw" | "str" | "num" | "cm";

export const TOKEN_CLASS: Record<StackToken, string> = {
  fn: "text-fn",
  kw: "text-kw",
  str: "text-str",
  num: "text-num",
  cm: "text-cm",
};
