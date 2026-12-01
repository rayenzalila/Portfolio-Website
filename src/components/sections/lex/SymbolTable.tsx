import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { profile } from "@/data/profile";

const str = (v: string) => <span className="text-str">&quot;{v}&quot;</span>;

/**
 * Key facts as a compiler symbol table: `name : type = value`.
 * A <dl>: screen readers get "location, Sousse, TN"; the type annotation is decorative.
 */
export function SymbolTable() {
  const t = useTranslations();
  const { location, education, languages } = profile;

  const rows: { name: string; type: string; value: ReactNode }[] = [
    { name: "location", type: "str", value: str(`${location.city}, ${location.countryCode}`) },
    { name: "school", type: "str", value: str(education.school) },
    { name: "degree", type: "str", value: str(education.degree) },
    {
      name: "graduates",
      type: "int",
      value: <span className="text-num">{education.graduationYear}</span>,
    },
    {
      name: "languages",
      type: "str[]",
      value: (
        <>
          [
          {languages.map((l, i) => (
            <span key={l.code}>
              {i > 0 && ", "}
              {str(t(`lex.languages.${l.code}`))}
            </span>
          ))}
          ]
        </>
      ),
    },
    {
      name: "status",
      type: "str",
      value: <span className="text-signal-fg">&quot;{t("status.open")}&quot;</span>,
    },
  ];

  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface font-mono text-[13px]">
      <p className="border-b border-line px-4 py-3 text-muted" aria-hidden="true">
        symbol_table
      </p>
      <dl aria-label={t("lex.tableLabel")}>
        {rows.map((row, i) => (
          <div
            key={row.name}
            className={`px-4 py-3 leading-relaxed ${i < rows.length - 1 ? "border-b border-surface-2" : ""}`}
          >
            <dt className="inline text-fn">{row.name}</dt>{" "}
            <dd className="inline text-fg">
              <span aria-hidden="true" className="text-cm">
                : {row.type} ={" "}
              </span>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
