"use client";

import { useState } from "react";
import { DashboardResponse, ServerControlSnapshot } from "@/lib/admin-api";
import { Switch } from "@/components/ui/switch";
import { AlertTriangle, ArrowUpRight, Loader2 } from "lucide-react";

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

function formatShortUrl(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname === "/" ? "" : u.pathname;
    return `${u.hostname}${path}`;
  } catch {
    return url;
  }
}

export function AdminOverviewTab({
  data,
  onUpdateControls,
  onNavigateTab,
}: {
  data: DashboardResponse;
  onUpdateControls: (patch: Partial<ServerControlSnapshot>) => Promise<void>;
  onNavigateTab?: (tab: "overview" | "performers" | "users" | "blacklist" | "instagram" | "server") => void;
}) {
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [maintMsg, setMaintMsg] = useState(data.serverControls.maintenanceMessage || "");

  const toggleControl = async (key: keyof ServerControlSnapshot, value: boolean) => {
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

  const analytics = data.analytics;
  const followersGained = analytics?.totalFollowersGained ?? 0;
  const commentsScanned = analytics?.totalCommentsScanned ?? data.totalCommentsTriggered;
  const publicRepliesSent = analytics?.totalPublicRepliesSent ?? 0;
  const alreadyFollowing = analytics?.totalAlreadyFollowing ?? 0;
  const convertedFollowers = analytics?.totalConvertedFollowers ?? followersGained;
  const prevCommentsDmed = analytics?.totalPreviousCommentsDmed ?? 0;
  const prevCommentsReplied = analytics?.totalPreviousCommentsReplied ?? 0;
  const dailyTrend = analytics?.dailyDmTrend ?? [];
  const maxDailyCount = Math.max(1, ...dailyTrend.map((d) => d.count));
  const topKeywords = analytics?.topKeywords ?? [];
  const topLinks = analytics?.topTrackedLinks ?? [];

  const funnelSteps = [
    {
      label: "Keyword Triggers",
      hint: "Comments that matched an active rule",
      value: data.totalCommentsTriggered,
    },
    {
      label: "Auto-DMs Sent",
      hint: "Initial & follow-up messages delivered",
      value: data.totalAutoDmsSent,
    },
    {
      label: "Final Goals Reached",
      hint: `${analytics?.triggerToGoalRatePercent ?? 0}% of triggered comments reached the reward DM`,
      value: data.totalFinalGoalDmsSent,
    },
    {
      label: "Tracked Link Clicks",
      hint: `${analytics?.linkCtrPercent ?? 0}% click-through rate on goal buttons`,
      value: analytics?.totalTrackedLinkClicks ?? data.totalLinkClicks,
    },
    {
      label: "New Followers Gained",
      hint: `${analytics?.followConversionRatePercent ?? 0}% converted via Follow Gate`,
      value: followersGained,
    },
  ];
  const funnelMax = Math.max(1, ...funnelSteps.map((s) => s.value));

  const alerts: Array<{
    text: string;
    actionLabel?: string;
    tab?: "instagram" | "server";
  }> = [];
  if (data.serverControls.maintenanceMode) {
    alerts.push({ text: "Global Maintenance Mode is ON — user APIs are paused." });
  }
  if (data.serverControls.autodmDispatchPaused) {
    alerts.push({ text: "Auto-DM queue worker is paused.", actionLabel: "View Queue", tab: "server" });
  }
  if (data.serverControls.webhooksPaused) {
    alerts.push({ text: "Incoming Instagram webhooks are currently paused." });
  }
  if (data.invalidTokenAccounts > 0) {
    alerts.push({
      text: `${data.invalidTokenAccounts} Instagram account(s) have expired or invalid tokens.`,
      actionLabel: "Fix in Instagram",
      tab: "instagram",
    });
  }
  if (data.queue.failed > 0) {
    alerts.push({
      text: `${data.queue.failed} queued DM(s) failed delivery.`,
      actionLabel: "Retry in Queue",
      tab: "server",
    });
  }

  const controls = [
    {
      key: "autodmDispatchPaused" as const,
      title: "Pause Auto-DM Dispatch",
      description: "Stops sending outbound DMs right now. Incoming jobs wait safely in the queue.",
      checked: data.serverControls.autodmDispatchPaused,
      dangerWhenOn: true,
    },
    {
      key: "webhooksPaused" as const,
      title: "Pause Webhook Ingestion",
      description: "Ignores new Instagram comment & DM webhooks while still returning 200 OK to Meta.",
      checked: data.serverControls.webhooksPaused,
      dangerWhenOn: true,
    },
    {
      key: "signupsPaused" as const,
      title: "Pause New Signups",
      description: "Prevents new accounts from signing up while keeping existing users working.",
      checked: data.serverControls.signupsPaused,
      dangerWhenOn: false,
    },
    {
      key: "igConnectPaused" as const,
      title: "Pause Instagram OAuth",
      description: "Temporarily blocks linking new Instagram Business accounts.",
      checked: data.serverControls.igConnectPaused,
      dangerWhenOn: false,
    },
    {
      key: "maintenanceMode" as const,
      title: "Global Maintenance Mode",
      description: "Shows maintenance status (503) to user APIs and webhooks. Admin panel stays live.",
      checked: data.serverControls.maintenanceMode,
      dangerWhenOn: true,
    },
  ];

  const memPct = data.systemHealth.maxMemoryMb > 0
    ? Math.min(100, Math.round((data.systemHealth.usedMemoryMb / data.systemHealth.maxMemoryMb) * 100))
    : 0;

  return (
    <div className="space-y-12">
      {/* Actionable Health Alerts (only shown when attention is needed) */}
      {alerts.length > 0 && (
        <section className="border border-[#fde68a] bg-[#fffbeb] rounded-2xl px-5 py-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#92400e]">
            <AlertTriangle className="size-4 shrink-0" />
            <span>Needs Attention ({alerts.length})</span>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 pl-6">
            {alerts.map((al, i) => (
              <div key={i} className="flex items-center gap-2 text-[13px] text-[#78350f]">
                <span>{al.text}</span>
                {al.tab && onNavigateTab && al.actionLabel && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(al.tab!)}
                    className="inline-flex items-center gap-0.5 font-semibold text-[#0066cc] hover:underline"
                  >
                    {al.actionLabel}
                    <ArrowUpRight className="size-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Primary Telemetry Band */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border border-[#e5e5ea] rounded-2xl overflow-hidden bg-white">
        {/* Hero Metric */}
        <div className="lg:col-span-5 p-8 md:p-10 bg-[#f5f5f7] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#e5e5ea]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Platform Performance
              </p>
              {analytics && (
                <span className="text-[12px] font-medium text-[#1d1d1f] bg-white border border-[#e5e5ea] px-2.5 py-0.5 rounded-full tabular-nums">
                  {formatNumber(analytics.dmsLast24h)} DMs today · {formatNumber(analytics.dmsLast7d)} (7d)
                </span>
              )}
            </div>
            <div className="mt-4 text-[48px] md:text-[56px] font-semibold leading-none tracking-[-0.03em] text-[#1d1d1f] tabular-nums">
              {formatNumber(data.totalAutoDmsSent)}
            </div>
            <p className="mt-2.5 text-[14px] text-[#4b4b50]">
              Total Auto-DMs sent across every creator account
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-[#d2d2d7] grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.08em] text-[#6e6e73] font-medium">
                Followers
              </p>
              <p className="mt-1 text-[20px] font-semibold text-[#16a34a] tabular-nums">
                +{formatNumber(followersGained)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.08em] text-[#6e6e73] font-medium">
                Goal DMs
              </p>
              <p className="mt-1 text-[20px] font-semibold text-[#1d1d1f] tabular-nums">
                {formatNumber(data.totalFinalGoalDmsSent)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.08em] text-[#6e6e73] font-medium">
                Triggers
              </p>
              <p className="mt-1 text-[20px] font-semibold text-[#1d1d1f] tabular-nums">
                {formatNumber(data.totalCommentsTriggered)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.08em] text-[#6e6e73] font-medium">
                Link Clicks
              </p>
              <p className="mt-1 text-[20px] font-semibold text-[#0066cc] tabular-nums">
                {formatNumber(analytics?.totalTrackedLinkClicks ?? data.totalLinkClicks)}
              </p>
            </div>
          </div>
        </div>

        {/* Right Editorial Ledger */}
        <div className="lg:col-span-7 divide-y divide-[#e5e5ea]">
          <div className="p-6 md:px-9 flex items-baseline justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Active Automations
              </p>
              <p className="mt-1 text-[13px] text-[#4b4b50]">
                {formatNumber(data.totalAutomations)} total rules ·{" "}
                {formatNumber(data.totalActiveUniversalRules)} active Any-Post rules
              </p>
            </div>
            <div className="text-[34px] font-semibold tracking-[-0.025em] text-[#1d1d1f] tabular-nums shrink-0">
              {formatNumber(data.totalActiveAutomations)}
            </div>
          </div>

          <div className="p-6 md:px-9 flex items-baseline justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Total Loomingo Users
              </p>
              <p className="mt-1 text-[13px] text-[#4b4b50]">
                {formatNumber(data.usersWithInstagramConnected)} linked Instagram ·{" "}
                <span className={data.bannedUsers > 0 ? "text-[#dc2626] font-medium" : ""}>
                  {formatNumber(data.bannedUsers)} banned
                </span>
              </p>
            </div>
            <div className="text-[34px] font-semibold tracking-[-0.025em] text-[#1d1d1f] tabular-nums shrink-0">
              {formatNumber(data.totalUsers)}
            </div>
          </div>

          <div className="p-6 md:px-9 flex items-baseline justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Connected Instagram Accounts
              </p>
              <p className="mt-1 text-[13px] text-[#4b4b50]">
                {formatNumber(data.validTokenAccounts)} valid tokens ·{" "}
                {formatNumber(data.invalidTokenAccounts)} expired ·{" "}
                {formatNumber(data.suspendedInstagramAccounts)} suspended
              </p>
            </div>
            <div className="text-[34px] font-semibold tracking-[-0.025em] text-[#1d1d1f] tabular-nums shrink-0">
              {formatNumber(data.totalConnectedInstagramAccounts)}
            </div>
          </div>

          <div className="p-6 md:px-9 flex items-baseline justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Comment & Backfill Coverage
              </p>
              <p className="mt-1 text-[13px] text-[#4b4b50]">
                {formatNumber(publicRepliesSent)} public replies ·{" "}
                {formatNumber(prevCommentsDmed)} old comments DMed ({formatNumber(prevCommentsReplied)} replied)
              </p>
            </div>
            <div className="text-[34px] font-semibold tracking-[-0.025em] text-[#1d1d1f] tabular-nums shrink-0">
              {formatNumber(commentsScanned)}
            </div>
          </div>
        </div>
      </section>

      {/* Conversion Funnel + 7-Day Daily Trend */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Funnel */}
        <div className="lg:col-span-6 border border-[#e5e5ea] rounded-2xl p-6 md:p-7 bg-white">
          <div className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Conversion Funnel
            </p>
            <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
              From Comment Trigger to Follower & Click
            </h2>
            <p className="text-[13px] text-[#6e6e73] mt-0.5">
              Shows how effectively comments progress through DMs, link clicks, and Follow Gate conversions.
            </p>
          </div>

          <div className="space-y-4">
            {funnelSteps.map((step) => {
              const widthPct = step.value > 0 ? Math.max(4, Math.round((step.value / funnelMax) * 100)) : 0;
              return (
                <div key={step.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <span className="text-[14px] font-medium text-[#1d1d1f]">{step.label}</span>
                      <span className="block text-[12px] text-[#6e6e73]">{step.hint}</span>
                    </div>
                    <span className="font-mono text-[15px] font-semibold text-[#1d1d1f] tabular-nums shrink-0">
                      {formatNumber(step.value)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#f5f5f7] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0066cc] transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 7-Day DM Activity */}
        <div className="lg:col-span-6 border border-[#e5e5ea] rounded-2xl p-6 md:p-7 bg-white flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                  Activity Trend
                </p>
                <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
                  Auto-DMs Over Last 7 Days
                </h2>
                <p className="text-[13px] text-[#6e6e73] mt-0.5">
                  Daily completed DM dispatches across all users (UTC days).
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#6e6e73]">7-Day Total</p>
                <p className="text-[22px] font-semibold text-[#1d1d1f] tabular-nums">
                  {formatNumber(analytics?.dmsLast7d ?? 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4">
            {dailyTrend.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-[13px] text-[#6e6e73]">
                No daily dispatch data yet.
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-3 items-end h-44">
                {dailyTrend.map((day) => {
                  const pct = day.count > 0 ? Math.max(10, Math.round((day.count / maxDailyCount) * 100)) : 3;
                  return (
                    <div key={day.date} className="flex flex-col items-center justify-end h-full gap-2">
                      <span className="font-mono text-[12px] font-medium text-[#1d1d1f] tabular-nums">
                        {formatNumber(day.count)}
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-lg transition-all duration-300 ${
                            day.count > 0 ? "bg-[#0066cc]" : "bg-[#e5e5ea]"
                          }`}
                          style={{ height: `${pct}%` }}
                          title={`${day.label}: ${day.count} DMs`}
                        />
                      </div>
                      <span className="text-[11px] text-[#6e6e73] whitespace-nowrap">{day.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* What's Working Best: Top Keywords + Top Clicked Links & Follow Gate */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Top Trigger Keywords */}
        <div className="lg:col-span-6 border border-[#e5e5ea] rounded-2xl p-6 md:p-7 bg-white">
          <div className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Audience Intent
            </p>
            <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
              Most Triggered Keywords
            </h2>
            <p className="text-[13px] text-[#6e6e73] mt-0.5">
              Which comment words or emojis generate the most DM conversations.
            </p>
          </div>

          {topKeywords.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[#6e6e73]">
              No keyword triggers recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-[#e5e5ea]">
              {topKeywords.map((kw) => (
                <div key={kw.keyword} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex px-2.5 py-1 rounded-md bg-[#f5f5f7] text-[#1d1d1f] font-mono text-[12px] font-medium truncate">
                      {kw.keyword}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-[12px] text-[#6e6e73] tabular-nums">{kw.sharePercent}%</span>
                    <span className="font-mono text-[14px] font-semibold text-[#1d1d1f] tabular-nums w-12 text-right">
                      {formatNumber(kw.count)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Tracked Links & Follow Gate Breakdown */}
        <div className="lg:col-span-6 border border-[#e5e5ea] rounded-2xl p-6 md:p-7 bg-white flex flex-col justify-between gap-6">
          <div>
            <div className="mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                Destinations & Follow Gate
              </p>
              <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
                Top Clicked Links ({analytics?.totalTrackedLinks ?? 0})
              </h2>
              <p className="text-[13px] text-[#6e6e73] mt-0.5">
                Short `/l/code` links clicked inside final-goal DMs.
              </p>
            </div>

            {topLinks.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-[#6e6e73]">
                No tracked links created yet.
              </div>
            ) : (
              <div className="divide-y divide-[#e5e5ea]">
                {topLinks.slice(0, 5).map((link) => (
                  <div key={link.code} className="py-2.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#1d1d1f] truncate">
                        {formatShortUrl(link.destinationUrl)}
                      </p>
                      <p className="font-mono text-[11px] text-[#6e6e73]">/l/{link.code}</p>
                    </div>
                    <span className="font-mono text-[14px] font-semibold text-[#0066cc] tabular-nums shrink-0">
                      {formatNumber(link.clickCount)} clicks
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#e5e5ea] grid grid-cols-3 gap-4 bg-[#fafafc] -mx-6 -mb-6 md:-mx-7 md:-mb-7 px-6 md:px-7 py-4 rounded-b-2xl">
            <div>
              <p className="text-[11px] uppercase tracking-[0.08em] text-[#6e6e73]">Converted</p>
              <p className="mt-1 text-[17px] font-semibold text-[#16a34a] tabular-nums">
                {formatNumber(convertedFollowers)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.08em] text-[#6e6e73]">Already Followed</p>
              <p className="mt-1 text-[17px] font-semibold text-[#1d1d1f] tabular-nums">
                {formatNumber(alreadyFollowing)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.08em] text-[#6e6e73]">Backfill Jobs</p>
              <p className="mt-1 text-[17px] font-semibold text-[#1d1d1f] tabular-nums">
                {formatNumber(analytics?.activeBackfillJobs ?? 0)} live ·{" "}
                {formatNumber(analytics?.completedBackfillJobs ?? 0)} done
              </p>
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
                Safety & Traffic Controls
              </p>
              <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
                Runtime Gate Switches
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
        <div className="lg:col-span-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Pipeline Health
            </p>
            <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
              Queue & Runtime Status
            </h2>

            <div className="mt-4 border border-[#e5e5ea] rounded-2xl divide-y divide-[#e5e5ea] bg-white">
              <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[14px] text-[#1d1d1f] font-medium">Outbound DM Queue</p>
                  <p className="text-[12px] text-[#6e6e73]">Messages waiting or currently sending</p>
                </div>
                <span className="font-mono font-semibold text-[14px] text-[#1d1d1f] tabular-nums shrink-0">
                  {formatNumber(data.queue.queued)} / {formatNumber(data.queue.processing)}
                </span>
              </div>
              <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[14px] text-[#1d1d1f] font-medium">Delivered / Failed</p>
                  <p className="text-[12px] text-[#6e6e73]">Completed jobs vs failed retries</p>
                </div>
                <span className="font-mono font-semibold text-[14px] tabular-nums shrink-0">
                  <span className="text-[#1d1d1f]">{formatNumber(data.queue.sent)}</span>
                  {" / "}
                  <span className={data.queue.failed > 0 ? "text-[#dc2626]" : "text-[#1d1d1f]"}>
                    {formatNumber(data.queue.failed)}
                  </span>
                </span>
              </div>
              <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[14px] text-[#1d1d1f] font-medium">Webhook Buffer</p>
                  <p className="text-[12px] text-[#6e6e73]">In-memory bursts before DB write</p>
                </div>
                <span className="font-mono font-semibold text-[13px] text-[#1d1d1f] tabular-nums shrink-0">
                  {formatNumber(data.queue.ingestionBufferSize)} pending ({formatNumber(data.queue.totalFlushed)} saved)
                </span>
              </div>
              <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[14px] text-[#1d1d1f] font-medium">Duplicate Comment Filter</p>
                  <p className="text-[12px] text-[#6e6e73]">Prevents double-DMing same comment</p>
                </div>
                <span className="font-mono font-semibold text-[13px] text-[#1d1d1f] tabular-nums shrink-0">
                  {formatNumber(data.queue.dedupCacheSize)} keys · {formatNumber(data.queue.dedupDuplicatesDropped)} blocked
                </span>
              </div>
              <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[14px] text-[#1d1d1f] font-medium">Server Memory (Java {data.systemHealth.javaVersion})</p>
                  <p className="text-[12px] text-[#6e6e73]">Current JVM heap utilization</p>
                </div>
                <span className="font-mono font-semibold text-[13px] text-[#1d1d1f] tabular-nums shrink-0">
                  {data.systemHealth.usedMemoryMb} / {data.systemHealth.maxMemoryMb} MB ({memPct}%)
                </span>
              </div>
              <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[14px] text-[#1d1d1f] font-medium">Server Uptime</p>
                  <p className="text-[12px] text-[#6e6e73]">Continuous runtime since boot</p>
                </div>
                <span className="font-mono font-semibold text-[13px] text-[#1d1d1f] tabular-nums shrink-0">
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
              Live Activity Feed
            </p>
            <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
              Recent Auto-DMs Sent
            </h2>
          </div>
          <span className="text-[13px] text-[#6e6e73] tabular-nums">
            {formatNumber(data.totalSentDmRecords)} total logged DMs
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
                    <th className="py-3 px-5">Trigger Keyword</th>
                    <th className="py-3 px-5">Creator Account</th>
                    <th className="py-3 px-5 text-right">Sent</th>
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
