import { Hero } from "@/components/sections/hero/Hero";
import { SectionShell } from "@/components/sections/SectionShell";
import { StageDivider } from "@/components/sections/StageDivider";
import { STAGES } from "@/lib/stages";

/**
 * The one-page compile journey: 00 source → 05 run.
 * Stages without content yet render an empty shell; real sections replace them one by one.
 */
export default function HomePage() {
  const [, ...rest] = STAGES;

  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-[1320px] px-4 focus-visible:outline-none md:px-10"
    >
      <Hero />
      <StageDivider from="source" to="lex" />
      {rest.map((stage, i) => (
        <SectionShell
          key={stage.id}
          stage={stage}
          // 01 — lex follows the divider (mockup): no top border on it.
          className={i === 0 ? "min-h-[70svh]" : "min-h-[70svh] border-t border-line"}
        />
      ))}
    </main>
  );
}
