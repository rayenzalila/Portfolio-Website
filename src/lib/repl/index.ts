import { STAGES, type StageId } from "@/lib/stages";

/**
 * The command palette's tiny shell: parses a line into an action and suggests completions.
 * Pure functions, no DOM: the palette component runs the side effects.
 *
 * Command words are code, so they stay in English in both languages (like a real CLI);
 * section names also accept a few everyday aliases, French included (goto projets).
 */

export type Lang = "en" | "fr";

export type Action =
  | { type: "goto"; stage: StageId }
  | { type: "open"; slug: string }
  | { type: "cv"; lang: Lang }
  | { type: "lang"; locale: Lang }
  | { type: "theme"; theme: "ink" | "paper" }
  | { type: "motion"; on: boolean }
  | { type: "contact" }
  | { type: "copy-email" }
  | { type: "help" }
  | { type: "clear" }
  | { type: "whoami" }
  | { type: "ls"; path: "root" | "projects" }
  | { type: "sudo-hire" }
  | { type: "sudo-denied" };

export type CommandName =
  | "goto"
  | "open"
  | "cv"
  | "lang"
  | "theme"
  | "motion"
  | "contact"
  | "copy"
  | "help"
  | "clear"
  | "whoami"
  | "ls"
  | "sudo";

export type ParseResult =
  | { ok: true; action: Action }
  | { ok: false; error: "not-found"; command: string }
  | { ok: false; error: "usage"; command: CommandName; usage: string };

export type ReplContext = {
  /** Project slugs, in display order. */
  projects: readonly string[];
};

/** Section name or alias → stage. Canonical stage ids come first (they're what completion shows). */
export const SECTION_NAMES: Readonly<Record<string, StageId>> = {
  ...Object.fromEntries(STAGES.map((s) => [s.id, s.id])),
  home: "source",
  about: "lex",
  skills: "parse",
  stack: "parse",
  work: "compile",
  projects: "compile",
  experience: "link",
  contact: "run",
  // French aliases (written without accents: the input is normalized).
  accueil: "source",
  apropos: "lex",
  competences: "parse",
  projets: "compile",
  parcours: "link",
};

type CommandDef = {
  name: CommandName;
  usage: string;
  /** Accepted arguments. Undefined = takes none. */
  args?: (ctx: ReplContext) => readonly string[];
  /** Arguments shown when nothing is typed yet (defaults to `args`). */
  shownArgs?: (ctx: ReplContext) => readonly string[];
  /** The command also runs with no argument. */
  argOptional?: boolean;
  /** Easter eggs: not in `help`, and only suggested once two letters are typed. */
  hidden?: boolean;
};

const STAGE_IDS = STAGES.map((s) => s.id);

export const COMMANDS: readonly CommandDef[] = [
  {
    name: "goto",
    usage: "goto <section>",
    args: () => Object.keys(SECTION_NAMES),
    shownArgs: () => STAGE_IDS,
  },
  { name: "open", usage: "open <project>", args: (ctx) => ctx.projects },
  { name: "cv", usage: "cv en|fr", args: () => ["en", "fr"] },
  { name: "lang", usage: "lang en|fr", args: () => ["en", "fr"] },
  { name: "theme", usage: "theme ink|paper", args: () => ["ink", "paper"] },
  { name: "motion", usage: "motion on|off", args: () => ["on", "off"] },
  { name: "contact", usage: "contact" },
  { name: "copy", usage: "copy email", args: () => ["email"] },
  { name: "help", usage: "help" },
  { name: "clear", usage: "clear" },
  { name: "whoami", usage: "whoami", hidden: true },
  { name: "ls", usage: "ls [projects]", args: () => ["projects"], argOptional: true, hidden: true },
  { name: "sudo", usage: "sudo hire rayen", args: () => ["hire rayen"], hidden: true },
];

export const VISIBLE_COMMANDS = COMMANDS.filter((c) => !c.hidden);

const byName = new Map(COMMANDS.map((c) => [c.name, c]));

