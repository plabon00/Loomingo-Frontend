"use client";

import { useState } from "react";
import { TopPerformersResponse } from "@/lib/admin-api";
import { PauseCircle, PlayCircle, Trash2, ShieldBan, ShieldCheck, Search } from "lucide-react";

type SortKey = "dms" | "followers" | "clicks" | "comments";

export function AdminPerformersTab({
  data,
  sortBy,
  onSortChange,
  onToggleAutomation,
  onDeleteAutomation,
  onBanUser,
  onUnbanUser,
}: {
  data: TopPerformersResponse | null;
  sortBy: SortKey;
  onSortChange: (s: SortKey) => void;
  onToggleAutomation: (mediaId: string) => Promise<void>;
  onDeleteAutomation: (mediaId: string) => Promise<void>;
  onBanUser: (uid: string, email: string) => Promise<void>;
  onUnbanUser: (uid: string) => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [autoQuery, setAutoQuery] = useState("");

  const run = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  if (!data) {
    return (
      <div className="py-16 text-center text-[14px] text-[#6e6e73]">
        Loading top performers...
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Top User Performers */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Leaderboard
            </p>
            <h2 className="text-[22px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
              Top Performing Users
            </h2>
            <p className="text-[13px] text-[#6e6e73] mt-0.5">
              Creators ranked by real DMs delivered, new followers gained via Follow Gate, and link click-through rate.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] p-1 self-start">
            {(
              [
                { id: "dms", label: "DMs Sent" },
                { id: "followers", label: "Followers" },
                { id: "clicks", label: "Link Clicks" },
                { id: "comments", label: "Triggers" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSortChange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
                  sortBy === opt.id
                    ? "bg-white text-[#1d1d1f] shadow-xs"
                    : "text-[#6e6e73] hover:text-[#1d1d1f]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-[#e5e5ea] rounded-2xl overflow-hidden bg-white">
          {data.topUsers.length === 0 ? (
            <div className="py-14 text-center text-[14px] text-[#6e6e73]">
              No users recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5e5ea] bg-[#fafafc] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                    <th className="py-3.5 px-5">#</th>
                    <th className="py-3.5 px-5">User / Instagram</th>
                    <th className="py-3.5 px-5 text-right">Active</th>
                    <th className="py-3.5 px-5 text-right">DMs Sent</th>
                    <th className="py-3.5 px-5 text-right">Final Goals</th>
                    <th className="py-3.5 px-5 text-right">Followers</th>
                    <th className="py-3.5 px-5 text-right">Clicks (CTR)</th>
                    <th className="py-3.5 px-5 text-right">Power Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e5ea] text-[14px]">
                  {data.topUsers.map((u, idx) => (
                    <tr key={u.uid} className="hover:bg-[#fafafc] transition-colors">
                      <td className="py-4 px-5 font-mono text-[12px] text-[#6e6e73] tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#1d1d1f]">
                            {u.name || u.email}
                          </span>
                          {u.banned && (
                            <span className="text-[11px] font-semibold text-[#dc2626]">
                              · Banned
                            </span>
                          )}
                        </div>
                        <div className="text-[12px] text-[#6e6e73]">
                          {u.email}
                          {u.instagramHandles.length > 0 && (
                            <span className="ml-2 text-[#1d1d1f] font-medium">
                              {u.instagramHandles.join(", ")}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-5 text-right font-mono tabular-nums">
                        {u.activeAutomationsCount}
                      </td>
                      <td className="py-4 px-5 text-right font-mono font-semibold tabular-nums text-[#1d1d1f]">
                        {u.totalDmsSent.toLocaleString()}
                      </td>
                      <td className="py-4 px-5 text-right font-mono tabular-nums">
                        {u.finalGoalDmsSent.toLocaleString()}
                      </td>
                      <td className="py-4 px-5 text-right font-mono tabular-nums text-[#16a34a] font-semibold">
                        +{u.followersGained.toLocaleString()}
                      </td>
                      <td className="py-4 px-5 text-right font-mono tabular-nums">
                        {u.linkClicks.toLocaleString()}{" "}
                        <span className="text-[11px] text-[#6e6e73]">
                          ({u.linkCtrPercent}%)
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        {u.banned ? (
                          <button
                            type="button"
                            disabled={busyId === u.uid}
                            onClick={() => run(u.uid, () => onUnbanUser(u.uid))}
                            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#d2d2d7] text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50"
                          >
                            <ShieldCheck className="size-3.5 text-[#16a34a]" />
                            Unban
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === u.uid}
                            onClick={() => run(u.uid, () => onBanUser(u.uid, u.email))}
                            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#fecaca] bg-[#fef2f2] text-[12px] font-medium text-[#dc2626] hover:bg-[#fee2e2] disabled:opacity-50"
                          >
                            <ShieldBan className="size-3.5" />
                            Ban
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Platform-wide Top Automations + Global Control */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Global Automation Control
            </p>
            <h2 className="text-[22px] font-semibold tracking-[-0.015em] text-[#1d1d1f] mt-1">
              Top Performing Automations ({data.topAutomations.length})
            </h2>
            <p className="text-[13px] text-[#6e6e73] mt-0.5">
              Best-converting reels/posts across the platform. Pause, resume, or delete any automation directly.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="size-4 text-[#6e6e73] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={autoQuery}
              onChange={(e) => setAutoQuery(e.target.value)}
              placeholder="Filter by post caption, @handle, email..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#d2d2d7] bg-white text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0066cc]"
            />
          </div>
        </div>

        <div className="border border-[#e5e5ea] rounded-2xl overflow-hidden bg-white">
          {data.topAutomations.length === 0 ? (
            <div className="py-14 text-center text-[14px] text-[#6e6e73]">
              No automations created on the platform yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5e5ea] bg-[#fafafc] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                    <th className="py-3.5 px-5">Automation / Post</th>
                    <th className="py-3.5 px-5">Owner</th>
                    <th className="py-3.5 px-5">State</th>
                    <th className="py-3.5 px-5 text-right">Triggers</th>
                    <th className="py-3.5 px-5 text-right">DMs / Goals</th>
                    <th className="py-3.5 px-5 text-right">Followers</th>
                    <th className="py-3.5 px-5 text-right">Clicks</th>
                    <th className="py-3.5 px-5 text-right">Override</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e5ea] text-[14px]">
                  {data.topAutomations
                    .filter((a) => {
                      const q = autoQuery.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (a.caption || "").toLowerCase().includes(q) ||
                        a.mediaId.toLowerCase().includes(q) ||
                        (a.igHandle || "").toLowerCase().includes(q) ||
                        (a.ownerEmail || "").toLowerCase().includes(q)
                      );
                    })
                    .map((a) => (
                    <tr key={a.mediaId} className="hover:bg-[#fafafc] transition-colors">
                      <td className="py-4 px-5 max-w-[260px]">
                        <div className="font-medium text-[#1d1d1f] truncate">
                          {a.caption || a.mediaId}
                        </div>
                        <div className="font-mono text-[11px] text-[#6e6e73] mt-0.5 truncate">
                          {a.universal ? "ANY-POST UNIVERSAL RULE" : a.mediaId}
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <div className="text-[13px] font-medium text-[#1d1d1f]">
                          {a.igHandle || a.igUserId || "—"}
                        </div>
                        <div className="text-[12px] text-[#6e6e73]">
                          {a.ownerEmail || "—"}
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                            a.active ? "text-[#16a34a]" : "text-[#6e6e73]"
                          }`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${
                              a.active ? "bg-[#16a34a]" : "bg-[#86868b]"
                            }`}
                          />
                          {a.active ? "Active" : "Paused"}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right font-mono tabular-nums">
                        {a.commentsTriggered}
                      </td>
                      <td className="py-4 px-5 text-right font-mono tabular-nums">
                        {a.dmsSent} / {a.finalGoalDmsSent}
                      </td>
                      <td className="py-4 px-5 text-right font-mono tabular-nums text-[#16a34a] font-medium">
                        +{a.followersGained}
                      </td>
                      <td className="py-4 px-5 text-right font-mono tabular-nums">
                        {a.linkClicks}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === a.mediaId}
                            onClick={() => run(a.mediaId, () => onToggleAutomation(a.mediaId))}
                            className="h-8 px-2.5 rounded-lg border border-[#d2d2d7] text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            {a.active ? (
                              <>
                                <PauseCircle className="size-3.5 text-[#d97706]" />
                                Pause
                              </>
                            ) : (
                              <>
                                <PlayCircle className="size-3.5 text-[#16a34a]" />
                                Resume
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === a.mediaId}
                            onClick={() => {
                              if (window.confirm(`Permanently delete automation "${a.caption || a.mediaId}"?`)) {
                                run(a.mediaId, () => onDeleteAutomation(a.mediaId));
                              }
                            }}
                            title="Force delete automation"
                            className="size-8 rounded-lg border border-[#e5e5ea] text-[#6e6e73] hover:text-[#dc2626] hover:border-[#fecaca] inline-flex items-center justify-center disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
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
    </div>
  );
}
