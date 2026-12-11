"use client";

import { useLanguage } from "@/context/AppContext";

/**
 * Language-aware text node for SERVER components (which cannot call
 * hooks). Renders English during SSR and the first client render, then
 * switches to Bangla after the language preference hydrates — the same
 * timing AppContext already uses for the header, so no hydration
 * mismatch is possible.
 *
 * Client components should prefer `const { lang } = useLanguage()` with
 * an inline `lang === "bn" ? … : …` instead.
 */
export function T({ en, bn }: { en: React.ReactNode; bn: React.ReactNode }) {
  const { lang } = useLanguage();
  return <>{lang === "bn" ? bn : en}</>;
}
