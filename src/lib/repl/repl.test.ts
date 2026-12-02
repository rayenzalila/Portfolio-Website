import { describe, expect, it } from "vitest";
import { complete, parse, VISIBLE_COMMANDS } from ".";

const ctx = { projects: ["freeness", "unilane", "vitanova", "bi-pipeline"] };
const values = (input: string) => complete(input, ctx).map((c) => c.value);

describe("parse", () => {
  it("returns null for an empty line", () => {
    expect(parse("   ", ctx)).toBeNull();
  });

  it("parses every command of the brief", () => {
    const cases: [string, unknown][] = [
      ["goto parse", { type: "goto", stage: "parse" }],
      ["open unilane", { type: "open", slug: "unilane" }],
      ["cv fr", { type: "cv", lang: "fr" }],
      ["lang en", { type: "lang", locale: "en" }],
      ["theme paper", { type: "theme", theme: "paper" }],
      ["motion off", { type: "motion", on: false }],
      ["contact", { type: "contact" }],
      ["copy email", { type: "copy-email" }],
      ["help", { type: "help" }],
      ["clear", { type: "clear" }],
      ["whoami", { type: "whoami" }],
      ["ls projects", { type: "ls", path: "projects" }],
      ["ls", { type: "ls", path: "root" }],
      ["sudo hire rayen", { type: "sudo-hire" }],
    ];
    for (const [line, action] of cases) expect(parse(line, ctx)).toEqual({ ok: true, action });
  });

  it("is forgiving about case, spaces and accents", () => {
    expect(parse("  GoTo   Contact ", ctx)).toEqual({
      ok: true,
      action: { type: "goto", stage: "run" },
    });
    expect(parse("goto compétences", ctx)).toEqual({
      ok: true,
      action: { type: "goto", stage: "parse" },
    });
  });

  it("reports unknown commands and bad arguments", () => {
    expect(parse("rm -rf /", ctx)).toEqual({ ok: false, error: "not-found", command: "rm" });
    expect(parse("goto mars", ctx)).toMatchObject({ ok: false, error: "usage", command: "goto" });
    expect(parse("open", ctx)).toMatchObject({ ok: false, usage: "open <project>" });
    expect(parse("theme blue", ctx)).toMatchObject({ ok: false, error: "usage" });
    expect(parse("help me", ctx)).toMatchObject({ ok: false, error: "usage" });
  });

  it("denies any other sudo", () => {
    expect(parse("sudo rm -rf /", ctx)).toEqual({ ok: true, action: { type: "sudo-denied" } });
  });
});

describe("complete", () => {
  it("lists every visible command on an empty line, never the easter eggs", () => {
    const names = complete("", ctx).map((c) => c.command);
    expect(names).toEqual(VISIBLE_COMMANDS.map((c) => c.name));
    expect(names).not.toContain("sudo");
  });

  it("completes a command name, asking for its argument", () => {
    expect(complete("go", ctx)).toEqual([
      { value: "goto ", command: "goto", label: "goto <section>", runnable: false },
    ]);
  });

  it("lists arguments once the command is typed", () => {
    expect(values("theme")).toEqual(["theme ink", "theme paper"]);
    expect(values("goto ")).toEqual([
      "goto source",
      "goto lex",
      "goto parse",
      "goto compile",
      "goto link",
      "goto run",
    ]);
  });

  it("filters arguments by prefix, aliases included", () => {
    expect(values("goto co")).toEqual(["goto compile", "goto contact", "goto competences"]);
    expect(values("open v")).toEqual(["open vitanova"]);
  });

  it("only suggests easter eggs after two letters", () => {
    expect(values("s")).toEqual([]);
    expect(values("su")).toEqual(["sudo "]);
    expect(values("sudo h")).toEqual(["sudo hire rayen"]);
    expect(values("ls")).toEqual(["ls", "ls projects"]);
  });

  it("returns nothing for words that aren't commands", () => {
    expect(values("react")).toEqual([]);
    expect(values("react native")).toEqual([]);
  });
});
