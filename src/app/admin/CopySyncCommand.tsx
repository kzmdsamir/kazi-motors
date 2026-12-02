"use client";

import { useState } from "react";

/** Copies the real sync command. The sync itself runs from the operator machine. */
export function CopySyncCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (e.g. non-secure context): select the text instead.
      const el = document.getElementById("sync-command-text");
      if (el instanceof HTMLInputElement) {
        el.focus();
        el.select();
      }
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <input
        id="sync-command-text"
        type="text"
        readOnly
        value={command}
        aria-label="Sync command"
        className="w-full flex-1 rounded-md border border-[#262B35] bg-[#0B0D10] px-3 py-2.5 font-mono text-[13px] text-[#F8FAFC] focus:border-[#E61E2A] focus:outline-none sm:w-auto"
      />
      <button
        type="button"
        onClick={copy}
        className="shrink-0 rounded-md bg-[#E61E2A] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#FF2E3B]"
      >
        {copied ? "Copied ✓" : "Copy sync command"}
      </button>
    </div>
  );
}
