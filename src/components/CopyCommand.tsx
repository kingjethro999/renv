"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Command pill with clipboard copy. The copy action is the interaction;
 * the command text itself is server-rendered and visible without JS.
 */
export function CopyCommand({
  command,
  dark = false,
  className = "",
}: {
  command: string;
  dark?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = command;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={`flex items-center gap-2 rounded-full border py-2 pr-2 pl-4 ${
        dark
          ? "border-night-line bg-night-surface text-night-ink"
          : "border-line bg-surface text-ink shadow-card"
      } ${className}`}
    >
      <code className="min-w-0 flex-1 truncate font-mono text-[0.8125rem]">
        {command}
      </code>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Copied" : "Copy command"}
        className={`press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
          dark
            ? "bg-night-surface-2 text-night-ink-2 hover:text-night-ink"
            : "bg-surface-2 text-ink-2 hover:text-pine"
        }`}
      >
        {copied ? (
          <Check size={15} strokeWidth={2.5} className="text-pine" />
        ) : (
          <Copy size={15} strokeWidth={2.25} />
        )}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Command copied to clipboard" : ""}
      </span>
    </div>
  );
}
