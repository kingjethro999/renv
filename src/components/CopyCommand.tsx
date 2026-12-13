"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Command block with clipboard copy. Square corners, hairline border;
 * the copy action is the interaction and text renders without JS.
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
      className={`flex items-center gap-2 rounded-md border py-2 pr-2 pl-3.5 ${
        dark
          ? "border-night-line bg-night-surface text-night-ink"
          : "border-line bg-surface text-ink"
      } ${className}`}
    >
      <code className="min-w-0 flex-1 font-mono text-[0.8125rem] break-all whitespace-normal sm:overflow-x-auto sm:break-normal sm:whitespace-nowrap">
        {command}
      </code>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Copied" : "Copy command"}
        className={`press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors ${
          dark
            ? "text-night-ink-2 hover:bg-night-surface-2 hover:text-night-ink"
            : "text-ink-3 hover:bg-surface-2 hover:text-ink"
        }`}
      >
        {copied ? (
          <Check size={15} strokeWidth={2.5} className="text-pine" />
        ) : (
          <Copy size={15} strokeWidth={2} />
        )}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Command copied to clipboard" : ""}
      </span>
    </div>
  );
}