/** Trim, collapse spaces, lowercase, strip accents ("goto compétences" → "goto competences"). */
export function normalizeInput(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

function toAction(name: CommandName, arg: string): Action | null {
  switch (name) {
    case "goto":
      return SECTION_NAMES[arg] ? { type: "goto", stage: SECTION_NAMES[arg] } : null;
    case "open":
      return { type: "open", slug: arg };
    case "cv":
      return { type: "cv", lang: arg as Lang };
    case "lang":
      return { type: "lang", locale: arg as Lang };
    case "theme":
      return { type: "theme", theme: arg as "ink" | "paper" };
    case "motion":
      return { type: "motion", on: arg === "on" };
    case "contact":
      return { type: "contact" };
    case "copy":
      return { type: "copy-email" };
    case "help":
      return { type: "help" };
    case "clear":
      return { type: "clear" };
    case "whoami":
      return { type: "whoami" };
    case "ls":
      return { type: "ls", path: arg === "projects" ? "projects" : "root" };
    case "sudo":
      return { type: "sudo-hire" };
  }
}

/** A line → an action, an error, or null for an empty line. */
export function parse(input: string, ctx: ReplContext): ParseResult | null {
  const line = normalizeInput(input);
  if (!line) return null;
  const space = line.indexOf(" ");
  const head = space === -1 ? line : line.slice(0, space);
  const arg = space === -1 ? "" : line.slice(space + 1);

  const def = byName.get(head as CommandName);
  if (!def) return { ok: false, error: "not-found", command: head };

  // sudo is never in the sudoers file, unless it's for a good cause.
  if (def.name === "sudo") {
    return { ok: true, action: { type: arg === "hire rayen" ? "sudo-hire" : "sudo-denied" } };
  }

  const usage = { ok: false, error: "usage", command: def.name, usage: def.usage } as const;
  if (!def.args) return arg ? usage : { ok: true, action: toAction(def.name, "")! };
  if (!arg) return def.argOptional ? { ok: true, action: toAction(def.name, "")! } : usage;
  if (!def.args(ctx).includes(arg)) return usage;

  const action = toAction(def.name, arg);
  return action ? { ok: true, action } : usage;
}

export type Completion = {
  /** Text the input becomes when this completion is accepted. */
  value: string;
  command: CommandName;
  /** What to display: the full line, or the usage when an argument is still needed. */
  label: string;
  /** True when `value` runs as is; false when it still needs an argument. */
  runnable: boolean;
};

const HIDDEN_MIN = 2;

/** Suggestions for what's typed so far. Empty input → every visible command. */
export function complete(input: string, ctx: ReplContext): Completion[] {
  const line = input
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .trimStart();
  const space = line.search(/\s/);

  if (space === -1) {
    const head = line;
    return COMMANDS.filter(
      (c) => c.name.startsWith(head) && (!c.hidden || head.length >= HIDDEN_MIN),
    ).flatMap((c): Completion[] => {
      // The command is fully typed: list its arguments right away.
      if (c.name === head && c.args) {
        const self: Completion[] = c.argOptional
          ? [{ value: c.name, command: c.name, label: c.name, runnable: true }]
          : [];
        return [...self, ...withArgs(c, "", ctx)];
      }
      return [
        {
          value: c.args && !c.argOptional ? `${c.name} ` : c.name,
          command: c.name,
          label: c.args && !c.argOptional ? c.usage : c.name,
          runnable: !c.args || Boolean(c.argOptional),
        },
      ];
    });
  }

  const head = line.slice(0, space);
  const def = byName.get(head as CommandName);
  if (!def?.args) return [];
  return withArgs(def, line.slice(space).trim().replace(/\s+/g, " "), ctx);
}

function withArgs(def: CommandDef, typed: string, ctx: ReplContext): Completion[] {
  const pool = typed ? def.args!(ctx) : (def.shownArgs ?? def.args!)(ctx);
  return pool
    .filter((a) => a.startsWith(typed))
    .map((a) => {
      const value = `${def.name} ${a}`;
      return { value, command: def.name, label: value, runnable: true };
    });
}
