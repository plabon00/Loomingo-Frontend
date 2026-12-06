"use client";

import { useState } from "react";
import { DashboardResponse, ServerControlSnapshot } from "@/lib/admin-api";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";

function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatRelative(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function AdminOverviewTab({
  data,
  onUpdateControls,
}: {
  data: DashboardResponse;
  onUpdateControls: (patch: Partial<ServerControlSnapshot>) => Promise<void>;
}) {
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [maintMsg, setMaintMsg] = useState(data.serverControls.maintenanceMessage || "");

  const toggleControl = async (
    key: keyof ServerControlSnapshot,
    value: boolean
  ) => {
    setSavingKey(key);
    try {
      await onUpdateControls({ [key]: value });
    } finally {
      setSavingKey(null);
    }
  };

  const saveMaintenanceMessage = async () => {
    setSavingKey("maintenanceMessage");
    try {
      await onUpdateControls({ maintenanceMessage: maintMsg });
    } finally {
      setSavingKey(null);
    }
  };

  const controls = [
    {
      key: "autodmDispatchPaused" as const,
      title: "Pause Auto-DM Dispatch",
      description: "Halts the delay-queue worker from sending outbound DMs. Queued messages remain safely stored.",
      checked: data.serverControls.autodmDispatchPaused,
      dangerWhenOn: true,
    },
    {
      key: "webhooksPaused" as const,
      title: "Pause Webhook Ingestion",
      description: "Acknowledges Meta webhooks with 200 OK without triggering new comment automations or postbacks.",
      checked: data.serverControls.webhooksPaused,
      dangerWhenOn: true,
    },
    {
      key: "signupsPaused" as const,
      title: "Pause New Signups",
      description: "Blocks new user creation during sign-in while keeping existing active accounts working.",
      checked: data.serverControls.signupsPaused,
      dangerWhenOn: false,
    },
    {
      key: "igConnectPaused" as const,
      title: "Pause Instagram OAuth",
      description: "Temporarily prevents users from connecting new Instagram Business accounts.",
      checked: data.serverControls.igConnectPaused,
      dangerWhenOn: false,
    },
    {
      key: "maintenanceMode" as const,
      title: "Global Maintenance Mode",
      description: "Returns 503 Maintenance across user-facing APIs, webhooks, and dispatchers. Admin API stays live.",
      checked: data.serverControls.maintenanceMode,
      dangerWhenOn: true,
    },
  ];

  const memPct = data.systemHealth.maxMemoryMb > 0
    ? Math.min(100, Math.round((data.systemHealth.usedMemoryMb / data.systemHealth.maxMemoryMb) * 100))
    : 0;

  return (
    <div className="space-y-12">
      {/* Asymmetric Primary Telemetry Band */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border border-[#e5e5ea] rounded-2xl overflow-hidden bg-white">
        {/* Hero Metric: Total AutoDMs Sent */}
        <div className="lg:col-span-5 p-8 md:p-10 bg-[#f5f5f7] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#e5e5ea]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Platform Dispatch Volume
            </p>
            <div className="mt-4 text-[48px] md:text-[58px] font-semibold leading-none tracking-[-0.03em] text-[#1d1d1f] tabular-nums">
              {formatNumber(data.totalAutoDmsSent)}
            </div>
            <p className="mt-3 text-[15px] text-[#4b4b50]">
              Total Auto-DMs sent across all connected accounts
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-[#d2d2d7] grid grid-cols-3 gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#6e6e73] font-medium">
                Final Goals
              </p>
              <p className="mt-1 text-[20px] font-semibold text-[#1d1d1f] tabular-nums">
                {formatNumber(data.totalFinalGoalDmsSent)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#6e6e73] font-medium">
                Triggered
              </p>
              <p className="mt-1 text-[20px] font-semibold text-[#1d1d1f] tabular-nums">
                {formatNumber(data.totalCommentsTriggered)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#6e6e73] font-medium">
                Link Clicks
              </p>
              <p className="mt-1 text-[20px] font-semibold text-[#1d1d1f] tabular-nums">
                {formatNumber(data.totalLinkClicks)}
              </p>
            </div>
          </div>
        </div>

        {/* Right Editorial Ledger: Active Automations, Users, IG Accounts */}
        <div className="lg:col-span-7 divide-y divide-[#e5e5ea]">
          <div className="p-7 md:px-9 flex items-baseline justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Active Automations
              </p>
              <p className="mt-1.5 text-[14px] text-[#4b4b50]">
                {formatNumber(data.totalAutomations)} total configured ·{" "}
                {formatNumber(data.totalActiveUniversalRules)} active universal rules
              </p>
            </div>
            <div className="text-[36px] md:text-[42px] font-semibold tracking-[-0.025em] text-[#1d1d1f] tabular-nums shrink-0">
              {formatNumber(data.totalActiveAutomations)}
            </div>
          </div>

          <div className="p-7 md:px-9 flex items-baseline justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Total Loomingo Users
              </p>
              <p className="mt-1.5 text-[14px] text-[#4b4b50]">
                {formatNumber(data.usersWithInstagramConnected)} with Instagram linked ·{" "}
                <span className={data.bannedUsers > 0 ? "text-[#dc2626] font-medium" : ""}>
                  {formatNumber(data.bannedUsers)} banned
                </span>
              </p>
            </div>
            <div className="text-[36px] md:text-[42px] font-semibold tracking-[-0.025em] text-[#1d1d1f] tabular-nums shrink-0">
              {formatNumber(data.totalUsers)}
            </div>
          </div>

          <div className="p-7 md:px-9 flex items-baseline justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Connected Instagram Accounts
              </p>
              <p className="mt-1.5 text-[14px] text-[#4b4b50]">
                {formatNumber(data.validTokenAccounts)} valid tokens ·{" "}
                {formatNumber(data.invalidTokenAccounts)} expired ·{" "}
                {formatNumber(data.suspendedInstagramAccounts)} suspended
              </p>
            </div>
            <div className="text-[36px] md:text-[42px] font-semibold tracking-[-0.025em] text-[#1d1d1f] tabular-nums shrink-0">
              {formatNumber(data.totalConnectedInstagramAccounts)}
            </div>
          </div>
        </div>
      </section>

      {/* Split Band: Runtime Server Switches + Queue & JVM Health */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Server Kill Switches */}
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Server Switches
              </p>
              <h2 className="text-[22px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
                Runtime Gate Controls
              </h2>
            </div>
            {data.serverControls.updatedAt && (
              <span className="text-[12px] text-[#6e6e73]">
                Updated {formatRelative(data.serverControls.updatedAt)}
              </span>
            )}
          </div>

          <div className="border border-[#e5e5ea] rounded-2xl divide-y divide-[#e5e5ea] bg-white">
            {controls.map((item) => (
              <div
                key={item.key}
                className="px-6 py-4 flex items-center justify-between gap-6"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`size-2 rounded-full shrink-0 ${
                        item.checked
                          ? item.dangerWhenOn
                            ? "bg-[#dc2626]"
                            : "bg-[#d97706]"
                          : "bg-[#16a34a]"
                      }`}
                    />
                    <span className="text-[15px] font-medium text-[#1d1d1f]">
                      {item.title}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#6e6e73] mt-1 pl-4.5">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {savingKey === item.key && (
                    <Loader2 className="size-3.5 animate-spin text-[#6e6e73]" />
                  )}
                  <Switch
                    checked={item.checked}
                    disabled={savingKey === item.key}
                    onCheckedChange={(val) => toggleControl(item.key, val)}
                  />
                </div>
              </div>
            ))}

            {/* Maintenance Banner Message */}
            <div className="px-6 py-4 bg-[#fafafc] rounded-b-2xl flex flex-col sm:flex-row gap-3 sm:items-center">
              <input
                type="text"
                value={maintMsg}
                onChange={(e) => setMaintMsg(e.target.value)}
                placeholder="Maintenance notice shown to users when Maintenance Mode is active..."
                className="flex-1 h-9 px-3 rounded-lg border border-[#d2d2d7] bg-white text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0066cc]"
              />
              <button
                type="button"
                onClick={saveMaintenanceMessage}
                disabled={savingKey === "maintenanceMessage"}
                className="h-9 px-4 rounded-lg bg-[#1d1d1f] text-white text-[13px] font-medium hover:bg-[#333336] transition-colors disabled:opacity-50 shrink-0"
              >
                {savingKey === "maintenanceMessage" ? "Saving..." : "Save Notice"}
              </button>
            </div>
          </div>
        </div>

        {/* Queue & Server Health */}
        <div className="lg:col-span-5 space-y-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Pipeline Health
            </p>
            <h2 className="text-[22px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
              Queue & Runtime
            </h2>

            <div className="mt-4 border border-[#e5e5ea] rounded-2xl divide-y divide-[#e5e5ea] bg-white">
              <div className="px-5 py-3.5 flex items-center justify-between text-[14px]">
                <span className="text-[#4b4b50]">Queued / Processing</span>
                <span className="font-mono font-semibold text-[#1d1d1f] tabular-nums">
                  {formatNumber(data.queue.queued)} / {formatNumber(data.queue.processing)}
                </span>
              </div>
              <div className="px-5 py-3.5 flex items-center justify-between text-[14px]">
                <span className="text-[#4b4b50]">Queue Sent / Failed</span>
                <span className="font-mono font-semibold tabular-nums">
                  <span className="text-[#1d1d1f]">{formatNumber(data.queue.sent)}</span>
                  {" / "}
                  <span className={data.queue.failed > 0 ? "text-[#dc2626]" : "text-[#1d1d1f]"}>
                    {formatNumber(data.queue.failed)}
                  </span>
                </span>
              </div>
              <div className="px-5 py-3.5 flex items-center justify-between text-[14px]">
                <span className="text-[#4b4b50]">Ingestion Buffer</span>
                <span className="font-mono font-semibold text-[#1d1d1f] tabular-nums">
                  {formatNumber(data.queue.ingestionBufferSize)} pending ({formatNumber(data.queue.totalFlushed)} flushed)
                </span>
              </div>
              <div className="px-5 py-3.5 flex items-center justify-between text-[14px]">
                <span className="text-[#4b4b50]">Dedup Cache</span>
                <span className="font-mono font-semibold text-[#1d1d1f] tabular-nums">
                  {formatNumber(data.queue.dedupCacheSize)} keys · {formatNumber(data.queue.dedupDuplicatesDropped)} dropped
                </span>
              </div>
              <div className="px-5 py-3.5 flex items-center justify-between text-[14px]">
                <span className="text-[#4b4b50]">JVM Memory (Java {data.systemHealth.javaVersion})</span>
                <span className="font-mono font-semibold text-[#1d1d1f] tabular-nums">
                  {data.systemHealth.usedMemoryMb} / {data.systemHealth.maxMemoryMb} MB ({memPct}%)
                </span>
              </div>
              <div className="px-5 py-3.5 flex items-center justify-between text-[14px]">
                <span className="text-[#4b4b50]">Server Uptime</span>
                <span className="font-mono font-semibold text-[#1d1d1f] tabular-nums">
                  {formatDuration(data.systemHealth.uptimeMs)} · {data.systemHealth.availableProcessors} vCPU
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Platform DMs */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Live Audit Feed
            </p>
            <h2 className="text-[22px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
              Recent Auto-DMs Dispatched
            </h2>
          </div>
          <span className="text-[13px] text-[#6e6e73] tabular-nums">
            {formatNumber(data.totalSentDmRecords)} logged events
          </span>
        </div>

        <div className="border border-[#e5e5ea] rounded-2xl overflow-hidden bg-white">
          {data.recentDms.length === 0 ? (
            <div className="py-12 text-center text-[14px] text-[#6e6e73]">
              No dispatched Auto-DMs recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5e5ea] bg-[#fafafc] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                    <th className="py-3 px-5">Recipient</th>
                    <th className="py-3 px-5">Trigger</th>
                    <th className="py-3 px-5">Loomingo Owner</th>
                    <th className="py-3 px-5 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e5ea] text-[14px]">
                  {data.recentDms.map((dm) => (
                    <tr key={dm.id} className="hover:bg-[#fafafc] transition-colors">
                      <td className="py-3.5 px-5 font-medium text-[#1d1d1f]">
                        {dm.recipientUsername}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="inline-flex px-2 py-0.5 rounded-md bg-[#f5f5f7] text-[#1d1d1f] font-mono text-[12px]">
                          {dm.triggerKeyword}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-[#4b4b50]">
                        {dm.ownerEmail || dm.ownerUid || "—"}
                      </td>
                      <td className="py-3.5 px-5 text-right text-[#6e6e73] tabular-nums">
                        {formatRelative(dm.sentAt)}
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
