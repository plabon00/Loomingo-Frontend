import { auth } from "@/lib/firebase";

const ADMIN_KEY_STORAGE = "loomingo_admin_key";

export function getStoredAdminKey(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(ADMIN_KEY_STORAGE) || "";
}

export function setStoredAdminKey(key: string) {
  if (typeof window === "undefined") return;
  if (key.trim()) {
    sessionStorage.setItem(ADMIN_KEY_STORAGE, key.trim());
  } else {
    sessionStorage.removeItem(ADMIN_KEY_STORAGE);
  }
}

export type AdminSession = {
  authorized: boolean;
  signedIn: boolean;
  actor?: string;
  authMethod?: string;
  email?: string;
};

export type ServerControlSnapshot = {
  autodmDispatchPaused: boolean;
  webhooksPaused: boolean;
  signupsPaused: boolean;
  igConnectPaused: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
};

export type DailyDmPoint = {
  date: string;
  label: string;
  count: number;
};

export type KeywordStat = {
  keyword: string;
  count: number;
  sharePercent: number;
};

export type TrackedLinkStat = {
  code: string;
  destinationUrl: string;
  mediaId: string | null;
  igUserId: string;
  clickCount: number;
};

export type PlatformAnalytics = {
  totalFollowersGained: number;
  totalCommentsScanned: number;
  totalPublicRepliesSent: number;
  totalAlreadyFollowing: number;
  totalConvertedFollowers: number;
  totalPreviousCommentsDmed: number;
  totalPreviousCommentsReplied: number;
  activeBackfillJobs: number;
  completedBackfillJobs: number;
  totalTrackedLinks: number;
  totalTrackedLinkClicks: number;
  dmsLast24h: number;
  dmsLast7d: number;
  triggerToGoalRatePercent: number;
  linkCtrPercent: number;
  followConversionRatePercent: number;
  dailyDmTrend: DailyDmPoint[];
  topKeywords: KeywordStat[];
  topTrackedLinks: TrackedLinkStat[];
};

export type DashboardResponse = {
  totalAutoDmsSent: number;
  totalSentDmRecords: number;
  totalFinalGoalDmsSent: number;
  totalCommentsTriggered: number;
  totalLinkClicks: number;
  totalActiveAutomations: number;
  totalAutomations: number;
  totalActiveUniversalRules: number;
  totalUsers: number;
  bannedUsers: number;
  usersWithInstagramConnected: number;
  totalConnectedInstagramAccounts: number;
  validTokenAccounts: number;
  invalidTokenAccounts: number;
  suspendedInstagramAccounts: number;
  queue: {
    queued: number;
    processing: number;
    sent: number;
    failed: number;
    ingestionBufferSize: number;
    totalBuffered: number;
    totalFlushed: number;
    dedupCacheSize: number;
    dedupDuplicatesDropped: number;
  };
  serverControls: ServerControlSnapshot;
  systemHealth: {
    uptimeMs: number;
    usedMemoryMb: number;
    maxMemoryMb: number;
    availableProcessors: number;
    javaVersion: string;
  };
  recentDms: Array<{
    id: number;
    ownerUid: string | null;
    ownerEmail: string | null;
    recipientUsername: string;
    triggerKeyword: string;
    sentAt: string;
  }>;
  analytics?: PlatformAnalytics;
};

export type AdminUserSummary = {
  uid: string;
  email: string;
  name: string | null;
  phone: string | null;
  profilePictureUrl: string | null;
  instagramConnected: boolean;
  banned: boolean;
  banReason: string | null;
  bannedAt: string | null;
  bannedBy: string | null;
  connectedAccountsCount: number;
  activeAutomationsCount: number;
  totalDmsSent: number;
  instagramHandles: string[];
};

export type BanTargetType = "EMAIL" | "PHONE" | "UID" | "IG_USER_ID";

export type BannedIdentifier = {
  id: number;
  type: BanTargetType;
  normalizedValue: string;
  displayValue: string;
  reason: string | null;
  bannedBy: string | null;
  createdAt: string;
};

export type DispatchMode = "STANDARD" | "SUPER_SLOW" | "ADAPTIVE";

export type AdminInstagramAccountSummary = {
  igUserId: string;
  webhookIgId: string | null;
  name: string | null;
  profilePictureUrl: string | null;
  ownerUid: string | null;
  ownerEmail: string | null;
  ownerBanned: boolean;
  subscriptionStatus: "ACTIVE" | "CANCELLED" | null;
  tokenStatus: "VALID" | "EXPIRED_OR_INVALID" | null;
  tokenInvalidatedAt: string | null;
  tokenRefreshedAt: string | null;
  followersCount: number | null;
  mediaCount: number | null;
  activeAutomationsCount: number;
  totalDmsSent: number;
  queueDepth: number;
  dispatchMode: DispatchMode;
  inCooldown: boolean;
  cooldownUntil: string | null;
};

export type PendingMessageStatus = "QUEUED" | "PROCESSING" | "SENT" | "FAILED";

export type AdminQueueItem = {
  id: number;
  igUserId: string;
  ownerUid: string | null;
  recipientHandle: string | null;
  triggerKeyword: string | null;
  status: PendingMessageStatus;
  dispatchAt: string;
  createdAt: string;
  attempts: number;
  lastError: string | null;
};

export type TopUserPerformer = {
  uid: string;
  email: string;
  name: string | null;
  instagramHandles: string[];
  banned: boolean;
  activeAutomationsCount: number;
  totalDmsSent: number;
  finalGoalDmsSent: number;
  followersGained: number;
  commentsTriggered: number;
  linkClicks: number;
  linkCtrPercent: number;
};

export type TopAutomationPerformer = {
  mediaId: string;
  caption: string | null;
  igUserId: string | null;
  igHandle: string | null;
  ownerUid: string | null;
  ownerEmail: string | null;
  active: boolean;
  universal: boolean;
  dmsSent: number;
  finalGoalDmsSent: number;
  followersGained: number;
  commentsTriggered: number;
  linkClicks: number;
  previousCommentsDmed: number;
};

export type TopPerformersResponse = {
  topUsers: TopUserPerformer[];
  topAutomations: TopAutomationPerformer[];
};

export type AdminAuditEntry = {
  id: number;
  actor: string;
  action: string;
  target: string | null;
  details: string | null;
  createdAt: string;
};

export async function adminFetch<T>(
  path: string,
  options: RequestInit = {},
  explicitKey?: string
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("ngrok-skip-browser-warning", "true");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const user = auth.currentUser;
  if (user) {
    try {
      const token = await user.getIdToken();
      headers.set("Authorization", `Bearer ${token}`);
    } catch {
      // Ignore if token refresh fails; X-Admin-Key may still authorize
    }
  }

  const adminKey = explicitKey !== undefined ? explicitKey : getStoredAdminKey();
  if (adminKey) {
    headers.set("X-Admin-Key", adminKey);
  }

  const res = await fetch(path, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      message = errBody.message || errBody.error || message;
    } catch {
      const text = await res.text().catch(() => "");
      if (text) message = text;
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}
