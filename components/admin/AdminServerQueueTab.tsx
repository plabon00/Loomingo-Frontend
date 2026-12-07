"use client";

import { useState } from "react";
import { AdminAuditEntry, AdminQueueItem, PendingMessageStatus } from "@/lib/admin-api";
import { RotateCcw, Trash2, Zap, Database, KeyRound, Eraser, Users, Sun, XCircle } from "lucide-react";

export function AdminServerQueueTab({
  queueItems,
  auditLogs,
  statusFilter,
  onStatusFilterChange,
  onRetryFailed,
  onRetrySingle,
  onCancelSingle,
  onPurgeStatus,
  onFlushBuffer,
  onClearDedupCache,
  onRefreshTokens,
  onClearSpringCaches,
  onSnapshotFollowers,
  onClearAllCooldowns,
}: {
  queueItems: AdminQueueItem[];
  auditLogs: AdminAuditEntry[];
  statusFilter: PendingMessageStatus | "ALL";
  onStatusFilterChange: (s: PendingMessageStatus | "ALL") => void;
  onRetryFailed: () => Promise<void>;
  onRetrySingle: (id: number) => Promise<void>;
  onCancelSingle: (id: number) => Promise<void>;
  onPurgeStatus: (status: PendingMessageStatus) => Promise<void>;
  onFlushBuffer: () => Promise<void>;
  onClearDedupCache: () => Promise<void>;
  onRefreshTokens: () => Promise<void>;
  onClearSpringCaches: () => Promise<void>;
  onSnapshotFollowers: () => Promise<void>;
  onClearAllCooldowns: () => Promise<void>;
}) {
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusyAction(key);
    try {
      await fn();
    } finally {
      setBusyAction(null);
    }
  };

  const actions = [
    {
      key: "snapshot",
      title: "Run Follower Snapshot Now",
      detail: "Fetches live follower counts for all connected Instagram accounts immediately instead of waiting 4 hours.",
      button: "Sync Followers",
      icon: Users,
      action: onSnapshotFollowers,
    },
    {
      key: "cooldowns",
      title: "Clear All Flood Cooldowns",
      detail: "Immediately lifts 429 rate-limit cooldowns across every Instagram account.",
      button: "Clear Cooldowns",
      icon: Sun,
      action: onClearAllCooldowns,
    },
    {
      key: "flush",
      title: "Flush Ingestion Buffer",
      detail: "Writes all buffered incoming webhook DMs into PostgreSQL immediately.",
      button: "Flush Now",
      icon: Database,
      action: onFlushBuffer,
    },
    {
      key: "dedup",
      title: "Clear Webhook Dedup Cache",
      detail: "Clears in-memory comment ID deduplication cache if Meta retries need reprocessing.",
      button: "Clear Dedup",
      icon: Eraser,
      action: onClearDedupCache,
    },
    {
      key: "tokens",
      title: "Run Token Refresh Job",
      detail: "Triggers Instagram long-lived token refresh for accounts older than 45 days.",
      button: "Refresh Tokens",
      icon: KeyRound,
      action: onRefreshTokens,
    },
    {
      key: "caches",
      title: "Evict All Spring Caches",
      detail: "Clears access_tokens, userProfileCache, and instagramPortfolioCache across memory.",
      button: "Clear Caches",
      icon: Zap,
      action: onClearSpringCaches,
    },
  ];

  return (
    <div className="space-y-12">
      {/* Server Maintenance Actions */}
      <section>
        <div className="mb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
            Runtime Operations
          </p>
          <h2 className="text-[22px] font-semibold text-[#1d1d1f] mt-1">
            Server & Cache Controls
          </h2>
        </div>

        <div className="border border-[#e5e5ea] rounded-2xl divide-y divide-[#e5e5ea] bg-white">
          {actions.map((item) => (
            <div
              key={item.key}
              className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <item.icon className="size-4 text-[#4b4b50] mt-1 shrink-0" />
                <div>
                  <div className="text-[15px] font-medium text-[#1d1d1f]">{item.title}</div>
                  <div className="text-[13px] text-[#6e6e73] mt-0.5">{item.detail}</div>
                </div>
              </div>
              <button
                type="button"
                disabled={busyAction === item.key}
                onClick={() => run(item.key, item.action)}
                className="h-9 px-4 rounded-xl border border-[#d2d2d7] bg-white text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50 shrink-0 self-start sm:self-center"
              >
                {busyAction === item.key ? "Running..." : item.button}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Delay Queue Inspector */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Postgres Delay Queue
            </p>
            <h2 className="text-[22px] font-semibold text-[#1d1d1f] mt-1">
              Pending & Recent Queue Jobs (Latest 50)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] p-1">
              {(["ALL", "QUEUED", "PROCESSING", "FAILED", "SENT"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onStatusFilterChange(st)}
                  className={`px-3 py-1 rounded-lg text-[12px] font-medium transition-colors ${
                    statusFilter === st
                      ? "bg-white text-[#1d1d1f] shadow-xs"
                      : "text-[#6e6e73] hover:text-[#1d1d1f]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={busyAction === "retry"}
              onClick={() => run("retry", onRetryFailed)}
              className="h-9 px-3.5 rounded-xl bg-[#0066cc] text-white text-[12px] font-medium hover:bg-[#0071e3] disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="size-3.5" />
              Retry All Failed
            </button>

            <button
              type="button"
              disabled={busyAction === "purgeFailed"}
              onClick={() => {
                if (window.confirm("Delete all FAILED jobs from the queue?")) {
                  run("purgeFailed", () => onPurgeStatus("FAILED"));
                }
              }}
              className="h-9 px-3.5 rounded-xl border border-[#fecaca] bg-[#fef2f2] text-[#dc2626] text-[12px] font-medium hover:bg-[#fee2e2] disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Trash2 className="size-3.5" />
              Purge Failed
            </button>

            <button
              type="button"
              disabled={busyAction === "purgeQueued"}
              onClick={() => {
                if (window.confirm("Delete all QUEUED (unsent) jobs from the queue? This cannot be undone.")) {
                  run("purgeQueued", () => onPurgeStatus("QUEUED"));
                }
              }}
              className="h-9 px-3.5 rounded-xl border border-[#d2d2d7] text-[#4b4b50] text-[12px] font-medium hover:bg-[#f5f5f7] disabled:opacity-50"
            >
              Purge Queued
            </button>
          </div>
        </div>

        <div className="border border-[#e5e5ea] rounded-2xl overflow-hidden bg-white">
          {queueItems.length === 0 ? (
            <div className="py-14 text-center text-[14px] text-[#6e6e73]">
              No queue messages in this state.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5e5ea] bg-[#fafafc] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                    <th className="py-3 px-5">ID</th>
                    <th className="py-3 px-5">IG Account</th>
                    <th className="py-3 px-5">Recipient / Keyword</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Attempts</th>
                    <th className="py-3 px-5">Last Error</th>
                    <th className="py-3 px-5 text-right">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e5ea] text-[13px]">
                  {queueItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[#fafafc]">
                      <td className="py-3 px-5 font-mono text-[#6e6e73]">#{item.id}</td>
                      <td className="py-3 px-5 font-mono text-[#1d1d1f]">{item.igUserId}</td>
                      <td className="py-3 px-5">
                        <span className="font-medium text-[#1d1d1f]">
                          {item.recipientHandle || "—"}
                        </span>{" "}
                        <span className="text-[#6e6e73]">({item.triggerKeyword || "—"})</span>
                      </td>
                      <td className="py-3 px-5">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold ${
                            item.status === "FAILED"
                              ? "bg-[#fef2f2] text-[#dc2626]"
                              : item.status === "SENT"
                                ? "bg-[#f0fdf4] text-[#16a34a]"
                                : item.status === "PROCESSING"
                                  ? "bg-[#fef3c7] text-[#92400e]"
                                  : "bg-[#f5f5f7] text-[#1d1d1f]"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right font-mono tabular-nums">{item.attempts}</td>
                      <td className="py-3 px-5 text-[#dc2626] max-w-xs truncate" title={item.lastError || ""}>
                        {item.lastError || <span className="text-[#86868b]">—</span>}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {item.status === "FAILED" && (
                            <button
                              type="button"
                              disabled={busyAction === `retry-${item.id}`}
                              onClick={() => run(`retry-${item.id}`, () => onRetrySingle(item.id))}
                              className="h-7 px-2.5 rounded-lg border border-[#d2d2d7] text-[11px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] inline-flex items-center gap-1"
                            >
                              <RotateCcw className="size-3" />
                              Retry
                            </button>
                          )}
                          {(item.status === "QUEUED" || item.status === "PROCESSING") && (
                            <button
                              type="button"
                              disabled={busyAction === `cancel-${item.id}`}
                              onClick={() => run(`cancel-${item.id}`, () => onCancelSingle(item.id))}
                              className="h-7 px-2.5 rounded-lg border border-[#fecaca] text-[11px] font-medium text-[#dc2626] hover:bg-[#fef2f2] inline-flex items-center gap-1"
                            >
                              <XCircle className="size-3" />
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Admin Audit Log */}
      <section className="space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
            Security & Accountability
          </p>
          <h2 className="text-[22px] font-semibold text-[#1d1d1f] mt-1">
            Admin Audit Log (Latest 50)
          </h2>
        </div>

        <div className="border border-[#e5e5ea] rounded-2xl overflow-hidden bg-white">
          {auditLogs.length === 0 ? (
            <div className="py-12 text-center text-[14px] text-[#6e6e73]">
              No admin actions logged yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5e5ea] bg-[#fafafc] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                    <th className="py-3 px-5">Action</th>
                    <th className="py-3 px-5">Target</th>
                    <th className="py-3 px-5">Details</th>
                    <th className="py-3 px-5">Actor</th>
                    <th className="py-3 px-5 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e5ea] text-[13px]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#fafafc]">
                      <td className="py-3 px-5">
                        <span className="inline-flex px-2 py-0.5 rounded-md bg-[#f5f5f7] font-mono text-[11px] font-semibold text-[#1d1d1f]">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-5 font-medium text-[#1d1d1f]">{log.target || "—"}</td>
                      <td className="py-3 px-5 text-[#4b4b50] max-w-xs truncate" title={log.details || ""}>
                        {log.details || "—"}
                      </td>
                      <td className="py-3 px-5 text-[#6e6e73]">{log.actor}</td>
                      <td className="py-3 px-5 text-right text-[#6e6e73] tabular-nums">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
