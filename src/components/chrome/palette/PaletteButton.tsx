"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { usePalette } from "./PaletteProvider";

const noop = () => () => {};
const isMac = () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

/** "⌘K" on Apple devices, "Ctrl K" elsewhere. The server renders ⌘K (the mockup's label). */
function useShortcutLabel() {
  return useSyncExternalStore(
    noop,
    () => (isMac() ? "⌘K" : "Ctrl K"),
    () => "⌘K",
  );
}

/**
 * Opens the command palette.
 * - `top`: the mockup's "⌘K search / run" button in the top bar (hidden below 640px).
 * - `status`: a compact button in the status bar, the entry point on phones.
 */
export function PaletteButton({
  variant,
  className,
}: {
  variant: "top" | "status";
  className?: string;
}) {
  const t = useTranslations("nav");
  const { open, preload } = usePalette();
  const shortcut = useShortcutLabel();

  const common = {
    type: "button" as const,
    onClick: open,
    onPointerEnter: preload,
    onFocus: preload,
    "aria-haspopup": "dialog" as const,
    "aria-keyshortcuts": "Meta+K Control+K /",
  };

  if (variant === "top") {
    return (
      <button
        {...common}
        className={cn(
          "items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 font-mono text-xs text-muted transition-[color,border-color,background-color,opacity,scale] duration-150 active:scale-[0.97] hocus:border-muted hocus:text-fg",
          className,
        )}
      >
        <kbd aria-hidden="true" className="font-mono">
          {shortcut}
        </kbd>
        <span>{t("palette")}</span>
        <span className="sr-only"> — {t("paletteLabel")}</span>
      </button>
    );
  }

  return (
    <button
      {...common}
      className={cn(
        "inline-flex h-full items-center px-1.5 transition-colors hocus:text-fg",
        className,
      )}
    >
      <span aria-hidden="true" className="text-signal-fg">
        &gt;_
      </span>
      <kbd aria-hidden="true" className="ml-1.5 hidden font-mono lg:inline">
        {shortcut}
      </kbd>
      <span className="sr-only">{t("paletteLabel")}</span>
    </button>
  );
}
