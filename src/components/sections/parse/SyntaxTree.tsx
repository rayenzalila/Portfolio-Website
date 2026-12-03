"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useMotionEnabled } from "@/components/motion/MotionProvider";
import { useArmed } from "@/components/motion/useArmed";
import { Link } from "@/i18n/navigation";
import { FONT, TYPE_LABEL, pathToRoot, textW, type Ast, type AstNode } from "@/lib/ast/shared";
import { navigate, type NavKey } from "@/lib/ast/navigate";
import { cn } from "@/lib/cn";
import { onSkillRequest } from "@/lib/skillSelection";
import { projectHref, type ProjectRef } from "./types";

gsap.registerPlugin(ScrollTrigger);

const NAV_KEYS = new Set<string>([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
]);
const DEPTH = { program: 0, domain: 1, tool: 2 } as const;

/** Text of a program/domain box: small-caps node type, then the label. */
function NodeText({ node }: { node: AstNode }) {
  const baseline = node.h / 2 + 4;
  if (node.kind === "tool") {
    return (
      <text x={0} y={baseline} textAnchor="middle" fontSize={FONT.label} className="fill-current">
        {node.label}
      </text>
    );
  }
  const type = TYPE_LABEL[node.kind];
  const total = textW(type, FONT.type) + 6 + textW(node.label, FONT.label);
  return (
    <text x={-total / 2} y={baseline} fontSize={FONT.label}>
      <tspan fontSize={FONT.type} letterSpacing={0.4} className="fill-cm">
        {type}
      </tspan>
      {/* A real space (then dx makes up the rest of the 6px gap), so the text reads
          "MODULE Frontend", not "MODULEFrontend", to screen readers and voice control. */}
      <tspan dx={6 - textW(" ", FONT.label)} className="fill-current">
        {` ${node.label}`}
      </tspan>
    </text>
  );
}

/**
 * The skills AST, drawn in SVG from coordinates computed on the server (lib/ast).
 * Hover/focus a tool → its path to the root lights up and the panel lists the projects using
 * it. Hover/focus a domain → the rest of the tree dims. Arrow keys move a roving focus
 * (one Tab stop), Enter jumps into the panel, Esc comes back.
 * Plays a top-down "parse" once per page load: root, edges drawing, nodes level by level.
 */
