"use client";

import { useState } from "react";
import { AdminUserSummary } from "@/lib/admin-api";
import { Search, ShieldBan, ShieldCheck, Trash2, X } from "lucide-react";

export function AdminUsersTab({
  users,
  search,
  statusFilter,
  onSearchChange,
  onStatusChange,
  onBanUser,
  onUnbanUser,
  onDeleteUser,
}: {
  users: AdminUserSummary[];
  search: string;
  statusFilter: "all" | "active" | "banned";
  onSearchChange: (v: string) => void;
  onStatusChange: (v: "all" | "active" | "banned") => void;
  onBanUser: (uid: string, reason: string, blacklistIdentifiers: boolean) => Promise<void>;
  onUnbanUser: (uid: string) => Promise<void>;
  onDeleteUser: (uid: string, blacklistIdentifiers: boolean) => Promise<void>;
}) {
  const [banTarget, setBanTarget] = useState<AdminUserSummary | null>(null);
  const [banReason, setBanReason] = useState("");
  const [blacklistIds, setBlacklistIds] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const submitBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banTarget) return;
    setBusyUid(banTarget.uid);
    try {
      await onBanUser(banTarget.uid, banReason, blacklistIds);
      setBanTarget(null);
      setBanReason("");
    } finally {
      setBusyUid(null);
    }
  };

  const handleUnban = async (uid: string) => {
    setBusyUid(uid);
    try {
      await onUnbanUser(uid);
    } finally {
      setBusyUid(null);
    }
  };

  const handleDelete = async (u: AdminUserSummary) => {
    if (!window.confirm(`Permanently delete Loomingo account ${u.email} (${u.uid}) and blacklist their email/phone?`)) {
      return;
    }
    setBusyUid(u.uid);
    try {
      await onDeleteUser(u.uid, true);
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#1d1d1f]">
          User Directory
        </h2>
        <p className="text-[13px] text-[#6e6e73] mt-0.5">
          Search Loomingo users, check linked Instagram handles, or ban / remove abusive accounts across the platform.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="size-4 text-[#6e6e73] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by email, phone, name, UID, or @handle..."
            className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0066cc]"
          />
        </div>

        <div className="inline-flex rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] p-1 self-start">
          {(["all", "active", "banned"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => onStatusChange(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium capitalize transition-colors ${
                statusFilter === tab
                  ? "bg-white text-[#1d1d1f] shadow-xs"
                  : "text-[#6e6e73] hover:text-[#1d1d1f]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="border border-[#e5e5ea] rounded-2xl overflow-hidden bg-white">
        {users.length === 0 ? (
          <div className="py-14 text-center text-[14px] text-[#6e6e73]">
            No Loomingo users match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e5e5ea] bg-[#fafafc] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                  <th className="py-3.5 px-5">User</th>
                  <th className="py-3.5 px-5">Phone / UID</th>
                  <th className="py-3.5 px-5">Instagram</th>
                  <th className="py-3.5 px-5 text-right">Active Rules</th>
                  <th className="py-3.5 px-5 text-right">DMs Sent</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5ea] text-[14px]">
                {users.map((u) => (
                  <tr key={u.uid} className="hover:bg-[#fafafc] transition-colors">
                    <td className="py-4 px-5">
                      <div className="font-medium text-[#1d1d1f]">{u.name || "Unnamed User"}</div>
                      <div className="text-[13px] text-[#6e6e73]">{u.email}</div>
                    </td>
                    <td className="py-4 px-5">
                      <div className="text-[13px] text-[#1d1d1f] tabular-nums">
                        {u.phone || <span className="text-[#86868b]">No phone</span>}
                      </div>
                      <div className="font-mono text-[11px] text-[#6e6e73] mt-0.5">{u.uid}</div>
                    </td>
                    <td className="py-4 px-5">
                      {u.instagramHandles.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {u.instagramHandles.map((h) => (
                            <span
                              key={h}
                              className="px-2 py-0.5 rounded-md bg-[#f5f5f7] text-[12px] font-medium text-[#1d1d1f]"
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[13px] text-[#86868b]">Not connected</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right font-mono tabular-nums text-[#1d1d1f]">
                      {u.activeAutomationsCount}
                    </td>
                    <td className="py-4 px-5 text-right font-mono tabular-nums text-[#1d1d1f]">
                      {u.totalDmsSent}
                    </td>
                    <td className="py-4 px-5">
                      {u.banned ? (
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#dc2626]">
                            <span className="size-1.5 rounded-full bg-[#dc2626]" />
                            Banned
                          </span>
                          {u.banReason && (
                            <p className="text-[12px] text-[#6e6e73] mt-0.5 max-w-[180px] truncate" title={u.banReason}>
                              {u.banReason}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#16a34a]">
                          <span className="size-1.5 rounded-full bg-[#16a34a]" />
                          Active
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {u.banned ? (
                          <button
                            type="button"
                            disabled={busyUid === u.uid}
                            onClick={() => handleUnban(u.uid)}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#d2d2d7] bg-white text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50"
                          >
                            <ShieldCheck className="size-3.5 text-[#16a34a]" />
                            Unban
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyUid === u.uid}
                            onClick={() => {
                              setBanTarget(u);
                              setBanReason("");
                              setBlacklistIds(true);
                            }}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#fecaca] bg-[#fef2f2] text-[12px] font-medium text-[#dc2626] hover:bg-[#fee2e2] disabled:opacity-50"
                          >
                            <ShieldBan className="size-3.5" />
                            Ban
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyUid === u.uid}
                          onClick={() => handleDelete(u)}
                          title="Delete user permanently"
                          className="inline-flex items-center justify-center size-8 rounded-lg border border-[#e5e5ea] text-[#6e6e73] hover:text-[#dc2626] hover:border-[#fecaca] disabled:opacity-50"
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

      {/* Ban Account Modal */}
      {banTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4"
          onClick={() => setBanTarget(null)}
        >
          <form
            onSubmit={submitBan}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#e5e5ea] rounded-2xl p-6 shadow-xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#dc2626]">
                  Suspend Account
                </p>
                <h3 className="text-[20px] font-semibold text-[#1d1d1f] mt-1">
                  Ban {banTarget.email}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="p-1.5 rounded-lg text-[#6e6e73] hover:bg-[#f5f5f7]"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="text-[13px] text-[#4b4b50]">
              This immediately disables their Firebase login, pauses all active automations,
              and cancels any queued Auto-DMs.
            </p>

            <div>
              <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1.5">
                Reason
              </label>
              <input
                type="text"
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="e.g. Spam / Terms violation / Abuse"
                className="w-full h-10 px-3 rounded-xl border border-[#d2d2d7] text-[14px] focus:outline-none focus:border-[#0066cc]"
              />
            </div>

            <label className="flex items-start gap-2.5 text-[13px] text-[#1d1d1f] cursor-pointer">
              <input
                type="checkbox"
                checked={blacklistIds}
                onChange={(e) => setBlacklistIds(e.target.checked)}
                className="mt-0.5 size-4 accent-[#0066cc]"
              />
              <span>
                Also blacklist their email ({banTarget.email})
                {banTarget.phone ? ` and phone (${banTarget.phone})` : ""} from re-registering
              </span>
            </label>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="h-9 px-4 rounded-xl border border-[#d2d2d7] text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyUid === banTarget.uid}
                className="h-9 px-4 rounded-xl bg-[#dc2626] text-white text-[13px] font-medium hover:bg-[#b91c1c] disabled:opacity-50"
              >
                {busyUid === banTarget.uid ? "Banning..." : "Confirm Ban"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
