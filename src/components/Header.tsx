"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart, useLanguage, useTheme } from "@/context/AppContext";
import { SELL_YOUR_CAR_MESSAGE } from "@/lib/config/contact";
import { useWatchlistCount } from "@/lib/watchlist";
import { waLink } from "@/lib/whatsapp";

function SearchIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12h6M9 16h4" />
    </svg>
  );
}

function StarIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 2.5l2.9 5.9 6.6 1-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-1L12 2.5z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
    </svg>
  );
}

/** Circular tachometer monogram — no logo image exists, so the badge is SVG + text. */
function TachometerBadge() {
  return (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center sm:h-10 sm:w-10" aria-hidden="true">
      <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full">
        <circle cx="20" cy="20" r="18.5" fill="var(--brand-crimson)" />
        <circle cx="20" cy="20" r="18.5" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        {/* Tachometer ticks */}
        <g stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round">
          <path d="M20 4.5v3" />
          <path d="M20 4.5v3" transform="rotate(45 20 20)" />
          <path d="M20 4.5v3" transform="rotate(90 20 20)" />
          <path d="M20 4.5v3" transform="rotate(135 20 20)" />
          <path d="M20 4.5v3" transform="rotate(180 20 20)" />
          <path d="M20 4.5v3" transform="rotate(225 20 20)" />
          <path d="M20 4.5v3" transform="rotate(270 20 20)" />
          <path d="M20 4.5v3" transform="rotate(315 20 20)" />
        </g>
        {/* Needle */}
        <path d="M20 20 L28 11" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="relative text-[11px] font-black tracking-tight text-white sm:text-xs">
        KZ
      </span>
    </span>
  );
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/cars", label: "Explore Cars" },
  { href: "/auctions", label: "Live Auctions" },
  { href: "/showrooms", label: "Showrooms" },
  { href: "/parts", label: "Parts" },
  { href: "/#contact", label: "Contact" },
] as const;

const SELL_MESSAGE = SELL_YOUR_CAR_MESSAGE;

export function Header({ onOpenCart }: { onOpenCart: () => void }) {
  const { lang, setLang } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { count } = useCart();
  const watchlistCount = useWatchlistCount();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [swinging, setSwinging] = useState(false);

  const handleTheme = () => {
    toggleTheme();
    setSwinging(true);
    window.setTimeout(() => setSwinging(false), 1450);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/cars?q=${encodeURIComponent(q)}` : "/cars");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-subtle bg-canvas/95 text-primary backdrop-blur-md">
      {/* Main header bar */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 gap-y-2.5 px-3.5 py-2.5 sm:gap-x-4 sm:px-6 sm:py-3">
        {/* Brand */}
        <Link href="/" className="group flex shrink-0 items-center gap-2" aria-label="KZ MOTORS — home">
          <TachometerBadge />
          <span className="leading-tight">
            <span className="block text-[15px] font-extrabold tracking-tight text-primary sm:text-[17px]">
              KZ <span className="text-crimson">MOTORS</span>
            </span>
            <span className="hidden text-[11px] font-medium text-muted sm:block">
              Dhaka, Bangladesh
            </span>
          </span>
        </Link>

        {/* Search — centre-right */}
        <form
          onSubmit={handleSearchSubmit}
          className="relative order-3 min-w-0 flex-1 basis-full md:order-2 md:basis-auto md:max-w-xl"
          role="search"
        >
          <label htmlFor="header-search" className="sr-only">
            Search cars, showrooms and places
          </label>
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
            <SearchIcon />
          </span>
          <input
            id="header-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Toyota Succeed, Probox, Uttara..."
            className="w-full rounded-lg border border-subtle bg-surface py-2 pl-10 pr-9 text-sm text-primary placeholder:text-muted transition focus:border-crimson focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-xs text-muted hover:text-primary"
            >
              ✕
            </button>
          )}
        </form>

        {/* Controls */}
        <div className="order-2 ml-auto flex items-center gap-1.5 sm:gap-2 md:order-3">
          {/* Language toggle */}
          <div
            className="flex items-center rounded-lg border border-subtle bg-surface p-0.5"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`rounded-md px-2 py-1 text-[11px] font-bold transition sm:px-2.5 sm:text-xs ${
                lang === "en"
                  ? "bg-crimson text-white shadow-sm"
                  : "text-secondary hover:text-primary"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("bn")}
              aria-pressed={lang === "bn"}
              className={`rounded-md px-2 py-1 text-[11px] font-bold transition sm:px-2.5 sm:text-xs ${
                lang === "bn"
                  ? "bg-crimson text-white shadow-sm"
                  : "text-secondary hover:text-primary"
              }`}
            >
              বাংলা
            </button>
          </div>

          {/* Theme toggle with subtle pendulum touch */}
          <button
            type="button"
            onClick={handleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-subtle bg-surface text-secondary transition hover:text-primary sm:h-9 sm:w-9"
          >
            <span className={`block origin-top ${swinging ? "animate-swing" : ""}`}>
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </span>
          </button>

          {/* Watchlist */}
          <Link
            href="/cars"
            aria-label={`Watchlist (${watchlistCount} cars)`}
            title="Watchlist"
            className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-subtle bg-surface text-secondary transition hover:text-primary sm:h-9 sm:w-9"
          >
            <StarIcon />
            {watchlistCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-crimson px-1 text-[11px] font-extrabold tabular-nums text-white">
                {watchlistCount}
              </span>
            )}
          </Link>

          {/* Enquiry list (parts) */}
          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex items-center gap-1.5 rounded-lg bg-crimson px-2.5 py-1.5 text-xs font-extrabold tracking-wide text-white shadow-sm transition hover:bg-crimson-hover sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm"
            aria-label={`Enquiry list (${count})`}
          >
            <ListIcon />
            <span className="hidden sm:inline">Enquiry</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-black/25 px-1.5 text-[11px] font-extrabold tabular-nums text-white">
              {count}
            </span>
          </button>
        </div>
      </div>

      {/* Navigation bar */}
      <nav className="border-t border-subtle bg-surface/70" aria-label="Sections">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="whitespace-nowrap border-b-2 border-transparent px-3 py-2.5 text-xs font-semibold tracking-wide text-secondary transition hover:border-crimson hover:text-primary sm:text-[13px]"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <a
            href={waLink(SELL_MESSAGE)}
            target="_blank"
            rel="noopener noreferrer"
            className="my-1.5 shrink-0 rounded-full bg-crimson px-4 py-1.5 text-xs font-extrabold tracking-wide text-white shadow-sm transition hover:bg-crimson-hover sm:text-[13px]"
          >
            Sell Your Car
          </a>
        </div>
      </nav>
    </header>
  );
}
