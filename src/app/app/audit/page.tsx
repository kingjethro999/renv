"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity } from "lucide-react";
import type { AuditEvent } from "@/components/app/repo/types";
import { useLiveSync } from "@/lib/use-live-sync";

const FILTERS = [
  { id: "all", label: "All events" },
  { id: "variable", label: "Variables" },
  { id: "pr", label: "Pull requests" },
  { id: "branch", label: "Branches" },
  { id: "policy", label: "IAM & denials" },
  { id: "repo", label: "Sharing & repos" },
  { id: "vault", label: "Vault & keys" },
];

export default function AuditLogPage() {
  const router = useRouter();
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      const res = await fetch("/api/audit", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      if (!res.ok) throw new Error("Could not load audit log.");
      const data = (await res.json()) as { events: AuditEvent[] };
      setEvents(data.events);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load audit log."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/audit", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          if (!cancelled) router.replace("/login");
          return null;
        }
        if (!res.ok) throw new Error("Could not load audit log.");
        return (await res.json()) as { events: AuditEvent[] };
      })
      .then((data) => {
        if (!cancelled && data) setEvents(data.events);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load audit log."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  useLiveSync({ onSync: loadEvents });

  const filtered = useMemo(() => {
    if (filter === "all") return events;
    return events.filter((e) => {
      if (filter === "vault") {
        return e.action.startsWith("vault.") || e.action.startsWith("identity.");
      }
      return e.action.startsWith(filter);
    });
  }, [events, filter]);

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="title text-2xl font-semibold text-ink">
          Audit log
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          Metadata only: who changed, shared, or rolled back configuration.
          Secret values never enter logs.
        </p>
      </div>

      <div
        className="inline-flex flex-wrap overflow-hidden rounded-md border border-line bg-surface"
        role="group"
        aria-label="Filter audit events"
      >
        {FILTERS.map((f, idx) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`px-3 py-1.5 text-xs font-medium transition-colors ${
              idx > 0 ? "border-l border-line" : ""
            } ${
              filter === f.id
                ? "bg-ink text-white"
                : "text-ink-2 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl border border-line bg-surface" />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface px-4 py-12 text-center text-sm text-ink-2">
          No audit events match this filter yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px]">
              <thead>
                <tr className="border-b border-line bg-canvas text-left font-mono text-[11px] text-ink-3 uppercase">
                  <th className="px-4 py-3">Action</th>
                  <th className="px-3 py-3">Repository</th>
                  <th className="px-3 py-3">Target</th>
                  <th className="px-3 py-3">Scope</th>
                  <th className="px-3 py-3">Actor</th>
                  <th className="px-4 py-3 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono text-xs">
                {filtered.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-4 py-3 font-medium text-ink">
                      <span className="inline-flex items-center gap-1.5">
                        <Activity
                          size={12}
                          className={
                            ev.action.includes("deny") || ev.action.includes("delete")
                              ? "text-danger"
                              : "text-pine"
                          }
                        />
                        {ev.action}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-ink-2">
                      {ev.repo_id && ev.repo_slug ? (
                        <Link
                          href={`/app/repos/${ev.repo_id}`}
                          className="underline decoration-line-strong underline-offset-4 hover:text-ink"
                        >
                          {ev.repo_slug}
                        </Link>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-3 py-3 text-ink-2">{ev.target_name ?? "-"}</td>
                    <td className="px-3 py-3 text-ink-3">
                      {ev.branch
                        ? `${ev.branch}${ev.environment ? `/${ev.environment}` : ""}`
                        : "-"}
                    </td>
                    <td className="px-3 py-3 text-ink-2">
                      {ev.actor_email ?? ev.user_id}
                    </td>
                    <td className="tnum px-4 py-3 text-right text-ink-3">
                      {new Date(ev.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
