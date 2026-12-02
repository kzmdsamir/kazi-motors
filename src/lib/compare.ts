"use client";

import { useSyncExternalStore } from "react";

/**
 * Compare state — pinned vehicle slugs, persisted in localStorage.
 * Max 3 vehicles (skill §3F). No React context: a custom window event
 * re-renders every subscriber in the same tab, and the `storage` event
 * covers other tabs.
 */

export const MAX_COMPARE = 3;

const STORAGE_KEY = "km-compare";
const EVENT_NAME = "km-compare";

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
    // Storage unavailable (private mode, quota) — in-memory state still
    // updates via the event below; the tray just won't persist.
  }
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function getCompareIds(): string[] {
  return readIds();
}

export function toggleCompare(id: string): void {
  const ids = readIds();
  if (ids.includes(id)) {
    writeIds(ids.filter((item) => item !== id));
    return;
  }
  if (ids.length >= MAX_COMPARE) return;
  writeIds([...ids, id]);
}

export function isCompared(id: string): boolean {
  return readIds().includes(id);
}

export function clearCompare(): void {
  writeIds([]);
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT_NAME, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT_NAME, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useCompareIds(): string[] {
  return useSyncExternalStore(subscribe, readIds, getServerSnapshot);
}

function getServerSnapshot(): string[] {
  return EMPTY;
}
