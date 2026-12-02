import { getTranslations } from "next-intl/server";
import type { ComponentProps } from "react";
import { Magnetic } from "@/components/motion/Magnetic";
import { RequestedPath } from "@/components/sections/fault/RequestedPath";
import { projects } from "@/data/projects";
import { Link } from "@/i18n/navigation";
import { STAGES } from "@/lib/stages";

type Href = ComponentProps<typeof Link>["href"];
type Frame = { fn: string; args: string; at: string; href: Href; note: string };

/** Fake but stable return addresses: one per frame, counting down the stack. */
const addr = (i: number) => `0x${(0x0040_1000 + i * 0x1a4).toString(16).padStart(8, "0")}`;

/**
 * "Segmentation fault (core dumped)": the 404, in the compiler's words. Frame #0 is the bad
 * lookup; every frame below it is a link to a real page, from the project pages down to main().
 * Static (no animation): it's an error page, it should read instantly.
 */
export async function Segfault() {
  const t = await getTranslations();

  // Most recent call first: projects, the CV, then the stages back down to main() = home.
  const frames: Frame[] = [
    ...projects.map((p, i) => ({
      fn: "artifact",
      args: `"${p.slug}"`,
      at: `compile.zl:${12 + i * 7}`,
      href: `/work/${p.slug}`,
      note: t("fault.frames.artifact", { name: p.name }),
    })),
    { fn: "print_cv", args: "", at: "cv.zl:1", href: "/cv", note: t("fault.frames.cv") },
    ...[...STAGES]
      .slice(1)
      .reverse()
      .map((s) => ({
        fn: s.id,
        args: "",
        at: `rayen.zl:${Number(s.index) * 100 + 1}`,
        href: { pathname: "/", hash: s.id },
        note: t(`fault.frames.${s.id}`),
      })),
    { fn: "main", args: "", at: "rayen.zl:1", href: "/", note: t("fault.frames.source") },
  ];

  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-[1320px] px-4 pt-14 pb-24 focus-visible:outline-none md:px-10 md:pt-20"
    >
      <p className="mb-3.5 font-mono text-label leading-6 text-cm">{`// ${t("fault.label")}`}</p>

      <h1 className="font-display text-[clamp(40px,8vw,104px)] leading-[0.95] font-semibold tracking-[-0.03em] text-balance">
        {t("fault.heading")}
        <span className="mt-2 block font-mono text-[clamp(16px,2vw,22px)] font-normal tracking-normal text-muted">
          {t("fault.core")}
        </span>
      </h1>
      <p className="mt-6 max-w-[52ch] text-lg leading-normal text-fg-2">{t("fault.explain")}</p>

      <section
        aria-labelledby="fault-trace"
        className="mt-12 overflow-hidden rounded-[14px] border border-line bg-surface md:mt-16"
      >
        <h2
          id="fault-trace"
          className="border-b border-line bg-surface-2 px-4 py-2.5 font-mono text-xs text-muted sm:px-5"
        >
          {`$ gdb ./rayen core — ${t("fault.trace")}`}
        </h2>
        <ol className="py-2 font-mono text-[13px] leading-6 sm:text-sm">
          <li className="flex flex-wrap gap-x-3 px-4 py-1.5 sm:px-5">
            <span className="w-8 shrink-0 text-signal-fg">#0</span>
            <span className="hidden text-cm sm:inline">{addr(0)}</span>
            <span className="min-w-0 break-all text-signal-fg">
              resolve<span className="text-muted">(</span>
              <span className="text-str">
                <RequestedPath />
              </span>
              <span className="text-muted">)</span>
            </span>
            <span className="hidden text-cm md:inline">at router.zl:404</span>
            <span className="basis-full pl-11 text-cm sm:basis-auto sm:pl-0">{`// ${t("fault.requested")}`}</span>
          </li>
          {frames.map((f, i) => (
            <li key={f.fn + f.args} className="flex flex-wrap gap-x-3 px-4 py-1.5 sm:px-5">
              <span className="w-8 shrink-0 text-cm">#{i + 1}</span>
              <span className="hidden text-cm sm:inline">{addr(i + 1)}</span>
              <Link
                href={f.href}
                prefetch={typeof f.href === "string" && f.href.startsWith("/work/")}
                className="rz-link text-fn hocus:text-fg"
              >
                {f.fn}
                <span className="text-muted">(</span>
                {f.args && <span className="text-str">{f.args}</span>}
                <span className="text-muted">)</span>
              </Link>
              <span className="hidden text-cm md:inline">at {f.at}</span>
              <span className="basis-full pl-11 text-cm sm:basis-auto sm:pl-0">
                {`// ${f.note}`}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10">
        <Magnetic>
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-[10px] bg-signal px-[22px] py-[15px] font-mono text-[15px] font-medium text-on-signal transition-[opacity,scale] duration-150 active:scale-[0.97] hocus:opacity-90"
          >
            <span aria-hidden="true">↻</span>
            {t("fault.cta")}
          </Link>
        </Magnetic>
      </div>
    </main>
  );
}
