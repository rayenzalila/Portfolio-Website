"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useMotionEnabled } from "./MotionProvider";

type Kind = "default" | "text" | "link" | "native";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const INTERACTIVE =
  'a[href], button:not(:disabled), [role="button"], [role="option"], [role="tab"], [role="switch"], summary, label, select, [tabindex]:not([tabindex="-1"])';
const FIELD =
  'input:not([type="radio"], [type="checkbox"]), textarea, select, [contenteditable="true"], iframe';

const subscribeFine = (cb: () => void) => {
  const media = window.matchMedia(FINE_POINTER);
  media.addEventListener("change", cb);
  return () => media.removeEventListener("change", cb);
};
const getFine = () => window.matchMedia(FINE_POINTER).matches;
const getFineServer = () => false;

function hasOwnText(el: Element) {
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) return true;
  }
  return false;
}

function kindOf(target: EventTarget | null): { kind: Kind; host: Element | null } {
  if (!(target instanceof Element)) return { kind: "default", host: null };
  if (target.closest(FIELD)) return { kind: "native", host: null };
  const host = target.closest(INTERACTIVE);
  if (host) return { kind: "link", host };
  if (hasOwnText(target)) return { kind: "text", host: null };
  return { kind: "default", host: null };
}

/** True when the element is painted in --signal, where a signal-coloured cursor would vanish. */
function isOnSignal(el: Element | null) {
  if (!el) return false;
  const bg = getComputedStyle(el).backgroundColor;
  return bg === "rgb(255, 77, 46)";
}

/**
 * The cursor as an editor caret: a small --signal block, an I-beam over text, and `[ ]`
 * brackets around anything you can click. Desktop with a fine pointer only, and only with
 * motion on; touch or pen input hands control back to the native cursor.
 *
 * Positioned with a transform written straight from pointermove (no easing, no lag: a cursor
 * that trails behind feels sluggish). State changes are data attributes; CSS does the morph.
 */
export function Cursor() {
  const enabled = useMotionEnabled();
  const fine = useSyncExternalStore(subscribeFine, getFine, getFineServer);
  const active = enabled && fine;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const root = document.documentElement;
    let frame = 0;
    let x = 0;
    let y = 0;

    /** Touch / pen: give the screen back to the native cursor until the mouse moves again. */
    const release = () => {
      el.dataset.hidden = "";
      delete root.dataset.cursor;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") {
        release();
        return;
      }
      x = event.clientX;
      y = event.clientY;
      root.dataset.cursor = "on";
      if (el.dataset.kind !== "native") delete el.dataset.hidden;
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        });
      }
    };

    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const { kind, host } = kindOf(event.target);
      el.dataset.kind = kind;
      if (kind === "native") el.dataset.hidden = "";
      else delete el.dataset.hidden;
      if (isOnSignal(host)) el.dataset.contrast = "";
      else delete el.dataset.contrast;
    };

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") release();
      else el.dataset.down = "";
    };
    const onUp = () => delete el.dataset.down;
    const onLeave = () => (el.dataset.hidden = "");

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      delete root.dataset.cursor;
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="rz-cursor print:hidden"
      data-kind="default"
      data-hidden=""
    >
      <span className="rz-cursor-caret" />
      <span className="rz-cursor-beam" />
      <span className="rz-cursor-bracket" data-side="l">
        [
      </span>
      <span className="rz-cursor-bracket" data-side="r">
        ]
      </span>
    </div>
  );
}
