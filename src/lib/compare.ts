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
  return useSyncExternalStore(subscribe, readIds, () => []);
}
