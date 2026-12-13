"use client";

import { Activity } from "lucide-react";
import type { AuditEvent } from "./types";

export function AuditPanel({ events }: { events: AuditEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface px-4 py-12 text-center text-sm text-ink-2">
        No audit events recorded for this repository yet.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[540px]">
          <thead>
            <tr className="border-b border-line bg-canvas text-left font-mono text-[11px] text-ink-3 uppercase">
              <th className="px-4 py-3">Action</th>
              <th className="px-3 py-3">Target</th>
              <th className="px-3 py-3">Scope</th>
              <th className="px-3 py-3">Actor</th>
              <th className="px-4 py-3 text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line font-mono text-xs">
            {events.map((ev) => (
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
                <td className="px-3 py-3 text-ink-2">{ev.target_name ?? "-"}</td>
                <td className="px-3 py-3 text-ink-3">
                  {ev.branch
                    ? `${ev.branch}${ev.environment ? `/${ev.environment}` : ""}`
                    : "-"}
                </td>
                <td className="px-3 py-3 text-ink-2">{ev.actor_email ?? ev.user_id}</td>
                <td className="tnum px-4 py-3 text-right text-ink-3">
                  {new Date(ev.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
