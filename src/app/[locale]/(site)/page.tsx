import { Compile } from "@/components/sections/compile/Compile";
import { Hero } from "@/components/sections/hero/Hero";
import { Lex } from "@/components/sections/lex/Lex";
import { Link } from "@/components/sections/link/Link";
import { Parse } from "@/components/sections/parse/Parse";
import { Run } from "@/components/sections/run/Run";
import { StageDivider } from "@/components/sections/StageDivider";

/**
 * The one-page compile journey: 00 source → 05 run.
 */
export default function HomePage() {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-[1320px] px-4 focus-visible:outline-none md:px-10"
    >
      <Hero />
      <StageDivider from="source" to="lex" />
      {/* 01 — lex follows the divider (mockup): no top border on it. */}
      <Lex />
      <Parse />
      <Compile />
      <Link />
      <Run />
    </main>
  );
}
