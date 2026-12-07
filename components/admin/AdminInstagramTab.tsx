"use client";

import { useState } from "react";
import { AdminInstagramAccountSummary, DispatchMode } from "@/lib/admin-api";
import { Search, PauseCircle, PlayCircle, RefreshCw, Trash2, ShieldAlert } from "lucide-react";

export function AdminInstagramTab({
  accounts,
  search,
  onSearchChange,
  onToggleSubscription,
  onPauseAutomations,
  onVerifyToken,
  onUpdateFloodControl,
  onForceRemove,
}: {
  accounts: AdminInstagramAccountSummary[];
  search: string;
  onSearchChange: (v: string) => void;
  onToggleSubscription: (igUserId: string, suspend: boolean) => Promise<void>;
  onPauseAutomations: (igUserId: string) => Promise<void>;
  onVerifyToken: (igUserId: string) => Promise<void>;
  onUpdateFloodControl: (igUserId: string, mode: DispatchMode, clearCooldown?: boolean) => Promise<void>;
  onForceRemove: (igUserId: string) => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#1d1d1f]">
          Connected Instagram Accounts
        </h2>
        <p className="text-[13px] text-[#6e6e73] mt-0.5">
          Verify Meta access tokens, control anti-spam Flood Control speed (Standard / Slow Mode), suspend accounts, or pause all rules.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="size-4 text-[#6e6e73] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by @handle, IG User ID, or owner email..."
            className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0066cc]"
          />
        </div>
        <div className="text-[13px] text-[#6e6e73] tabular-nums">
          {accounts.length} connected account{accounts.length === 1 ? "" : "s"}
        </div>
      </div>

      <div className="border border-[#e5e5ea] rounded-2xl overflow-hidden bg-white">
        {accounts.length === 0 ? (
          <div className="py-14 text-center text-[14px] text-[#6e6e73]">
            No Instagram accounts found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e5e5ea] bg-[#fafafc] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                  <th className="py-3.5 px-5">Instagram Account</th>
                  <th className="py-3.5 px-5">Owner</th>
                  <th className="py-3.5 px-5">Token & State</th>
                  <th className="py-3.5 px-5 text-right">Rules / DMs / Queue</th>
                  <th className="py-3.5 px-5">Flood Control</th>
                  <th className="py-3.5 px-5 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5ea] text-[14px]">
                {accounts.map((acc) => {
                  const isSuspended = acc.subscriptionStatus === "CANCELLED";
                  const tokenInvalid = acc.tokenStatus === "EXPIRED_OR_INVALID";
                  const disabled = busyId === acc.igUserId;

                  return (
                    <tr key={acc.igUserId} className="hover:bg-[#fafafc] transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-medium text-[#1d1d1f]">
                          @{acc.name || "unknown"}
                        </div>
                        <div className="font-mono text-[11px] text-[#6e6e73] mt-0.5">
                          ID: {acc.igUserId}
                        </div>
                        {acc.followersCount != null && (
                          <div className="text-[12px] text-[#6e6e73] tabular-nums mt-0.5">
                            {acc.followersCount.toLocaleString()} followers
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-5">
                        <div className="text-[13px] text-[#1d1d1f]">
                          {acc.ownerEmail || "—"}
                        </div>
                        {acc.ownerBanned && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#dc2626] mt-0.5">
                            <ShieldAlert className="size-3" /> Owner Banned
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5 space-y-1">
                        <div className="flex items-center gap-1.5 text-[12px] font-medium">
                          <span
                            className={`size-1.5 rounded-full ${
                              tokenInvalid ? "bg-[#dc2626]" : "bg-[#16a34a]"
                            }`}
                          />
                          <span className={tokenInvalid ? "text-[#dc2626]" : "text-[#1d1d1f]"}>
                            {tokenInvalid ? "Token Expired" : "Token Valid"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[12px]">
                          <span
                            className={`size-1.5 rounded-full ${
                              isSuspended ? "bg-[#d97706]" : "bg-[#16a34a]"
                            }`}
                          />
                          <span className={isSuspended ? "text-[#d97706] font-medium" : "text-[#6e6e73]"}>
                            {isSuspended ? "Suspended" : "Dispatch Active"}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-5 text-right font-mono text-[13px] tabular-nums text-[#1d1d1f]">
                        <div>{acc.activeAutomationsCount} active</div>
                        <div className="text-[#6e6e73]">{acc.totalDmsSent} sent · {acc.queueDepth} queued</div>
                      </td>

                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2">
                          <select
                            value={acc.dispatchMode}
                            disabled={disabled}
                            onChange={(e) =>
                              run(acc.igUserId, () =>
                                onUpdateFloodControl(acc.igUserId, e.target.value as DispatchMode)
                              )
                            }
                            className="h-8 px-2.5 rounded-lg border border-[#d2d2d7] bg-white text-[12px] font-medium text-[#1d1d1f] focus:outline-none focus:border-[#0066cc]"
                          >
                            <option value="STANDARD">STANDARD</option>
                            <option value="SUPER_SLOW">SUPER_SLOW</option>
                            <option value="ADAPTIVE">ADAPTIVE</option>
                          </select>
                          {acc.inCooldown && (
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() =>
                                run(acc.igUserId, () =>
                                  onUpdateFloodControl(acc.igUserId, acc.dispatchMode, true)
                                )
                              }
                              className="h-8 px-2.5 rounded-lg bg-[#fef3c7] text-[#92400e] text-[11px] font-medium hover:bg-[#fde68a]"
                            >
                              Clear Cooldown
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => run(acc.igUserId, () => onVerifyToken(acc.igUserId))}
                            title="Live-verify IG token with Meta"
                            className="h-8 px-2.5 rounded-lg border border-[#d2d2d7] text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            <RefreshCw className={`size-3 ${disabled ? "animate-spin" : ""}`} />
                            Verify
                          </button>
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() =>
                              run(acc.igUserId, () => onToggleSubscription(acc.igUserId, !isSuspended))
                            }
                            className="h-8 px-2.5 rounded-lg border border-[#d2d2d7] text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            {isSuspended ? (
                              <>
                                <PlayCircle className="size-3.5 text-[#16a34a]" />
                                Activate
                              </>
                            ) : (
                              <>
                                <PauseCircle className="size-3.5 text-[#d97706]" />
                                Suspend
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => run(acc.igUserId, () => onPauseAutomations(acc.igUserId))}
                            className="h-8 px-2.5 rounded-lg border border-[#d2d2d7] text-[12px] font-medium text-[#4b4b50] hover:bg-[#f5f5f7] disabled:opacity-50"
                          >
                            Pause Rules
                          </button>
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Force-remove @${acc.name || acc.igUserId} and all its automations?`
                                )
                              ) {
                                run(acc.igUserId, () => onForceRemove(acc.igUserId));
                              }
                            }}
                            title="Force remove Instagram account"
                            className="size-8 rounded-lg border border-[#e5e5ea] text-[#6e6e73] hover:text-[#dc2626] hover:border-[#fecaca] inline-flex items-center justify-center disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
