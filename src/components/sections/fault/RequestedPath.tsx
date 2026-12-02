"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};
const getPath = () => {
  try {
    return decodeURI(window.location.pathname);
  } catch {
    return window.location.pathname; // malformed %-escape: show it as typed
  }
};
const getServerPath = () => null;

/**
 * The URL that faulted, read in the browser. The 404 page itself is prerendered once for every
 * bad path, so the server can't know it; it shows `?` until hydration.
 */
export function RequestedPath() {
  const path = useSyncExternalStore(noop, getPath, getServerPath);
  return <>{`"${path ?? "?"}"`}</>;
}
