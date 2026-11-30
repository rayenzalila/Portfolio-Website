import { SectionShell } from "@/components/sections/SectionShell";
import { STAGES } from "@/lib/stages";

/**
 * The one-page compile journey: 00 source → 05 run.
 * Each stage is an empty shell for now; real sections replace the placeholders one by one.
 */
export default function HomePage() {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-[1320px] px-4 focus-visible:outline-none md:px-10"
    >
      {STAGES.map((stage, i) => (
        <SectionShell
          key={stage.id}
          stage={stage}
          className={i === 0 ? "min-h-[calc(100svh-8rem)]" : "min-h-[70svh] border-t border-line"}
        />
      ))}
    </main>
  );
}
