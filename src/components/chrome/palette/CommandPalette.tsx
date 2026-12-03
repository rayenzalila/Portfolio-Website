"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { useLocale, useTranslations } from "next-intl";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useLenisRef, useMotionToggle, useScrollTo } from "@/components/motion/MotionProvider";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { excerpt, highlight, search } from "@/lib/bm25";
import { cn } from "@/lib/cn";
import { visibleById } from "@/lib/dom";
import { readSession, writeSession } from "@/lib/prefs";
import {
  COMMANDS,
  complete,
  parse,
  VISIBLE_COMMANDS,
  type Action,
  type Completion,
  type ReplContext,
} from "@/lib/repl";
import type { SearchDoc, SearchGroup } from "@/lib/search";
import { requestSkill } from "@/lib/skillSelection";
import type { StageId } from "@/lib/stages";
import { useTheme } from "@/lib/useTheme";
import { useSearchIndex } from "./useSearchIndex";

/* ── Types ── */

type Tone = "ok" | "err" | "muted" | "signal" | "plain";
type Line = { text: string; tone?: Tone; hint?: string };
type Entry = { id: number; input: string; lines: Line[] };

type Item =
  | { key: string; group: "commands"; completion: Completion }
  | { key: string; group: SearchGroup; doc: SearchDoc; matched: string[] };

const CTX: ReplContext = { projects: projects.map((p) => p.slug) };
const GROUP_LIMIT: Record<SearchGroup, number> = { pages: 5, projects: 4, skills: 6 };

const KIND_CLASS: Record<Item["group"], string> = {
  commands: "text-num",
  pages: "text-fn",
  projects: "text-str",
  skills: "text-kw",
};
const TONE_CLASS: Record<Tone, string> = {
  ok: "text-str",
  err: "text-signal-fg",
  muted: "text-cm",
  signal: "text-signal-fg",
  plain: "text-fg-2",
};

const HISTORY_KEY = "rz-repl-history";
const HISTORY_MAX = 50;
const SUDO_DELAY = 1400; // ms: long enough to read the joke before it scrolls to contact

