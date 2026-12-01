import type { Line, SyntaxRole } from "@/lib/lexer/highlight";
import type { HeroSource } from "./source";

const ROLE_CLASS: Record<SyntaxRole, string> = {
  kw: "text-kw",
  str: "text-str",
  num: "text-num",
  fn: "text-fn",
  cm: "text-cm",
  punct: "text-fg",
  plain: "text-fg",
};

/**
 * Zero-width wrapper so the caret never pushes text around (no layout shift while typing).
 */
function Caret({ blinking }: { blinking: boolean }) {
  return (
    <span aria-hidden="true" className="relative inline-block h-[1.15em] w-0 align-[-0.2em]">
      <span
        className={`absolute inset-y-0 left-0 w-[0.6ch] bg-signal ${blinking ? "rz-caret" : ""}`}
      />
    </span>
  );
}

function lineStarts(lines: Line[]) {
  const starts: number[] = [];
  let offset = 0;
  for (const line of lines) {
    starts.push(offset);
    offset += line.reduce((n, s) => n + s.text.length, 0) + 1; // + "\n"
  }
  return starts;
}

/**
 * rayen.zl rendered from the lexer's segments, with editor line numbers.
 * `typed` = how many characters are revealed. Unrevealed text is still rendered (invisible),
 * so the frame keeps its final size from the first frame of the typing animation.
 */
export function CodeView({
  source,
  typed,
  typing,
}: {
  source: HeroSource;
  typed: number;
  typing: boolean;
}) {
  const starts = lineStarts(source.lines);
  const nameMark: Record<number, string> = {
    [source.name.first]: "first",
    [source.name.dot]: "dot",
    [source.name.last]: "last",
  };

  return (
    <code className="block sm:min-w-max">
      {source.lines.map((line, li) => {
        const lineStart = starts[li];
        const lineLen = line.reduce((n, s) => n + s.text.length, 0);
        const visibleUntil = Math.max(0, Math.min(typed - lineStart, lineLen));
        // The caret sits on the line that contains the typing position (the last line when done).
        const caretCol =
          typed >= lineStart && typed <= lineStart + lineLen ? typed - lineStart : null;

        return (
          // Hanging indent: on phones long lines wrap under the code, not under the numbers.
          <span key={li} className="block pl-[2.6ch] -indent-[2.6ch]">
            <span
              aria-hidden="true"
              className="mr-[1.6ch] inline-block w-[1ch] text-right indent-0 text-gutter select-none"
            >
              {li + 1}
            </span>
            {caretCol === 0 && <Caret blinking={!typing} />}
            {line.map((seg) => {
              const ls = seg.start - lineStart;
              const len = seg.text.length;
              const shown = Math.max(0, Math.min(visibleUntil - ls, len));
              const caretHere = caretCol !== null && caretCol > ls && caretCol <= ls + len;
              return (
                <span
                  key={seg.start}
                  data-name={nameMark[seg.start]}
                  className={`${ROLE_CLASS[seg.role]} ${nameMark[seg.start] ? "inline-block indent-0" : ""}`}
                >
                  {shown === len ? seg.text : seg.text.slice(0, shown)}
                  {caretHere && <Caret blinking={!typing} />}
                  {shown < len && <span className="invisible">{seg.text.slice(shown)}</span>}
                </span>
              );
            })}
          </span>
        );
      })}
    </code>
  );
}
