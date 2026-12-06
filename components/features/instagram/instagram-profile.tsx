"use client";

import { useMemo, useState, useEffect } from "react";
import { auth } from "@/lib/firebase";
import useSWR from "swr";
import { useAuthUser } from "@/hooks/use-auth-user";
import { ArrowUpRight, ChevronRight, AlertCircle, User as UserIcon } from "lucide-react";
import { TransitionLink } from "@/components/ui/transition-link";

const fetchWithToken = async (url: string) => {
  if (!auth.currentUser) throw new Error("Not authenticated");
  const token = await auth.currentUser.getIdToken();
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      "ngrok-skip-browser-warning": "true",
    },
  });
  if (res.status === 204) return null;
  if (!res.ok) throw new Error("Fetch failed");
  return res.json();
};

const formatCompact = (num: number) => {
  if (!num) return "0";
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return num.toLocaleString("en-US");
};

export default function InstagramProfileCard() {
  const { user } = useAuthUser();
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<"profile" | "insights">("profile");
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const CACHE_TTL_MS = 5 * 60 * 1000;

  const cachedProfile = useMemo(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("dashboard_portfolio");
      const ts = localStorage.getItem("dashboard_portfolio_ts");
      if (stored && ts && Date.now() - Number(ts) < CACHE_TTL_MS) {
        try {
          return JSON.parse(stored);
        } catch {
          return null;
        }
      }
    }
    return null;
  }, []);

  const isCacheFresh = cachedProfile !== null;

  const { data: profileData, isLoading } = useSWR(
    user ? `/api/v1/me/instagram/portfolio` : null,
    isCacheFresh ? null : fetchWithToken,
    {
      fallbackData: cachedProfile,
      errorRetryCount: 3,
      dedupingInterval: 30000,
      refreshInterval: CACHE_TTL_MS,
      revalidateOnFocus: false,
      onSuccess: (data) => {
        if (typeof window !== "undefined" && data) {
          localStorage.setItem("dashboard_portfolio", JSON.stringify(data));
          localStorage.setItem("dashboard_portfolio_ts", String(Date.now()));
          if (data?.businessAccountId) {
            localStorage.setItem("activeInstagramId", data.businessAccountId);
          }
        }
      },
    }
  );

  // 1. Loading Skeleton
  if (!mounted || (isLoading && !profileData)) {
    return (
      <div className="font-apple w-full rounded-[22px] border border-[#e5e5ea] bg-[#f5f5f7] p-6 animate-pulse">
        <div className="flex items-center justify-between mb-6">
          <div className="h-3 w-20 rounded bg-[#e5e5ea]" />
          <div className="h-6 w-28 rounded-full bg-[#e5e5ea]" />
        </div>
        <div className="flex items-center gap-4 mb-6">
          <div className="size-16 rounded-full bg-[#e5e5ea] shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-4 w-32 rounded bg-[#e5e5ea]" />
            <div className="h-3 w-24 rounded bg-[#e5e5ea]" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#e5e5ea] mb-5">
          <div className="h-9 rounded bg-[#e5e5ea]" />
          <div className="h-9 rounded bg-[#e5e5ea]" />
          <div className="h-9 rounded bg-[#e5e5ea]" />
        </div>
        <div className="space-y-2">
          <div className="h-3 w-full rounded bg-[#e5e5ea]" />
          <div className="h-3 w-4/5 rounded bg-[#e5e5ea]" />
        </div>
      </div>
    );
  }

  // 2. Fallback / Not Found State
  if (!profileData) {
    return (
      <div className="font-apple w-full rounded-[22px] border border-[#e5e5ea] bg-[#f5f5f7] p-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--apple-gray-2)] mb-2">
          Instagram
        </p>
        <p className="text-[17px] font-semibold text-[var(--apple-ink)]">
          Account connected
        </p>
        <p className="text-[14px] text-[var(--apple-gray)] mt-1.5 leading-relaxed">
          Profile stats are temporarily unavailable. Refresh to try again.
        </p>
      </div>
    );
  }

  const rawUsername = (profileData.username || "connected").replace(/^@/, "");
  const displayHandle = `@${rawUsername}`;
  const profilePic = profileData.profilePictureUrl;
  const mediaCount = profileData.mediaCount || 0;
  const followers = profileData.followersCount || 0;
  const following = profileData.followingCount || 0;
  const bio =
    profileData.bio ||
    profileData.biography ||
    "Helping creators scale.\nAutomate your DMs and grow faster.";
  const needsReauth = profileData.needsReauth || false;

  // 3. Session Expired State
  if (needsReauth) {
    return (
      <div className="font-apple w-full rounded-[22px] border border-red-200 bg-red-50/60 p-7">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-red-600 mb-3">
          <AlertCircle className="size-3.5" aria-hidden="true" />
          Re-authentication required
        </div>
        <p className="text-[19px] font-semibold tracking-tight text-[var(--apple-ink)]">
          {displayHandle}
        </p>
        <p className="text-[14px] text-[var(--apple-gray)] mt-1.5 leading-relaxed">
          Your Instagram session expired. Reconnect your account to restore live stats and Auto-DMs.
        </p>
      </div>
    );
  }

  const postsPer1kFollowers =
    followers > 0 ? ((mediaCount / followers) * 100).toFixed(1) : "0.0";
  const followerRatio =
    following > 0 ? (followers / following).toFixed(1) : followers > 0 ? "∞" : "0.0";

  return (
    <div className="font-apple w-full rounded-[22px] border border-[#e5e5ea] bg-[var(--apple-surface-alt)] p-6 flex flex-col">
      {/* Top Bar: Live status + Segmented View Switcher */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--apple-gray-2)]">
          <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          Connected
        </span>

        <div
          role="tablist"
          aria-label="Instagram card view"
          className="inline-flex rounded-full bg-[#e9e9ee] p-0.5"
        >
          {(["profile", "insights"] as const).map((tab) => {
            const active = view === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(tab)}
                className={`px-3 py-1 rounded-full text-[12px] font-medium capitalize transition-colors duration-200 ${
                  active
                    ? "bg-white text-[var(--apple-ink)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "text-[var(--apple-gray-2)] hover:text-[var(--apple-ink)]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Identity Header (Shared across both views) */}
      <div className="flex items-center gap-4 mb-6">
        <div className="relative shrink-0">
          <div className="size-16 rounded-full bg-white ring-1 ring-black/[0.08] overflow-hidden">
            {profilePic && !imgError ? (
              <img
                src={profilePic}
                alt={`${displayHandle} profile photo`}
                className="size-full object-cover"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="size-full flex items-center justify-center bg-white text-[var(--apple-gray-2)]">
                <UserIcon className="size-6" aria-hidden="true" />
              </div>
            )}
          </div>
          <span
            title="Linked to Loomingo"
            className="absolute -bottom-0.5 -right-0.5 size-5 rounded-full bg-white ring-1 ring-black/[0.08] flex items-center justify-center overflow-hidden"
          >
            <img src="/icon.png" alt="" className="size-3.5 object-contain" />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <a
            href={`https://www.instagram.com/${rawUsername}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1 max-w-full text-[20px] font-semibold tracking-[-0.015em] text-[var(--apple-ink)] hover:text-[var(--apple-blue)] transition-colors"
          >
            <span className="truncate">{displayHandle}</span>
            <ArrowUpRight
              className="size-4 shrink-0 text-[var(--apple-gray-2)] group-hover:text-[var(--apple-blue)] transition-colors"
              aria-hidden="true"
            />
          </a>
          <p className="text-[13px] text-[var(--apple-gray-2)] mt-0.5">
            Instagram Business
          </p>
        </div>
      </div>

      {view === "profile" ? (
        <>
          {/* Crisp 3-Column Metrics Strip */}
          <div className="grid grid-cols-3 divide-x divide-[var(--apple-hairline)] border-y border-[var(--apple-hairline)] py-4 mb-5">
            <div className="pr-3">
              <div className="text-[21px] font-semibold tracking-[-0.02em] text-[var(--apple-ink)] tabular-nums leading-tight">
                {formatCompact(mediaCount)}
              </div>
              <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--apple-gray-2)] mt-1">
                Posts
              </div>
            </div>
            <div className="px-3">
              <div className="text-[21px] font-semibold tracking-[-0.02em] text-[var(--apple-ink)] tabular-nums leading-tight">
                {formatCompact(followers)}
              </div>
              <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--apple-gray-2)] mt-1">
                Followers
              </div>
            </div>
            <div className="pl-3">
              <div className="text-[21px] font-semibold tracking-[-0.02em] text-[var(--apple-ink)] tabular-nums leading-tight">
                {formatCompact(following)}
              </div>
              <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--apple-gray-2)] mt-1">
                Following
              </div>
            </div>
          </div>

          {/* Bio */}
          <p className="text-[14px] text-[var(--apple-gray)] whitespace-pre-line leading-relaxed break-words line-clamp-4 mb-6">
            {bio}
          </p>
        </>
      ) : (
        /* Editorial Insights Ledger */
        <div className="border-y border-[var(--apple-hairline)] divide-y divide-[var(--apple-hairline)] mb-6">
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-[var(--apple-ink)]">
                Audience Size
              </p>
              <p className="text-[12px] text-[var(--apple-gray-2)]">
                Exact follower count
              </p>
            </div>
            <span className="text-[20px] font-semibold tracking-tight text-[var(--apple-ink)] tabular-nums">
              {followers.toLocaleString("en-US")}
            </span>
          </div>

          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-[var(--apple-ink)]">
                Follower Ratio
              </p>
              <p className="text-[12px] text-[var(--apple-gray-2)]">
                Followers per account followed
              </p>
            </div>
            <span className="text-[20px] font-semibold tracking-tight text-[var(--apple-ink)] tabular-nums">
              {followerRatio}×
            </span>
          </div>

          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-[var(--apple-ink)]">
                Content Density
              </p>
              <p className="text-[12px] text-[var(--apple-gray-2)]">
                Posts per 100 followers
              </p>
            </div>
            <span className="text-[20px] font-semibold tracking-tight text-[var(--apple-ink)] tabular-nums">
              {postsPer1kFollowers}%
            </span>
          </div>
        </div>
      )}

      {/* Footer Link */}
      <div className="mt-auto flex items-center justify-between pt-1">
        <a
          href={`https://www.instagram.com/${rawUsername}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[13px] font-medium text-[var(--apple-gray)] hover:text-[var(--apple-ink)] transition-colors"
        >
          Open profile
        </a>
        <TransitionLink
          href="/autodm"
          className="apple-link inline-flex items-center gap-0.5 text-[13px] font-medium"
        >
          Manage Auto-DM
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </TransitionLink>
      </div>
    </div>
  );
}