export function SyntaxTree({
  ast,
  refs,
  initialTool,
}: {
  ast: Ast;
  refs: Record<string, ProjectRef>;
  initialTool: string;
}) {
  const t = useTranslations("parse");
  const enabled = useMotionEnabled();
  const svgRef = useRef<SVGSVGElement>(null);
  const armed = useArmed(svgRef);
  const panelRef = useRef<HTMLElement>(null);
  const nodeRefs = useRef(new Map<string, SVGGElement>());
  const playedRef = useRef(false);

  const [active, setActive] = useState(initialTool);
  const [focusId, setFocusId] = useState(initialTool);
  const [dimDomain, setDimDomain] = useState<string | null>(null);

  const byId = useMemo(() => new Map(ast.nodes.map((n) => [n.id, n])), [ast]);
  const path = useMemo(() => new Set(pathToRoot(ast, active)), [ast, active]);
  const activeNode = byId.get(active)!;
  const activeDomain = byId.get(activeNode.parentId!)!;

  const isDimmed = (n: AstNode) =>
    dimDomain !== null && n.kind !== "program" && n.id !== dimDomain && n.parentId !== dimDomain;
  const edgeDimmed = (from: string, to: string) =>
    dimDomain !== null && to !== dimDomain && from !== dimDomain;

  /* ── Parse animation (once per page load; motion off or a #hash URL → final state) ── */
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!enabled || !armed || !svg || playedRef.current || window.location.hash.length > 1) return;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(svg);
      const nodes = (d: number) => q<SVGGElement>(`[data-node][data-depth="${d}"]`);
      const edges = (d: number) => q<SVGPathElement>(`[data-edge][data-depth="${d}"]`);
      const tools = nodes(2);
      const rows = Math.max(...tools.map((el) => Number(el.dataset.row))) + 1;
      const pop = { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" };

      gsap.set([...nodes(0), ...nodes(1), ...tools], {
        opacity: 0,
        scale: 0.6,
        transformOrigin: "50% 50%",
      });
      gsap.set([...edges(1), ...edges(2)], { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.set(q("[data-path]"), { opacity: 0 });

      const tl = gsap.timeline({ paused: true, onComplete: () => void (playedRef.current = true) });
      tl.to(nodes(0), pop)
        .to(edges(1), { strokeDashoffset: 0, duration: 0.45, ease: "power2.inOut" }, "-=0.1")
        .to(nodes(1), { ...pop, stagger: 0.04 }, "-=0.15");

      // Tools: each row's edges grow down the column, and the row pops as the line reaches it.
      const start = tl.duration() - 0.05;
      const step = 0.11;
      for (let r = 0; r < rows; r++) {
        const inRow = (el: HTMLElement | SVGElement) => Number(el.dataset.row) === r;
        tl.to(
          edges(2).filter(inRow),
          { strokeDashoffset: 0, duration: step * (r + 1), ease: "none" },
          start,
        );
        tl.to(tools.filter(inRow), pop, start + step * (r + 1) - 0.04);
      }
      tl.to(q("[data-path]"), { opacity: 1, duration: 0.3 });

      ScrollTrigger.create({
        trigger: svg,
        start: "top 75%",
        once: true,
        onEnter: () => tl.play(),
      });
    }, svg);

    return () => ctx.revert();
  }, [enabled, armed]);

  /* ── Interaction ── */
  const focusNode = (id: string | null) => id && nodeRefs.current.get(id)?.focus();

  const openPanel = (id: string) => {
    setActive(id);
    requestAnimationFrame(() => {
      const panel = panelRef.current;
      (panel?.querySelector<HTMLElement>("a") ?? panel)?.focus();
    });
  };

  const onTreeKey = (e: KeyboardEvent<SVGSVGElement>) => {
    // The focused node itself, not state: fast key repeats can outrun a re-render.
    const id = (e.target as Element).closest<SVGGElement>("[data-node]")?.dataset.id;
    const node = id ? byId.get(id) : undefined;
    if (!node) return;
    if (NAV_KEYS.has(e.key)) {
      e.preventDefault();
      focusNode(navigate(ast, node.id, e.key as NavKey));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (node.kind === "tool") openPanel(node.id);
      else focusNode(ast.nodes.find((n) => n.parentId === node.id)?.id ?? null);
    }
  };

  const onPanelKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      focusNode(active);
    }
  };

  /* Command palette: a skill picked from search selects its node here, and opens its row in
     the small-screen explorer (same section, mounted below 1024px). */
  useEffect(
    () =>
      onSkillRequest((id) => {
        if (!byId.has(id)) return;
        setActive(id);
        setFocusId(id);
        document
          .querySelectorAll<HTMLDetailsElement>(`details[data-tool="${CSS.escape(id)}"]`)
          .forEach((d) => (d.open = true));
      }),
    [byId],
  );

  const pathEdges = ast.edges.filter((e) => path.has(e.from) && path.has(e.to));

  return (
    <div className="flex flex-wrap items-start gap-8">
      <div className="min-w-0 flex-[999_1_640px]">
        <svg
          ref={svgRef}
          viewBox={`-4 -4 ${ast.width + 8} ${ast.height + 8}`}
          className="block h-auto w-full overflow-visible font-mono select-none"
          role="tree"
          aria-label={t("treeLabel")}
          onKeyDown={onTreeKey}
        >
          <g fill="none" strokeWidth={1}>
            {ast.edges.map((e) => (
              <path
                key={e.id}
                d={e.d}
                pathLength={1}
                vectorEffect="non-scaling-stroke"
                data-edge
                data-depth={e.depth}
                data-row={byId.get(e.to)!.index}
                className={cn(
                  "stroke-line transition-opacity duration-200",
                  edgeDimmed(e.from, e.to) && "opacity-30",
                )}
              />
            ))}
          </g>
          {/* Highlighted path to the root, drawn over the base edges. */}
          <g
            className={cn(
              "transition-opacity duration-200",
              dimDomain !== null && !path.has(dimDomain) && "opacity-25",
            )}
          >
            <g data-path fill="none" strokeWidth={1}>
              {pathEdges.map((e) => (
                <path
                  key={e.id}
                  d={e.d}
                  vectorEffect="non-scaling-stroke"
                  className="stroke-signal"
                />
              ))}
            </g>
          </g>

          {ast.nodes.map((n) => {
            const onPath = path.has(n.id);
            const isActive = n.id === active;
            const domainLabel = n.kind === "tool" ? byId.get(n.parentId!)!.label : "";
            const count = ast.nodes.filter((c) => c.parentId === n.id).length;
            return (
              <g
                key={n.id}
                transform={`translate(${n.x},${n.y})`}
                className={cn("transition-opacity duration-200", isDimmed(n) && "opacity-25")}
              >
                <g
                  ref={(el) => {
                    if (el) nodeRefs.current.set(n.id, el);
                    else nodeRefs.current.delete(n.id);
                  }}
                  data-node
                  data-id={n.id}
                  data-depth={DEPTH[n.kind]}
                  data-row={n.index}
                  role="treeitem"
                  aria-level={DEPTH[n.kind] + 1}
                  aria-posinset={n.index + 1}
                  aria-setsize={n.siblings}
                  aria-expanded={n.kind === "tool" ? undefined : true}
                  aria-selected={n.kind === "tool" ? isActive : undefined}
                  aria-label={
                    n.kind === "tool"
                      ? t("nodeLabel", {
                          label: n.label,
                          domain: domainLabel,
                          count: n.usedIn.length,
                        })
                      : n.kind === "domain"
                        ? t("domainLabel", { label: `${TYPE_LABEL.domain} ${n.label}`, count })
                        : `${TYPE_LABEL.program} ${n.label}`
                  }
                  tabIndex={n.id === focusId ? 0 : -1}
                  className={cn(
                    "group outline-none",
                    n.kind === "program" ? "text-fg" : "cursor-pointer",
                    n.kind === "domain" && (onPath ? "text-signal-fg" : "text-kw"),
                    n.kind === "tool" && (isActive ? "text-on-signal" : "text-fg-2"),
                  )}
                  onFocus={() => {
                    setFocusId(n.id);
                    if (n.kind === "tool") setActive(n.id);
                    setDimDomain(n.kind === "domain" ? n.id : null);
                  }}
                  onBlur={() => n.kind === "domain" && setDimDomain(null)}
                  onPointerEnter={() => {
                    if (n.kind === "tool") setActive(n.id);
                    if (n.kind === "domain") setDimDomain(n.id);
                  }}
                  onPointerLeave={() => n.kind === "domain" && setDimDomain(null)}
                  onClick={() => n.kind === "tool" && setActive(n.id)}
                >
                  {/* Focus ring (outlines on SVG groups aren't reliable across browsers). */}
                  <rect
                    x={-n.w / 2 - 4}
                    y={-4}
                    width={n.w + 8}
                    height={n.h + 8}
                    rx={n.kind === "tool" ? 7 : 11}
                    fill="none"
                    strokeWidth={2}
                    className="stroke-signal-fg opacity-0 group-focus-visible:opacity-100"
                  />
                  <rect
                    x={-n.w / 2}
                    y={0}
                    width={n.w}
                    height={n.h}
                    rx={n.kind === "tool" ? 4 : n.kind === "domain" ? 6 : 8}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                    className={cn(
                      "transition-colors duration-150",
                      n.kind === "tool"
                        ? isActive
                          ? "fill-signal stroke-signal"
                          : "fill-bg stroke-transparent group-hocus:stroke-line"
                        : "fill-bg stroke-current",
                    )}
                  />
                  <NodeText node={n} />
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      <aside
        ref={panelRef}
        tabIndex={-1}
        aria-label={t("panelLabel")}
        onKeyDown={onPanelKey}
        className="group/panel min-w-0 flex-[1_1_280px] rounded-xl border border-signal bg-surface p-[18px] focus-visible:outline-offset-2"
      >
        <div aria-live="polite">
          <p className="mb-1.5 font-mono text-[11px] text-muted">
            {t("node", { path: `${activeDomain.label} › ${activeNode.label}` })}
          </p>
          <p
            className={cn(
              "mb-3.5 font-display leading-tight font-medium",
              // The coursework line is longer than "used in 2 artifacts": keep it to two lines.
              activeNode.usedIn.length > 0 ? "text-[22px]" : "text-[17px]",
            )}
          >
            {t("usedIn", { count: activeNode.usedIn.length })}
          </p>
        </div>
        {activeNode.usedIn.length > 0 && (
          <ul className="space-y-2">
            {activeNode.usedIn.map((slug) => (
              <li key={slug}>
                <Link
                  href={projectHref(slug)}
                  prefetch
                  className="block rounded-lg border border-line p-3 text-sm text-fg transition-colors hocus:border-signal hocus:text-signal-fg"
                >
                  {refs[slug].name} <span aria-hidden="true">→</span>
                  <span className="mt-0.5 block font-mono text-xs text-muted">
                    {refs[slug].meta}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p
          aria-hidden="true"
          className="mt-3.5 hidden font-mono text-[11px] text-cm group-focus-within/panel:block"
        >
          {t("back")}
        </p>
      </aside>
    </div>
  );
}
