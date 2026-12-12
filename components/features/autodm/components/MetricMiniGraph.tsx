"use client";

import React from "react";
import {
  MessageCircle,
  Send,
  UserPlus,
  MousePointerClick,
} from "lucide-react";

export const FOLLOWERS_GAINED_INSTRUCTION =
  "Counts verified follows via your AutoDM follow gate. If someone unfollows you and completes the follow process again, this count will increase.";

export const ESSENTIAL_AUTODM_METRICS = [
  {
    key: "commentsTriggered",
    headerKey: "totalCommentsTriggered",
    label: "Comments Triggered",
    shortLabel: "Triggered",
    description: "Comments matching your keywords or 🙌 that kicked off DMs.",
    icon: MessageCircle,
    squircleBg: "bg-[#ff9f0a]",
    strokeColor: "#d97706",
    variant: "bars" as const,
  },
  {
    key: "finalGoalDmsSent",
    headerKey: "finalGoalDmsSent",
    label: "DMs Delivered",
    shortLabel: "DMs Sent",
    description: "Final goal DMs with your link successfully delivered.",
    icon: Send,
    squircleBg: "bg-[#5856d6]",
    strokeColor: "#4f46e5",
    variant: "spark" as const,
  },
  {
    key: "followersGained",
    headerKey: "totalFollowersGained",
    label: "Followers Gained",
    shortLabel: "Followers",
    description: FOLLOWERS_GAINED_INSTRUCTION,
    icon: UserPlus,
    squircleBg: "bg-[#047857]",
    strokeColor: "#047857",
    variant: "spark" as const,
  },
  {
    key: "linkClicks",
    headerKey: "linkClicks",
    label: "Link Clicks",
    shortLabel: "Clicks",
    description: "Tracked link clicks inside your final delivery messages.",
    icon: MousePointerClick,
    squircleBg: "bg-[#1d1d1f]",
    strokeColor: "#1d1d1f",
    variant: "bars" as const,
  },
] as const;

type MiniGraphProps = {
  value: number;
  referenceMax?: number;
  strokeColor: string;
  variant: "spark" | "bars";
  idSuffix: string;
  className?: string;
};

/**
 * Compact Apple-style inline SVG sparkline / activity bar visualization
 * sized for individual analytics cards alongside their live count.
 */
export function MetricMiniGraph({
  value,
  referenceMax = 10,
  strokeColor,
  variant,
  idSuffix,
  className = "w-[84px] h-[34px]",
}: MiniGraphProps) {
  const safeVal = Math.max(0, Number(value) || 0);
  const scale = Math.max(1, referenceMax, safeVal);
  const norm = Math.min(1, safeVal / scale);

  // Subtle deterministic curve / bar weights anchored at the current live metric
  const rawSeries =
    safeVal === 0
      ? [0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08]
      : variant === "spark"
        ? [
            0.18 * norm + 0.06,
            0.34 * norm + 0.08,
            0.28 * norm + 0.08,
            0.52 * norm + 0.1,
            0.66 * norm + 0.12,
            0.78 * norm + 0.14,
            Math.max(0.24, norm * 0.94 + 0.06),
          ]
        : [
            0.22 * norm + 0.08,
            0.46 * norm + 0.1,
            0.32 * norm + 0.08,
            0.64 * norm + 0.1,
            0.5 * norm + 0.1,
            0.84 * norm + 0.1,
            Math.max(0.28, norm * 0.96 + 0.04),
          ];

  const width = 84;
  const height = 34;

  if (variant === "bars") {
    const barCount = rawSeries.length;
    const gap = 4;
    const barW = (width - gap * (barCount - 1)) / barCount;
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={`${className} shrink-0 overflow-visible`}
        aria-hidden="true"
      >
        {rawSeries.map((ratio, idx) => {
          const barH = Math.max(3, Math.round(ratio * (height - 4)));
          const x = idx * (barW + gap);
          const y = height - barH;
          const isLast = idx === barCount - 1;
          return (
            <rect
              key={idx}
              x={x}
              y={y}
              width={barW}
              height={barH}
              rx={barW / 2}
              fill={strokeColor}
              fillOpacity={safeVal === 0 ? 0.14 : isLast ? 0.95 : 0.25 + idx * 0.08}
            />
          );
        })}
      </svg>
    );
  }

  const pts = rawSeries.map((ratio, idx) => {
    const x = (idx / (rawSeries.length - 1)) * (width - 6) + 3;
    const y = height - 4 - ratio * (height - 9);
    return { x, y };
  });

  const linePath = pts
    .map((p, idx) => {
      if (idx === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      const prev = pts[idx - 1];
      const cx = ((prev.x + p.x) / 2).toFixed(1);
      return `C ${cx} ${prev.y.toFixed(1)}, ${cx} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join(" ");

  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${height} L ${pts[0].x.toFixed(1)} ${height} Z`;
  const gradId = `mini-grad-${idSuffix.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const last = pts[pts.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`${className} shrink-0 overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity={safeVal === 0 ? 0.08 : 0.22} />
          <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeOpacity={safeVal === 0 ? 0.25 : 0.95}
      />
      <circle
        cx={last.x}
        cy={last.y}
        r={safeVal === 0 ? 2 : 2.75}
        fill={strokeColor}
        fillOpacity={safeVal === 0 ? 0.35 : 1}
      />
    </svg>
  );
}
