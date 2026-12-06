"use client";

import { useState } from "react";
import { BannedIdentifier, BanTargetType } from "@/lib/admin-api";
import { Ban, Trash2 } from "lucide-react";

const TYPE_LABELS: Record<BanTargetType, string> = {
  EMAIL: "Email Address",
  PHONE: "Phone Number",
  UID: "Loomingo UID",
  IG_USER_ID: "Instagram User ID",
};

export function AdminBlacklistTab({
  bans,
  onCreateBan,
  onRemoveBan,
}: {
  bans: BannedIdentifier[];
  onCreateBan: (payload: {
    type: BanTargetType;
    value: string;
    reason: string;
    cascadeUsers: boolean;
  }) => Promise<void>;
  onRemoveBan: (id: number) => Promise<void>;
}) {
  const [type, setType] = useState<BanTargetType>("EMAIL");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [cascadeUsers, setCascadeUsers] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    setSubmitting(true);
    try {
      await onCreateBan({ type, value: value.trim(), reason: reason.trim(), cascadeUsers });
      setValue("");
      setReason("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (id: number) => {
    setRemovingId(id);
    try {
      await onRemoveBan(id);
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
      {/* Left: Add Platform Ban Form */}
      <div className="lg:col-span-4">
        <form
          onSubmit={handleSubmit}
          className="border border-[#e5e5ea] rounded-2xl p-6 bg-[#f5f5f7] space-y-4"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Platform Rule
            </p>
            <h2 className="text-[20px] font-semibold text-[#1d1d1f] mt-1">
              Ban Email, Phone, or Account
            </h2>
            <p className="text-[13px] text-[#4b4b50] mt-1">
              Blocks signups, logins, profile updates, and Instagram connections matching this identifier.
            </p>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1.5">
              Identifier Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as BanTargetType)}
              className="w-full h-10 px-3 rounded-xl border border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] focus:outline-none focus:border-[#0066cc]"
            >
              <option value="EMAIL">Email Address</option>
              <option value="PHONE">Phone Number</option>
              <option value="UID">Loomingo UID</option>
              <option value="IG_USER_ID">Instagram User ID</option>
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1.5">
              {TYPE_LABELS[type]}
            </label>
            <input
              type="text"
              required
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={
                type === "EMAIL"
                  ? "user@example.com"
                  : type === "PHONE"
                    ? "+91 98765 43210"
                    : type === "UID"
                      ? "Firebase UID"
                      : "Instagram igUserId"
              }
              className="w-full h-10 px-3 rounded-xl border border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0066cc]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1.5">
              Reason (optional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Abuse / Chargeback / Spam"
              className="w-full h-10 px-3 rounded-xl border border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0066cc]"
            />
          </div>

          <label className="flex items-start gap-2.5 text-[13px] text-[#1d1d1f] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={cascadeUsers}
              onChange={(e) => setCascadeUsers(e.target.checked)}
              className="mt-0.5 size-4 accent-[#0066cc]"
            />
            <span>Immediately ban any existing Loomingo user or IG account matching this value</span>
          </label>

          <button
            type="submit"
            disabled={submitting || !value.trim()}
            className="w-full h-10 rounded-xl bg-[#dc2626] text-white text-[14px] font-medium hover:bg-[#b91c1c] transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <Ban className="size-4" />
            {submitting ? "Applying Ban..." : "Ban From Platform"}
          </button>
        </form>
      </div>

      {/* Right: Active Blacklist Table */}
      <div className="lg:col-span-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Active Enforcement
            </p>
            <h2 className="text-[22px] font-semibold text-[#1d1d1f] mt-1">
              Blacklisted Identifiers ({bans.length})
            </h2>
          </div>
        </div>

        <div className="border border-[#e5e5ea] rounded-2xl overflow-hidden bg-white">
          {bans.length === 0 ? (
            <div className="py-14 text-center text-[14px] text-[#6e6e73]">
              No blacklisted emails, phone numbers, or IDs yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5e5ea] bg-[#fafafc] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                    <th className="py-3 px-5">Type</th>
                    <th className="py-3 px-5">Value</th>
                    <th className="py-3 px-5">Reason</th>
                    <th className="py-3 px-5">Banned By</th>
                    <th className="py-3 px-5 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e5ea] text-[14px]">
                  {bans.map((b) => (
                    <tr key={b.id} className="hover:bg-[#fafafc] transition-colors">
                      <td className="py-3.5 px-5">
                        <span className="inline-flex px-2 py-0.5 rounded-md bg-[#f5f5f7] font-mono text-[11px] font-semibold text-[#1d1d1f]">
                          {b.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#1d1d1f]">
                          {b.displayValue || b.normalizedValue}
                        </div>
                        {b.displayValue !== b.normalizedValue && (
                          <div className="font-mono text-[11px] text-[#6e6e73]">
                            {b.normalizedValue}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-[#4b4b50]">
                        {b.reason || "—"}
                      </td>
                      <td className="py-3.5 px-5 text-[13px] text-[#6e6e73]">
                        {b.bannedBy || "admin"}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          disabled={removingId === b.id}
                          onClick={() => handleRemove(b.id)}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#d2d2d7] text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50"
                        >
                          <Trash2 className="size-3.5 text-[#6e6e73]" />
                          Lift Ban
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
