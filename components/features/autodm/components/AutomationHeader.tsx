"use client";

import { Plus, Settings, Info } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { AutomationStatsDTO } from "../types";
import {
  ESSENTIAL_AUTODM_METRICS,
  FOLLOWERS_GAINED_INSTRUCTION,
  MetricMiniGraph,
} from "./MetricMiniGraph";
import { AnimatedCounter } from "./AnimatedCounter";

interface AutomationHeaderProps {
  stats: AutomationStatsDTO;
  onOpenSettings: () => void;
  onOpenCreationModal: () => void;
}

export function AutomationHeader({
  stats,
  onOpenSettings,
  onOpenCreationModal,
}: AutomationHeaderProps) {
  const maxReference = Math.max(
    1,
    stats.totalCommentsTriggered || 0,
    stats.finalGoalDmsSent || 0,
    stats.totalFollowersGained || 0,
    stats.linkClicks || 0
  );

  return (
    <div className="font-apple">
      {/* Band 1: Pure Canvas Apple Atelier Hero (compact on mobile) */}
      <section className="bg-white border-b border-[#e5e5ea]">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-5 pb-5 sm:pt-10 sm:pb-8">
          <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73] mb-1 sm:mb-2">
            AutoDM Studio
          </p>

          <h1 className="apple-display text-[28px] sm:text-[44px] font-semibold tracking-[-0.03em] text-[#1d1d1f] leading-[1.06]">
            Automate{" "}
            <span className="font-editorial italic font-normal text-[#4b4b50]">
              growth.
            </span>
          </h1>

          <div className="w-full flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mt-2 sm:mt-3">
            <p className="text-[13px] sm:text-[17px] leading-snug sm:leading-relaxed text-[#6e6e73] max-w-xl">
              Reply to comments and deliver links on autopilot with clean, real-time performance tracking.
            </p>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <Button
                type="button"
                onClick={onOpenSettings}
                variant="outline"
                className="rounded-full border-[#d2d2d7] bg-white hover:bg-[#f5f5f7] text-[#1d1d1f] hover:text-[#1d1d1f] h-9 sm:h-11 px-3.5 sm:px-5 text-[13px] sm:text-[14px] font-medium transition-colors shadow-none cursor-pointer"
              >
                <Settings className="mr-1.5 sm:mr-2 size-3.5 sm:size-4 text-[#6e6e73]" />
                Accounts
              </Button>
              <Button
                type="button"
                onClick={onOpenCreationModal}
                className="rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white h-9 sm:h-11 px-4 sm:px-6 text-[13px] sm:text-[14px] font-medium transition-colors shadow-none cursor-pointer active:scale-[0.98]"
              >
                <Plus className="mr-1 sm:mr-1.5 size-3.5 sm:size-4" />
                New Automation
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Essential Analytics Overview (2x2 compact bento on mobile, 4-col on desktop) */}
      <section className="bg-[#f5f5f7] border-b border-[#e5e5ea]">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-4 sm:py-8 space-y-2.5 sm:space-y-4">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6e6e73]">
              Essential Analytics
            </h2>
            <span className="text-[11px] sm:text-[12px] text-[#86868b]">
              Live overview
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
            {ESSENTIAL_AUTODM_METRICS.map((metric, idx) => {
              const value = Number(stats[metric.headerKey] || 0);
              const Icon = metric.icon;
              return (
                <motion.div
                  key={metric.key}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    type: "spring",
                    stiffness: 340,
                    damping: 28,
                    delay: idx * 0.035,
                  }}
                  whileHover={{ y: -2 }}
                  className="bg-white rounded-xl sm:rounded-2xl border border-[#e5e5ea] p-3 sm:p-5 shadow-[0_6px_20px_-14px_rgba(0,0,0,0.08)] flex flex-col justify-between gap-2 sm:gap-3.5 transition-shadow hover:shadow-[0_14px_30px_-16px_rgba(0,0,0,0.12)]"
                >
                  {/* Top Row: iOS Squircle Icon + Label */}
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`size-6 sm:size-8 rounded-[7px] sm:rounded-[9px] ${metric.squircleBg} text-white flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]`}
                    >
                      <Icon className="size-3.5 sm:size-4" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] sm:text-[12px] font-semibold tracking-tight text-[#4b4b50] truncate">
                      {metric.label}
                    </span>
                  </div>

                  {/* Middle Row: Actual Numeric Count + Inline Small Graph */}
                  <div className="flex items-end justify-between gap-2">
                    <span className="apple-display text-[24px] sm:text-[36px] font-semibold tracking-[-0.03em] text-[#1d1d1f] leading-none tabular-nums">
                      <AnimatedCounter value={value} />
                    </span>

                    <MetricMiniGraph
                      value={value}
                      referenceMax={maxReference}
                      strokeColor={metric.strokeColor}
                      variant={metric.variant}
                      idSuffix={`header-${metric.key}`}
                      className="w-[54px] h-[24px] sm:w-[84px] sm:h-[34px]"
                    />
                  </div>

                  {/* Subtle Context Note (hidden on compact mobile cards; instruction bar right below explains Followers Gained) */}
                  <p className="hidden sm:block text-[11px] leading-snug text-[#6e6e73] border-t border-[#f2f2f7] pt-2.5">
                    {metric.key === "followersGained"
                      ? "Counts follow-gate wins; re-following repeats increment."
                      : metric.description}
                  </p>
                </motion.div>
              );
            })}
          </div>

          {/* Compact Apple Settings Instruction Strip for Followers Gained */}
          <div className="bg-white rounded-xl sm:rounded-2xl border border-[#e5e5ea] px-3 sm:px-4 py-2 sm:py-3 flex items-start sm:items-center gap-2.5 sm:gap-3">
            <span className="size-5 sm:size-7 rounded-[6px] sm:rounded-[8px] bg-[#ecfdf5] text-[#047857] border border-[#047857]/15 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <Info className="size-3 sm:size-4" aria-hidden="true" />
            </span>
            <p className="text-[11px] sm:text-[13px] text-[#4b4b50] leading-snug sm:leading-relaxed">
              <strong className="font-semibold text-[#1d1d1f]">Followers Gained:</strong>{" "}
              {FOLLOWERS_GAINED_INSTRUCTION}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
