"use client";

import { useSyncExternalStore } from "react";

/**
 * Watchlist state — saved vehicle slugs, persisted in localStorage.
 * Same pattern as `@/lib/compare`: a custom window event re-renders
 * subscribers in the same tab, `storage` covers other tabs.
 */

const STORAGE_KEY = "km-watchlist";
const EVENT_NAME = "km-watchlist";

function readIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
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
  return useSyncExternalStore(subscribe, readIds, () => []);
}

export function useWatchlistCount(): number {
  return useWatchlistIds().length;
}
