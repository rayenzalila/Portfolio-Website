"use client";

import { useEffect, useState } from "react";
import type { SearchPayload } from "@/lib/search";

const cache = new Map<string, Promise<SearchPayload>>();

/** Fetches the prerendered index once per locale (a static JSON file). Safe to call often. */
export function loadSearch(locale: string): Promise<SearchPayload> {
  let request = cache.get(locale);
  if (!request) {
    request = fetch(`/api/search/${locale}`).then((res) => {
      if (!res.ok) throw new Error(`search index: ${res.status}`);
      return res.json() as Promise<SearchPayload>;
    });
    request.catch(() => cache.delete(locale)); // let a later open retry
    cache.set(locale, request);
  }
  return request;
}

type State = { locale: string; data?: SearchPayload; failed?: boolean };

/** The index for `locale`, loaded the first time `active` is true. */
export function useSearchIndex(locale: string, active: boolean) {
  const [state, setState] = useState<State>({ locale });

  useEffect(() => {
    if (!active) return;
    let alive = true;
    loadSearch(locale).then(
      (data) => alive && setState({ locale, data }),
      () => alive && setState({ locale, failed: true }),
    );
    return () => {
      alive = false;
    };
  }, [locale, active]);

  const current = state.locale === locale;
  return {
    data: current ? state.data : undefined,
    failed: current && Boolean(state.failed),
  };
}
