"use client";

import { useState, useEffect, useCallback } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider, User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { toast } from "sonner";
import {
  AdminAuditEntry,
  adminFetch,
  AdminInstagramAccountSummary,
  AdminQueueItem,
  AdminSession,
  AdminUserSummary,
  BannedIdentifier,
  BanTargetType,
  DashboardResponse,
  DispatchMode,
  PendingMessageStatus,
  ServerControlSnapshot,
  setStoredAdminKey,
  TopPerformersResponse,
} from "@/lib/admin-api";
import { AdminOverviewTab } from "./AdminOverviewTab";
import { AdminUsersTab } from "./AdminUsersTab";
import { AdminBlacklistTab } from "./AdminBlacklistTab";
import { AdminInstagramTab } from "./AdminInstagramTab";
import { AdminServerQueueTab } from "./AdminServerQueueTab";
import { AdminPerformersTab } from "./AdminPerformersTab";
import { Lock, RefreshCw, LogOut, ArrowLeft } from "lucide-react";
import Link from "next/link";

type TabId = "overview" | "performers" | "users" | "blacklist" | "instagram" | "server";

export function AdminDashboardClient() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<AdminSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [adminKeyInput, setAdminKeyInput] = useState("");
  const [unlocking, setUnlocking] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [loadingData, setLoadingData] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [userStatus, setUserStatus] = useState<"all" | "active" | "banned">("all");

  const [bans, setBans] = useState<BannedIdentifier[]>([]);
  const [igAccounts, setIgAccounts] = useState<AdminInstagramAccountSummary[]>([]);
  const [igSearch, setIgSearch] = useState("");

  const [queueItems, setQueueItems] = useState<AdminQueueItem[]>([]);
  const [queueStatusFilter, setQueueStatusFilter] = useState<PendingMessageStatus | "ALL">("ALL");
  const [topPerformers, setTopPerformers] = useState<TopPerformersResponse | null>(null);
  const [performersSort, setPerformersSort] = useState<"dms" | "followers" | "clicks" | "comments">("dms");
  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const verifySession = useCallback(async (explicitKey?: string) => {
    setCheckingAuth(true);
    try {
      const res = await adminFetch<AdminSession>("/api/admin/session", {}, explicitKey);
      setSession(res);
      return res.authorized;
    } catch {
      setSession({ authorized: false, signedIn: Boolean(auth.currentUser) });
      return false;
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    if (authReady) {
      verifySession();
    }
  }, [authReady, firebaseUser, verifySession]);

  const loadAll = useCallback(async () => {
    if (!session?.authorized) return;
    setLoadingData(true);
    try {
      const userParams = new URLSearchParams();
      if (userSearch.trim()) userParams.set("search", userSearch.trim());
      userParams.set("status", userStatus);

      const igParams = new URLSearchParams();
      if (igSearch.trim()) igParams.set("search", igSearch.trim());

      const qParams = new URLSearchParams();
      if (queueStatusFilter !== "ALL") qParams.set("status", queueStatusFilter);

      const [dash, uList, bList, igList, qList, perfData, auditList] = await Promise.all([
        adminFetch<DashboardResponse>("/api/admin/dashboard"),
        adminFetch<AdminUserSummary[]>(`/api/admin/users?${userParams.toString()}`),
        adminFetch<BannedIdentifier[]>("/api/admin/bans"),
        adminFetch<AdminInstagramAccountSummary[]>(`/api/admin/instagram-accounts?${igParams.toString()}`),
        adminFetch<AdminQueueItem[]>(`/api/admin/queue/messages?${qParams.toString()}`),
        adminFetch<TopPerformersResponse>(`/api/admin/top-performers?sortBy=${performersSort}`),
        adminFetch<AdminAuditEntry[]>("/api/admin/audit-logs"),
      ]);

      setDashboard(dash);
      setUsers(uList);
      setBans(bList);
      setIgAccounts(igList);
      setQueueItems(qList);
      setTopPerformers(perfData);
      setAuditLogs(auditList);
    } catch (err: any) {
      toast.error(err.message || "Failed to load admin telemetry.");
    } finally {
      setLoadingData(false);
    }
  }, [session?.authorized, userSearch, userStatus, igSearch, queueStatusFilter, performersSort]);

  useEffect(() => {
    if (session?.authorized) {
      loadAll();
    }
  }, [session?.authorized, loadAll]);

  const handleKeyUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminKeyInput.trim()) return;
    setUnlocking(true);
    try {
      setStoredAdminKey(adminKeyInput.trim());
      const ok = await verifySession(adminKeyInput.trim());
      if (ok) {
        toast.success("Admin session unlocked");
        setAdminKeyInput("");
      } else {
        setStoredAdminKey("");
        toast.error("Invalid Admin Key");
      }
    } finally {
      setUnlocking(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setUnlocking(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      const ok = await verifySession();
      if (!ok) {
        toast.error("This Google account is not in ADMIN_EMAILS / ADMIN_UIDS. Use your Admin Key or add this email.");
      }
    } catch (err: any) {
      toast.error(err.message || "Google sign-in failed");
    } finally {
      setUnlocking(false);
    }
  };

  const handleLock = async () => {
    setStoredAdminKey("");
    if (auth.currentUser) {
      await signOut(auth);
    }
    setSession({ authorized: false, signedIn: false });
    setDashboard(null);
  };

  // --- Action Handlers ---
  const handleUpdateControls = async (patch: Partial<ServerControlSnapshot>) => {
    const updated = await adminFetch<ServerControlSnapshot>("/api/admin/server-controls", {
      method: "PUT",
      body: JSON.stringify(patch),
    });
    setDashboard((prev) => (prev ? { ...prev, serverControls: updated } : prev));
    toast.success("Server controls updated");
  };

  const handleBanUser = async (uid: string, reason: string, blacklistIdentifiers: boolean) => {
    await adminFetch(`/api/admin/users/${encodeURIComponent(uid)}/ban`, {
      method: "POST",
      body: JSON.stringify({ reason, blacklistIdentifiers }),
    });
    toast.success("User banned across platform");
    await loadAll();
  };

  const handleUnbanUser = async (uid: string) => {
    await adminFetch(`/api/admin/users/${encodeURIComponent(uid)}/unban`, { method: "POST" });
    toast.success("User unbanned");
    await loadAll();
  };

  const handleDeleteUser = async (uid: string, blacklistIdentifiers: boolean) => {
    await adminFetch(
      `/api/admin/users/${encodeURIComponent(uid)}?blacklistIdentifiers=${blacklistIdentifiers}`,
      { method: "DELETE" }
    );
    toast.success("User deleted");
    await loadAll();
  };

  const handleCreateBan = async (payload: {
    type: BanTargetType;
    value: string;
    reason: string;
    cascadeUsers: boolean;
  }) => {
    const res = await adminFetch<{ affectedUsers: number; affectedAccounts: number }>(
      "/api/admin/bans",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    toast.success(
      `Blacklisted ${payload.type.toLowerCase()} (affected ${res.affectedUsers} user(s), ${res.affectedAccounts} IG account(s))`
    );
    await loadAll();
  };

  const handleRemoveBan = async (id: number) => {
    await adminFetch(`/api/admin/bans/${id}`, { method: "DELETE" });
    toast.success("Blacklist entry removed");
    await loadAll();
  };

  const handleToggleIgSubscription = async (igUserId: string, suspend: boolean) => {
    await adminFetch(
      `/api/admin/instagram-accounts/${encodeURIComponent(igUserId)}/${suspend ? "suspend" : "activate"}`,
      { method: "POST" }
    );
    toast.success(suspend ? "Instagram account suspended" : "Instagram account activated");
    await loadAll();
  };

  const handlePauseAccountAutomations = async (igUserId: string) => {
    const res = await adminFetch<{ pausedAutomations: number }>(
      `/api/admin/instagram-accounts/${encodeURIComponent(igUserId)}/pause-automations`,
      { method: "POST" }
    );
    toast.success(`Paused ${res.pausedAutomations} automation(s)`);
    await loadAll();
  };

  const handleVerifyToken = async (igUserId: string) => {
    const res = await adminFetch<{ valid: boolean }>(
      `/api/admin/instagram-accounts/${encodeURIComponent(igUserId)}/verify-token`,
      { method: "POST" }
    );
    toast[res.valid ? "success" : "error"](
      res.valid ? "Instagram token is valid" : "Instagram token is expired or invalid"
    );
    await loadAll();
  };

  const handleUpdateFloodControl = async (
    igUserId: string,
    mode: DispatchMode,
    clearCooldown?: boolean
  ) => {
    await adminFetch(
      `/api/admin/instagram-accounts/${encodeURIComponent(igUserId)}/flood-control`,
      {
        method: "PUT",
        body: JSON.stringify({ dispatchMode: mode, clearCooldown: Boolean(clearCooldown) }),
      }
    );
    toast.success(clearCooldown ? "Cooldown cleared" : `Flood control set to ${mode}`);
    await loadAll();
  };

  const handleForceRemoveIg = async (igUserId: string) => {
    await adminFetch(`/api/admin/instagram-accounts/${encodeURIComponent(igUserId)}`, {
      method: "DELETE",
    });
    toast.success("Instagram account removed");
    await loadAll();
  };

  const handleRetryFailed = async () => {
    const res = await adminFetch<{ retried: number }>("/api/admin/queue/retry-failed", {
      method: "POST",
    });
    toast.success(`Re-queued ${res.retried} failed message(s)`);
    await loadAll();
  };

  const handlePurgeStatus = async (status: PendingMessageStatus) => {
    const res = await adminFetch<{ deleted: number }>(
      `/api/admin/queue/purge?status=${status}`,
      { method: "POST" }
    );
    toast.success(`Purged ${res.deleted} ${status} message(s)`);
    await loadAll();
  };

  const handleFlushBuffer = async () => {
    const res = await adminFetch<{ beforePending: number; afterPending: number }>(
      "/api/admin/server/flush-buffer",
      { method: "POST" }
    );
    toast.success(`Flushed ingestion buffer (${res.beforePending} → ${res.afterPending})`);
    await loadAll();
  };

  const handleClearDedup = async () => {
    const res = await adminFetch<{ clearedEntries: number }>(
      "/api/admin/server/clear-dedup-cache",
      { method: "POST" }
    );
    toast.success(`Cleared ${res.clearedEntries} dedup entries`);
    await loadAll();
  };

  const handleRefreshTokens = async () => {
    await adminFetch("/api/admin/server/refresh-tokens", { method: "POST" });
    toast.success("Token refresh scan completed");
    await loadAll();
  };

  const handleClearCaches = async () => {
    const res = await adminFetch<{ clearedCaches: string[] }>(
      "/api/admin/server/clear-caches",
      { method: "POST" }
    );
    toast.success(`Cleared caches: ${res.clearedCaches.join(", ") || "none"}`);
    await loadAll();
  };

  const handleToggleAnyAutomation = async (mediaId: string) => {
    const res = await adminFetch<{ active: boolean }>(
      `/api/admin/automations/${encodeURIComponent(mediaId)}/toggle`,
      { method: "PATCH" }
    );
    toast.success(res.active ? "Automation resumed" : "Automation paused");
    await loadAll();
  };

  const handleDeleteAnyAutomation = async (mediaId: string) => {
    await adminFetch(`/api/admin/automations/${encodeURIComponent(mediaId)}`, {
      method: "DELETE",
    });
    toast.success("Automation deleted");
    await loadAll();
  };

  const handleRetrySingleQueue = async (id: number) => {
    await adminFetch(`/api/admin/queue/messages/${id}/retry`, { method: "POST" });
    toast.success(`Re-queued job #${id}`);
    await loadAll();
  };

  const handleCancelSingleQueue = async (id: number) => {
    await adminFetch(`/api/admin/queue/messages/${id}/cancel`, { method: "POST" });
    toast.success(`Cancelled job #${id}`);
    await loadAll();
  };

  const handleSnapshotFollowers = async () => {
    await adminFetch("/api/admin/server/snapshot-followers", { method: "POST" });
    toast.success("Follower counts synced from Instagram");
    await loadAll();
  };

  const handleClearAllCooldowns = async () => {
    const res = await adminFetch<{ cleared: number }>("/api/admin/server/clear-all-cooldowns", {
      method: "POST",
    });
    toast.success(`Cleared ${res.cleared} account cooldown(s)`);
    await loadAll();
  };

  // --- Gate Screen ---
  if (checkingAuth && !session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[14px] text-[#6e6e73]">
        Verifying administrator access...
      </div>
    );
  }

  if (!session?.authorized) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#e5e5ea] rounded-2xl p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src="/icon.png" alt="Loomingo" className="h-6 w-auto" />
              <span className="text-[13px] font-semibold tracking-tight text-[#1d1d1f]">
                Loomingo Control
              </span>
            </div>
            <Link href="/home-page" className="text-[12px] text-[#0066cc] hover:underline">
              Back to app
            </Link>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
              Restricted Access
            </p>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f] mt-1">
              Administrator Sign-In
            </h1>
            <p className="text-[14px] text-[#4b4b50] mt-2">
              Unlock with your configured Admin Key or sign in with an allowlisted Google admin account.
            </p>
          </div>

          <form onSubmit={handleKeyUnlock} className="space-y-3">
            <label className="block text-[12px] font-medium text-[#1d1d1f]">
              Admin Key
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                value={adminKeyInput}
                onChange={(e) => setAdminKeyInput(e.target.value)}
                placeholder="Enter X-Admin-Key"
                className="flex-1 h-10 px-3.5 rounded-xl border border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] focus:outline-none focus:border-[#0066cc]"
              />
              <button
                type="submit"
                disabled={unlocking || !adminKeyInput.trim()}
                className="h-10 px-4 rounded-xl bg-[#1d1d1f] text-white text-[13px] font-medium hover:bg-[#333336] disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Lock className="size-3.5" />
                Unlock
              </button>
            </div>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#e5e5ea]" />
            <span className="px-3 text-[11px] uppercase tracking-[0.12em] text-[#86868b]">or</span>
            <div className="flex-grow border-t border-[#e5e5ea]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={unlocking}
            className="w-full h-10 rounded-xl border border-[#d2d2d7] bg-white text-[14px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors disabled:opacity-50"
          >
            {firebaseUser ? `Signed in as ${firebaseUser.email} (Switch Google Account)` : "Continue with Google"}
          </button>
        </div>
      </div>
    );
  }

  const controls = dashboard?.serverControls;
  const serverPausedAny =
    controls?.maintenanceMode || controls?.autodmDispatchPaused || controls?.webhooksPaused;

  const tabs: Array<{ id: TabId; label: string; count?: number }> = [
    { id: "overview", label: "Overview" },
    { id: "performers", label: "Top Performers", count: topPerformers?.topUsers.length },
    { id: "users", label: "Users", count: dashboard?.totalUsers },
    { id: "blacklist", label: "Bans & Blacklist", count: bans.length },
    { id: "instagram", label: "Instagram", count: dashboard?.totalConnectedInstagramAccounts },
    { id: "server", label: "Server & Queue", count: dashboard?.queue.queued },
  ];

  return (
    <div className="min-h-screen bg-white text-[#1d1d1f]">
      {/* Sticky Minimal Command Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#e5e5ea]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/home-page"
              className="inline-flex items-center gap-1.5 text-[13px] text-[#6e6e73] hover:text-[#1d1d1f] transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              App
            </Link>
            <span className="text-[#d2d2d7]">/</span>
            <div className="flex items-center gap-2.5">
              <img src="/icon.png" alt="Loomingo" className="h-5 w-auto" />
              <span className="text-[15px] font-semibold tracking-tight">Control Center</span>
            </div>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                controls?.maintenanceMode
                  ? "bg-[#fef2f2] text-[#dc2626]"
                  : serverPausedAny
                    ? "bg-[#fef3c7] text-[#92400e]"
                    : "bg-[#f0fdf4] text-[#16a34a]"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  controls?.maintenanceMode
                    ? "bg-[#dc2626]"
                    : serverPausedAny
                      ? "bg-[#d97706]"
                      : "bg-[#16a34a]"
                }`}
              />
              {controls?.maintenanceMode
                ? "Maintenance Mode"
                : serverPausedAny
                  ? "Partial Pause"
                  : "Operational"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline text-[12px] text-[#6e6e73] truncate max-w-[200px]">
              {session.actor}
            </span>
            <button
              type="button"
              onClick={loadAll}
              disabled={loadingData}
              className="h-8 px-3 rounded-lg border border-[#d2d2d7] text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`size-3.5 ${loadingData ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLock}
              className="h-8 px-3 rounded-lg border border-[#d2d2d7] text-[12px] font-medium text-[#4b4b50] hover:bg-[#f5f5f7] inline-flex items-center gap-1.5"
            >
              <LogOut className="size-3.5" />
              Lock
            </button>
          </div>
        </div>

        {/* Hairline Tab Bar */}
        <div className="max-w-7xl mx-auto px-6 flex items-center gap-6 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-3 text-[13px] font-medium whitespace-nowrap transition-colors flex items-center gap-2 ${
                  active ? "text-[#1d1d1f]" : "text-[#6e6e73] hover:text-[#1d1d1f]"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-[#f5f5f7] text-[#4b4b50] tabular-nums">
                    {tab.count}
                  </span>
                )}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0066cc] rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-10">
        {!dashboard ? (
          <div className="py-20 text-center text-[14px] text-[#6e6e73]">
            Loading platform metrics...
          </div>
        ) : (
          <>
            {activeTab === "overview" && (
              <AdminOverviewTab
                data={dashboard}
                onUpdateControls={handleUpdateControls}
                onNavigateTab={setActiveTab}
              />
            )}
            {activeTab === "performers" && (
              <AdminPerformersTab
                data={topPerformers}
                sortBy={performersSort}
                onSortChange={setPerformersSort}
                onToggleAutomation={handleToggleAnyAutomation}
                onDeleteAutomation={handleDeleteAnyAutomation}
                onBanUser={async (uid, email) => {
                  if (window.confirm(`Ban ${email} and blacklist their identifiers?`)) {
                    await handleBanUser(uid, "Banned from Top Performers panel", true);
                  }
                }}
                onUnbanUser={handleUnbanUser}
              />
            )}
            {activeTab === "users" && (
              <AdminUsersTab
                users={users}
                search={userSearch}
                statusFilter={userStatus}
                onSearchChange={setUserSearch}
                onStatusChange={setUserStatus}
                onBanUser={handleBanUser}
                onUnbanUser={handleUnbanUser}
                onDeleteUser={handleDeleteUser}
              />
            )}
            {activeTab === "blacklist" && (
              <AdminBlacklistTab
                bans={bans}
                onCreateBan={handleCreateBan}
                onRemoveBan={handleRemoveBan}
              />
            )}
            {activeTab === "instagram" && (
              <AdminInstagramTab
                accounts={igAccounts}
                search={igSearch}
                onSearchChange={setIgSearch}
                onToggleSubscription={handleToggleIgSubscription}
                onPauseAutomations={handlePauseAccountAutomations}
                onVerifyToken={handleVerifyToken}
                onUpdateFloodControl={handleUpdateFloodControl}
                onForceRemove={handleForceRemoveIg}
              />
            )}
            {activeTab === "server" && (
              <AdminServerQueueTab
                queueItems={queueItems}
                auditLogs={auditLogs}
                statusFilter={queueStatusFilter}
                onStatusFilterChange={setQueueStatusFilter}
                onRetryFailed={handleRetryFailed}
                onRetrySingle={handleRetrySingleQueue}
                onCancelSingle={handleCancelSingleQueue}
                onPurgeStatus={handlePurgeStatus}
                onFlushBuffer={handleFlushBuffer}
                onClearDedupCache={handleClearDedup}
                onRefreshTokens={handleRefreshTokens}
                onClearSpringCaches={handleClearCaches}
                onSnapshotFollowers={handleSnapshotFollowers}
                onClearAllCooldowns={handleClearAllCooldowns}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
