"use client";

import { useSyncExternalStore } from "react";

/**
 * Watchlist state — saved vehicle slugs, persisted in localStorage.
 * Same pattern as `@/lib/compare`: a custom window event re-renders
 * subscribers in the same tab, `storage` covers other tabs.
 */

const STORAGE_KEY = "km-watchlist";
const EVENT_NAME = "km-watchlist";

/**
 * Cached snapshot for useSyncExternalStore. React requires getSnapshot to
 * return the SAME reference while the underlying data is unchanged — a
 * fresh array on every call makes React re-render forever (error #185,
 * "Maximum update depth exceeded"). The cache is keyed on the raw
 * localStorage string, so any write invalidates it exactly once.
 * EMPTY is also the server snapshot, so hydration matches by reference
 * for a fresh visitor with nothing stored.
 */
const EMPTY: string[] = [];
let cachedRaw: string | null | undefined;
let cachedIds: string[] = EMPTY;

function readIds(): string[] {
  if (typeof window === "undefined") return EMPTY;
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cachedRaw) return cachedIds;
  cachedRaw = raw;
  if (!raw) {
    cachedIds = EMPTY;
    return cachedIds;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedIds = EMPTY;
      return cachedIds;
    }
    cachedIds = parsed.filter(
      (item): item is string => typeof item === "string",
    );
    return cachedIds;
  } catch {
    cachedIds = EMPTY;
    return cachedIds;
  }
}

function writeIds(ids: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Storage unavailable — in-memory state still updates via the event.
  }
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function getWatchlistIds(): string[] {
  return readIds();
}

export function toggleWatchlist(id: string): void {
  const ids = readIds();
  if (ids.includes(id)) {
    writeIds(ids.filter((item) => item !== id));
    return;
  }
  writeIds([...ids, id]);
}

export function isWatchlisted(id: string): boolean {
  return readIds().includes(id);
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT_NAME, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT_NAME, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useWatchlistIds(): string[] {
  return useSyncExternalStore(subscribe, readIds, getServerSnapshot);
}

function getServerSnapshot(): string[] {
  return EMPTY;
}

export function useWatchlistCount(): number {
  return useWatchlistIds().length;
}
