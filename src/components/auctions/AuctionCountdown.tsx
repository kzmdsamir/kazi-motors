"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/context/AppContext";

/**
 * Countdown synced to the server clock: `serverNow` is the render-time
 * server timestamp, and the client applies its own monotonic offset from
 * that base, so a skewed device clock never invents or hides time left.
 */
export function AuctionCountdown({
  target,
  serverNow,
  label,
  pastText,
  className = "",
}: {
  target: string;
  serverNow: string;
  label: React.ReactNode;
  pastText?: React.ReactNode;
  className?: string;
}) {
  const { lang } = useLanguage();
  const past = pastText ?? (lang === "bn" ? "শেষ" : "Ended");
  const [now, setNow] = useState(() => new Date(serverNow).getTime());
  useEffect(() => {
    const base = new Date(serverNow).getTime();
    const origin = Date.now();
    const tick = () => setNow(base + (Date.now() - origin));
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [serverNow]);

  const ms = new Date(target).getTime() - now;
  if (Number.isNaN(ms)) return null;
  if (ms <= 0)
    return (
      <span className={`font-mono font-bold tabular-nums ${className}`}>
        {past}
      </span>
    );
  const total = Math.floor(ms / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const clock = days
    ? `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return (
    <span className={`font-mono font-bold tabular-nums ${className}`}>
      {label} {clock}
    </span>
  );
}