const loadHistory = (): string[] => {
  try {
    const parsed: unknown = JSON.parse(readSession(HISTORY_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

/**
 * The command palette, styled as a REPL (`rz>` prompt, scrollback, history).
 *
 * - Typing a command word autocompletes it (goto, open, cv, lang, theme, motion, contact,
 *   copy email, help, clear; plus a few easter eggs). Anything else searches the site with
 *   BM25 and lists results grouped as pages / projects / skills, matched words highlighted.
 * - ↑/↓ move through the list; ↑ on an empty line walks back through history; Tab completes;
 *   Enter runs; Esc clears the line, then closes.
 * - cmdk handles the listbox (selection, aria-activedescendant); filtering is ours
 *   (shouldFilter={false}), because results come ranked from BM25. Radix Dialog handles the
 *   modal: focus trap, Escape, inert background, focus return.
 */
export default function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("palette");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const scrollTo = useScrollTo();
  const lenisRef = useLenisRef();
  const motion = useMotionToggle();
  const { setTheme } = useTheme();
  const { data, failed } = useSearchIndex(locale, open);

  const [input, setInput] = useState("");
  const [selected, setSelected] = useState("");
  const [log, setLog] = useState<Entry[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const historyRef = useRef<string[] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const afterClose = useRef<(() => void) | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const nextId = useRef(1);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Lenis would otherwise keep smooth-scrolling the page under the modal.
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!open || !lenis) return;
    lenis.stop();
    return () => lenis.start();
  }, [open, lenisRef]);

  // New output: keep the latest line in view.
  useLayoutEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log, open]);

  /* ── What the list shows ── */
  const items = useMemo<Item[]>(() => {
    const completions: Item[] = complete(input, CTX).map((c) => ({
      key: `cmd:${c.value}`,
      group: "commands",
      completion: c,
    }));
    // "goto pa", "open fr": an argument is being typed, so only the command's completions.
    const line = input.trimStart();
    const head = line.split(/\s+/)[0].toLowerCase();
    const typingArgument = /\s/.test(line) && COMMANDS.some((c) => c.name === head);
    if (!line.trim() || !data || typingArgument) return completions;

    const byId = new Map(data.docs.map((d) => [d.id, d]));
    const hits = search(data.index, input, { prefix: true, limit: 40 });
    const results: Item[] = [];
    // Groups follow their best hit: the strongest match is always the first result.
    const order = [...new Set(hits.map((h) => byId.get(h.id)?.group))].filter(
      (g): g is SearchGroup => g !== undefined,
    );
    for (const group of order) {
      hits
        .map((h) => ({ hit: h, doc: byId.get(h.id)! }))
        .filter(({ doc }) => doc?.group === group)
        .slice(0, GROUP_LIMIT[group])
        .forEach(({ hit, doc }) =>
          results.push({ key: `doc:${doc.id}`, group, doc, matched: hit.matched }),
        );
    }
    return [...completions, ...results];
  }, [input, data]);

  const activeKey = items.some((i) => i.key === selected) ? selected : (items[0]?.key ?? "");

  /* ── Output ── */
  const print = (inputLine: string, lines: Line[]) =>
    setLog((prev) => [...prev, { id: nextId.current++, input: inputLine, lines }].slice(-40));

  const remember = (line: string) => {
    const history = (historyRef.current ??= loadHistory());
    if (history.at(-1) !== line) history.push(line);
    historyRef.current = history.slice(-HISTORY_MAX);
    writeSession(HISTORY_KEY, JSON.stringify(historyRef.current));
  };

  const resetLine = () => {
    setInput("");
    setSelected("");
    setHistoryIndex(null);
  };

  /** Close, then run `then` once the dialog is gone (so it can move focus and scroll). */
  const leave = (then: () => void) => {
    afterClose.current = then;
    resetLine();
    onOpenChange(false);
  };

  /* ── Navigation ── */
  const goTo = (target: SearchDoc["href"]) => {
    const { pathname: path, hash } = target;
    if (path === pathname && hash) {
      const el = visibleById(hash);
      if (el) {
        scrollTo(el);
        history.replaceState(null, "", `#${hash}`);
        if (el.tabIndex >= 0 || el.hasAttribute("tabindex")) el.focus({ preventScroll: true });
        return;
      }
    }
    router.push(hash ? `${path}#${hash}` : path);
  };
  const goToStage = (stage: StageId) => goTo({ pathname: "/", hash: stage });
  const sectionTitle = (stage: StageId) => t(`sections.${stage}.title`);

  /* ── Commands ── */
  const execute = (line: string, action: Action) => {
    switch (action.type) {
      case "goto":
      case "contact": {
        const stage = action.type === "goto" ? action.stage : "run";
        print(line, [{ text: t("out.goto", { section: sectionTitle(stage) }), tone: "signal" }]);
        return leave(() => goToStage(stage));
      }
      case "open": {
        const project = projects.find((p) => p.slug === action.slug)!;
        print(line, [{ text: t("out.open", { name: project.name }), tone: "signal" }]);
        return leave(() => router.push(`/work/${project.slug}`));
      }
      case "cv": {
        const href = profile.cv[action.lang];
        const file = href.split("/").pop()!;
        if (!profile.cv.available) {
          return print(line, [{ text: t("out.cvPending", { file }), tone: "err" }]);
        }
        const a = Object.assign(document.createElement("a"), { href, download: file });
        a.click();
        return print(line, [{ text: t("out.cv", { file }), tone: "ok" }]);
      }
      case "lang": {
        print(line, [{ text: t("out.lang", { locale: action.locale }), tone: "ok" }]);
        if (action.locale === locale) return;
        const hash = window.location.hash;
        return leave(() => router.replace(`${pathname}${hash}`, { locale: action.locale }));
      }
      case "theme":
        setTheme(action.theme);
        return print(line, [{ text: t("out.theme", { theme: action.theme }), tone: "ok" }]);
      case "motion":
        motion.setEnabled(action.on);
        return print(line, [
          { text: t("out.motion", { state: action.on ? "on" : "off" }), tone: "ok" },
        ]);
      case "copy-email": {
        const { email } = profile.contact;
        navigator.clipboard.writeText(email).then(
          () => print(line, [{ text: t("out.copied", { email }), tone: "ok" }]),
          () => print(line, [{ text: t("out.copyFailed", { email }), tone: "err" }]),
        );
        return;
      }
      case "help":
        return print(line, [
          { text: t("out.helpTitle"), tone: "muted" },
          ...VISIBLE_COMMANDS.map((c) => ({ text: c.usage, hint: t(`commands.${c.name}`) })),
        ]);
      case "clear":
        return setLog([]);
      case "whoami":
        return print(line, [
          { text: t("out.whoami"), tone: "plain" },
          { text: t("out.whoamiNote"), tone: "muted" },
        ]);
      case "ls":
        if (action.path === "root") {
          return print(line, [{ text: "projects/   cv/   rayen.zl", tone: "plain" }]);
        }
        return print(line, [
          ...projects.map((p) => ({
            text: `${p.slug}/`,
            tone: "plain" as const,
            hint: `${p.status} · ${p.year}`,
          })),
          { text: t("out.lsHint", { command: "open <project>" }), tone: "muted" },
        ]);
      case "sudo-hire": {
        print(line, [
          { text: t("out.sudoPassword"), tone: "muted" },
          { text: t("out.sudoGranted"), tone: "ok" },
          { text: t("out.sudoNext"), tone: "signal" },
        ]);
        timers.current.push(setTimeout(() => leave(() => goToStage("run")), SUDO_DELAY));
        return;
      }
      case "sudo-denied":
        return print(line, [{ text: t("out.sudoDenied"), tone: "err" }]);
    }
  };

  const runLine = (raw: string) => {
    const line = raw.trim().replace(/\s+/g, " ");
    const result = parse(line, CTX);
    if (!result) return;
    remember(line);
    resetLine();
    if (result.ok) return execute(line, result.action);
    print(line, [
      result.error === "not-found"
        ? { text: t("out.notFound", { command: result.command }), tone: "err" }
        : { text: t("out.usage", { usage: result.usage }), tone: "err" },
    ]);
  };

  const runItem = (item: Item | undefined) => {
    if (!item) return runLine(input);
    if (item.group === "commands") {
      const { completion } = item;
      if (!completion.runnable) {
        setInput(completion.value);
        setSelected("");
        return;
      }
      return runLine(completion.value);
    }
    const { doc } = item;
    const line = input.trim();
    resetLine();
    print(line, [{ text: `→ ${doc.title}`, tone: "signal" }]);
    leave(() => {
      goTo(doc.href);
      if (doc.skill) requestSkill(doc.skill);
    });
  };

  /* ── Keys ── */
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const history = (historyRef.current ??= loadHistory());
    const browsing = historyIndex !== null;

    if (e.key === "ArrowUp" && (input === "" || browsing) && history.length > 0) {
      e.preventDefault();
      const i = browsing ? Math.max(0, historyIndex - 1) : history.length - 1;
      setHistoryIndex(i);
      setInput(history[i]);
      setSelected("");
    } else if (e.key === "ArrowDown" && browsing) {
      e.preventDefault();
      const i = historyIndex + 1;
      if (i >= history.length) resetLine();
      else {
        setHistoryIndex(i);
        setInput(history[i]);
      }
    } else if (e.key === "Tab" && !e.shiftKey) {
      // Tab completes; it must not reach Radix's focus trap, which would wrap focus around.
      e.preventDefault();
      e.stopPropagation();
      const item = items.find((x) => x.key === activeKey);
      if (item?.group === "commands") {
        setInput(item.completion.value);
        setSelected("");
        setHistoryIndex(null);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      runItem(items.find((x) => x.key === activeKey));
    }
  };

  /* ── Render ── */
  // Items are already in group order (commands first, then by best search hit).
  const groups = [...new Set(items.map((i) => i.group))].map((g) => ({
    group: g,
    list: items.filter((i) => i.group === g),
  }));

  const typed = input.trim();
  const status: ReactNode =
    typed && !data && !failed && groups.length === 0
      ? t("loading")
      : typed && groups.length === 0
        ? failed
          ? t("loadFailed")
          : t("empty", { query: typed })
        : null;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) resetLine(); // the scrollback stays, the half-typed line doesn't
        onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="rz-palette-overlay fixed inset-0 z-[80] bg-bg/70" />
        <Dialog.Content
          data-lenis-prevent
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            resetLine(); // also covers a close by ⌘K, which bypasses onOpenChange
            inputRef.current?.focus();
          }}
          onCloseAutoFocus={(e) => {
            const then = afterClose.current;
            if (!then) return;
            afterClose.current = null;
            e.preventDefault();
            then();
          }}
          onEscapeKeyDown={(e) => {
            if (input) {
              e.preventDefault();
              resetLine();
            }
          }}
          className="rz-palette fixed inset-x-3 top-3 z-[90] mx-auto flex max-h-[calc(100svh-24px)] max-w-[680px] flex-col overflow-hidden rounded-xl border border-line bg-surface font-mono text-label text-fg shadow-[var(--editor-shadow)] focus:outline-none sm:top-[12vh] sm:max-h-[76vh]"
        >
          <Dialog.Title className="sr-only">{t("label")}</Dialog.Title>

          {/* Title bar, like an editor tab */}
          <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2 px-4 py-2 text-micro text-muted">
            <span>
              <span className="text-signal-fg">●</span> {t("title")}
            </span>
            <span className="flex items-center gap-3">
              <span className="text-cm">{t("version")}</span>
              <Dialog.Close className="rounded px-1 transition-colors hocus:text-fg">
                esc
                <span className="sr-only"> — {t("hints.close")}</span>
              </Dialog.Close>
            </span>
          </div>

          <Command
            label={t("label")}
            shouldFilter={false}
            loop
            vimBindings={false}
            value={activeKey}
            onValueChange={setSelected}
            className="flex min-h-0 flex-1 flex-col"
          >
            {/* Scrollback + prompt */}
            <div className="border-b border-line px-4 pt-3 pb-2">
              <div
                ref={logRef}
                role="log"
                aria-live="polite"
                className="max-h-[22vh] overflow-y-auto overscroll-contain sm:max-h-40"
              >
                {log.length === 0 ? (
                  <p className="pb-2 text-cm">{t("welcome")}</p>
                ) : (
                  log.map((entry) => (
                    <div key={entry.id} className="pb-2">
                      <p className="text-muted">
                        <span className="text-signal-fg">{t("prompt")}</span> {entry.input}
                      </p>
                      {entry.lines.map((l, i) => (
                        <p
                          key={i}
                          className={cn("flex gap-4 break-words", TONE_CLASS[l.tone ?? "plain"])}
                        >
                          <span className={cn(l.hint && "w-[16ch] shrink-0 sm:w-[18ch]")}>
                            {l.text}
                          </span>
                          {l.hint && <span className="min-w-0 text-cm">{l.hint}</span>}
                        </p>
                      ))}
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center gap-2.5 py-1">
                <span aria-hidden="true" className="text-signal-fg">
                  {t("prompt")}
                </span>
                <Command.Input
                  ref={inputRef}
                  value={input}
                  onValueChange={(v) => {
                    setInput(v);
                    setSelected("");
                    setHistoryIndex(null);
                  }}
                  onKeyDown={onKeyDown}
                  aria-label={t("input")}
                  placeholder={t("placeholder")}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] text-fg caret-signal placeholder:text-cm focus:outline-none"
                />
              </div>
            </div>

            {/* Completions + search results */}
            <Command.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2 sm:max-h-[min(46vh,420px)]">
              {status && <p className="px-2 py-3 text-cm">{status}</p>}
              {groups.map(({ group, list }) => (
                <Command.Group
                  key={group}
                  heading={`// ${t(`groups.${group}`)}`}
                  className="mb-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-micro [&_[cmdk-group-heading]]:text-cm"
                >
                  {list.map((item) => (
                    <Command.Item
                      key={item.key}
                      value={item.key}
                      onSelect={() => runItem(item)}
                      className="group/item flex cursor-pointer items-baseline gap-3 rounded-lg px-2 py-2 data-[selected=true]:bg-surface-2"
                    >
                      <span
                        className={cn(
                          "hidden w-[8ch] shrink-0 text-micro uppercase opacity-80 in-data-[theme=paper]:opacity-100 sm:inline",
                          KIND_CLASS[item.group],
                        )}
                      >
                        {t(`kind.${item.group}`)}
                      </span>
                      {item.group === "commands" ? (
                        <CommandRow
                          completion={item.completion}
                          typed={input}
                          description={t(`commands.${item.completion.command}`)}
                        />
                      ) : (
                        <ResultRow item={item} locale={locale} />
                      )}
                      <span
                        aria-hidden="true"
                        className="ml-auto hidden shrink-0 text-signal-fg group-data-[selected=true]/item:inline"
                      >
                        ↵
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
            </Command.List>
          </Command>

          {/* Key hints */}
          <div className="hidden flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2 text-micro text-cm sm:flex">
            <Hint k="↑↓" label={t("hints.navigate")} />
            <Hint k="↵" label={t("hints.run")} />
            <Hint k="tab" label={t("hints.complete")} />
            <Hint k="↑" label={t("hints.history")} />
            <Hint k="esc" label={t("hints.close")} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Hint({ k, label }: { k: string; label: string }) {
  return (
    <span>
      <kbd className="text-muted">{k}</kbd> {label}
    </span>
  );
}

function CommandRow({
  completion,
  typed,
  description,
}: {
  completion: Completion;
  typed: string;
  description: string;
}) {
  const { label } = completion;
  const prefix = typed.trimStart().toLowerCase();
  const n = label.startsWith(prefix) ? prefix.length : 0;
  return (
    <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5">
      <span className="text-fg-2">
        <span className="text-fg">{label.slice(0, n)}</span>
        {label.slice(n)}
      </span>
      <span className="text-micro text-cm">{description}</span>
    </span>
  );
}

function Marked({ text, matched, locale }: { text: string; matched: string[]; locale: AppLocale }) {
  return highlight(text, matched, locale).map((s, i) =>
    s.match ? (
      <mark
        key={i}
        className="bg-transparent text-signal-fg underline decoration-1 underline-offset-[3px]"
      >
        {s.text}
      </mark>
    ) : (
      <span key={i}>{s.text}</span>
    ),
  );
}

function ResultRow({
  item,
  locale,
}: {
  item: Extract<Item, { doc: SearchDoc }>;
  locale: AppLocale;
}) {
  const { doc, matched } = item;
  const titleHit = highlight(doc.title, matched, locale).some((s) => s.match);
  const snippet = doc.body ? excerpt(doc.body, matched, locale) : null;
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
        <span className="truncate text-[14px] text-fg">
          <Marked text={doc.title} matched={matched} locale={locale} />
        </span>
        <span className="text-micro text-cm">{doc.context}</span>
      </span>
      {snippet && (!titleHit || doc.group !== "skills") && (
        <span className="line-clamp-1 text-micro text-muted">
          <Marked text={snippet} matched={matched} locale={locale} />
        </span>
      )}
    </span>
  );
}
