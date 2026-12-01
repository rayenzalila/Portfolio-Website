import { getLocale, getTranslations } from "next-intl/server";
import { LEX_TOKENS } from "@/data/lexTokens";
import { profile } from "@/data/profile";
import { lexProse } from "@/lib/lexer/prose";
import { STAGES } from "@/lib/stages";
import { SectionShell } from "../SectionShell";
import { LexStage } from "./LexStage";
import { SymbolTable } from "./SymbolTable";

/**
 * 01 · Lex — About. Server component: the bio is lexed here, at build time, and the full
 * prose is server-rendered (readable without JS). <LexStage> adds the token animation.
 */
export async function Lex() {
  const t = await getTranslations("lex");
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const tokens = LEX_TOKENS[locale];
  const paragraphs = lexProse(profile.bio[locale], tokens.words);

  return (
    <SectionShell stage={STAGES[1]}>
      <h2 className="mb-10 font-display text-[clamp(44px,12vw,56px)] leading-[1.05] font-semibold tracking-[-0.01em]">
        {t("title")}
      </h2>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,22.5rem)]">
        <LexStage paragraphs={paragraphs} legend={tokens.legend} />
        <SymbolTable />
      </div>
    </SectionShell>
  );
}
