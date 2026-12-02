"use client";

/** Opens the browser's print dialog ("Save as PDF" lives there too). */
export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-lg bg-signal px-4 py-2.5 font-mono text-xs font-medium text-on-signal transition-[opacity,scale] duration-150 active:scale-[0.97] hocus:opacity-90"
    >
      {label}
      <span aria-hidden="true">↓</span>
    </button>
  );
}
