"use client";

import { waLink } from "@/lib/whatsapp";
import { useLanguage } from "@/context/AppContext";

/**
 * WhatsApp anchor whose prefilled message follows the EN/BN toggle.
 * Use from server pages where `waLink()` would otherwise be frozen in
 * one language; put the visible label inside `children` (it may itself
 * contain <T> nodes).
 */
export function WaLink({
  en,
  bn,
  className,
  children,
}: {
  en: string;
  bn: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { lang } = useLanguage();
  return (
    <a
      href={waLink(lang === "bn" ? bn : en)}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
    </a>
  );
}
