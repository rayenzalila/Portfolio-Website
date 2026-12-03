"use client";

import { useEffect } from "react";

/**
 * Sets `data-ready` on <html> once the page has hydrated. It's the last child of <body>, and
 * React runs passive effects children-first and siblings in order, so by the time this one runs
 * every provider above it has attached its listeners (the ⌘K shortcut, the motion switch).
 * The e2e tests wait for it before pressing keys; nothing in the UI reads it.
 */
export function ReadyMark() {
  useEffect(() => {
    document.documentElement.dataset.ready = "";
  }, []);
  return null;
}
