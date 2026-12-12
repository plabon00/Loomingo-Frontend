"use client";

import { useState } from "react";
import {
  Loader2,
  Zap,
  MoreHorizontal,
  Pencil,
  Trash2,
  Pause,
  Play,
  Info,
  X,
  Plus,
  BarChart3,
  Clock,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { AutomationCardDTO } from "../types";
import {
  ESSENTIAL_AUTODM_METRICS,
  FOLLOWERS_GAINED_INSTRUCTION,
  MetricMiniGraph,
} from "./MetricMiniGraph";
import { AnimatedCounter } from "./AnimatedCounter";

interface AutomationGridProps {
  automations: AutomationCardDTO[];
  filteredAutomations: AutomationCardDTO[];
  isLoading: boolean;
  filterTab: "all" | "active" | "inactive";
  setFilterTab: (tab: "all" | "active" | "inactive") => void;
  onOpenCreationModal: () => void;
  onOpenSettings: () => void;
  onEdit: (automation: AutomationCardDTO) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string, currentStatus: boolean) => void;
}

type EssentialMetricKey = (typeof ESSENTIAL_AUTODM_METRICS)[number]["key"];

const CARD_SUMMARY_METRICS = ESSENTIAL_AUTODM_METRICS.slice(0, 3);

function AutomationRow({
  automation,
  onEdit,
  onDelete,
  onToggle,
}: {
  automation: AutomationCardDTO;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const { thumbnailUrl, caption, isActive } = automation;
  const keywords = automation.triggerKeyword || [];
  const isUniversal = String(automation.id || "").startsWith("UNIVERSAL_");

  const getMetricValue = (key: EssentialMetricKey) => Number(automation[key] || 0);
  const rowMaxReference = Math.max(
    1,
    automation.commentsTriggered || 0,
    automation.finalGoalDmsSent || 0,
    automation.followersGained || 0,
    automation.linkClicks || 0
  );

  const triggerText =
    keywords.length > 0
      ? keywords.slice(0, 3).join(", ") +
        (keywords.length > 3 ? ` +${keywords.length - 3}` : "")
      : "Any comment";

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setShowDetails(true)}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setShowDetails(true);
          }
        }}
        className="group px-3.5 sm:px-5 py-3 sm:py-3.5 flex items-center gap-3 sm:gap-4 bg-white hover:bg-[#fafafc] active:bg-[#f5f5f7] transition-colors cursor-pointer outline-none focus-visible:bg-[#f5f5f7]"
      >
        {/* Compact Thumbnail + Status Dot */}
        <div className="relative size-11 sm:size-12 shrink-0 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] overflow-hidden">
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt="Automation media"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#1d1d1f] text-white">
              <Sparkles className="size-4 text-white/90" />
            </div>
          )}
          <span
            className={`absolute bottom-0.5 right-0.5 size-2.5 rounded-full ring-2 ring-white ${
              isActive ? "bg-[#047857]" : "bg-[#8e8e93]"
            }`}
            aria-hidden="true"
          />
        </div>

        {/* Necessary Title + Triggers + Mobile Inline Counts */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="text-[14px] sm:text-[15px] font-semibold text-[#1d1d1f] truncate">
              {caption || (isUniversal ? "All Posts (Universal)" : "Post Automation")}
            </p>
            <span
              className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                isActive
                  ? "bg-[#ecfdf5] text-[#047857]"
                  : "bg-[#f5f5f7] text-[#6e6e73]"
              }`}
            >
              {isActive ? "On" : "Paused"}
            </span>
          </div>

          <p className="text-[11px] sm:text-[12px] text-[#6e6e73] truncate mt-0.5">
            {triggerText}
          </p>

          {/* Ultra-compact mobile inline counters */}
          <div className="flex sm:hidden items-center gap-3 mt-1 text-[11px] text-[#4b4b50] tabular-nums">
            {CARD_SUMMARY_METRICS.map((metric) => (
              <span key={metric.key} className="inline-flex items-center gap-1">
                <span
                  className={`size-1.5 rounded-full ${metric.squircleBg}`}
                  aria-hidden="true"
                />
                <strong className="font-semibold text-[#1d1d1f]">
                  <AnimatedCounter value={getMetricValue(metric.key)} />
                </strong>
                <span className="text-[#86868b]">{metric.shortLabel}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Desktop Compact Inline Counters (no boxy chrome) */}
        <div className="hidden sm:flex items-center gap-5 shrink-0 pr-1">
          {CARD_SUMMARY_METRICS.map((metric) => {
            const val = getMetricValue(metric.key);
            return (
              <div
                key={metric.key}
                title={metric.label}
                className="text-right min-w-[46px]"
              >
                <span className="block text-[15px] font-semibold text-[#1d1d1f] tabular-nums leading-tight">
                  <AnimatedCounter value={val} />
                </span>
                <span className="inline-flex items-center justify-end gap-1 text-[10px] font-medium text-[#86868b]">
                  <span
                    className={`size-1.5 rounded-full ${metric.squircleBg}`}
                    aria-hidden="true"
                  />
                  {metric.shortLabel}
                </span>
              </div>
            );
          })}
        </div>

        {/* Right Controls: 3-Dot Menu + iOS Disclosure Chevron */}
        <div className="flex items-center gap-1 shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Automation options"
                onClick={(e) => e.stopPropagation()}
                className="size-8 rounded-full hover:bg-[#f5f5f7] text-[#6e6e73] hover:text-[#1d1d1f] flex items-center justify-center transition-colors cursor-pointer outline-none"
              >
                <MoreHorizontal className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={6}
              onClick={(e) => e.stopPropagation()}
              className="w-52 rounded-2xl p-1.5 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.2)] border border-[#e5e5ea] !bg-white !text-[#1d1d1f] font-apple"
            >
              <DropdownMenuItem
                onClick={() => setShowDetails(true)}
                className="group/item rounded-xl px-2.5 py-2 font-medium text-[13px] !text-[#1d1d1f] hover:!bg-[#f5f5f7] focus:!bg-[#f5f5f7] hover:!text-[#1d1d1f] focus:!text-[#1d1d1f] cursor-pointer gap-2.5"
              >
                <span className="size-6 rounded-[7px] bg-[#1d1d1f] flex items-center justify-center shrink-0">
                  <BarChart3 className="size-3.5 !text-white" />
                </span>
                <span className="!text-[#1d1d1f]">View Analytics</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={onEdit}
                className="group/item rounded-xl px-2.5 py-2 font-medium text-[13px] !text-[#1d1d1f] hover:!bg-[#f5f5f7] focus:!bg-[#f5f5f7] hover:!text-[#1d1d1f] focus:!text-[#1d1d1f] cursor-pointer gap-2.5"
              >
                <span className="size-6 rounded-[7px] bg-[#5856d6] flex items-center justify-center shrink-0">
                  <Pencil className="size-3.5 !text-white" />
                </span>
                <span className="!text-[#1d1d1f]">Edit Automation</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={onToggle}
                className="group/item rounded-xl px-2.5 py-2 font-medium text-[13px] !text-[#1d1d1f] hover:!bg-[#f5f5f7] focus:!bg-[#f5f5f7] hover:!text-[#1d1d1f] focus:!text-[#1d1d1f] cursor-pointer gap-2.5"
              >
                {isActive ? (
                  <>
                    <span className="size-6 rounded-[7px] bg-[#ff9f0a] flex items-center justify-center shrink-0">
                      <Pause className="size-3.5 !text-white" />
                    </span>
                    <span className="!text-[#1d1d1f]">Pause Automation</span>
                  </>
                ) : (
                  <>
                    <span className="size-6 rounded-[7px] bg-[#047857] flex items-center justify-center shrink-0">
                      <Play className="size-3.5 !text-white" />
                    </span>
                    <span className="!text-[#1d1d1f]">Resume Automation</span>
                  </>
                )}
              </DropdownMenuItem>

              <DropdownMenuSeparator className="my-1.5 bg-[#e5e5ea]" />

              <DropdownMenuItem
                variant="destructive"
                onClick={() => setShowDeleteConfirm(true)}
                className="rounded-xl px-2.5 py-2 font-medium text-[13px] !text-[#dc2626] hover:!bg-red-50 focus:!bg-red-50 hover:!text-[#b91c1c] focus:!text-[#b91c1c] cursor-pointer gap-2.5"
              >
                <span className="size-6 rounded-[7px] bg-[#dc2626] flex items-center justify-center shrink-0">
                  <Trash2 className="size-3.5 !text-white" />
                </span>
                <span className="!text-[#dc2626]">Delete Automation</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <ChevronRight className="size-4 text-[#c7c7cc] group-hover:text-[#6e6e73] group-hover:translate-x-0.5 transition-all hidden sm:block" />
        </div>
      </div>

      {/* ————— AUTHENTIC APPLE iOS ALERT MODAL (Delete Confirmation) ————— */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setShowDeleteConfirm(false)}
            className="fixed inset-0 z-[80] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 6 }}
              transition={{ type: "spring", stiffness: 440, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="font-apple w-full max-w-[320px] sm:max-w-[340px] rounded-[26px] bg-white border border-[#e5e5ea] shadow-[0_24px_64px_-14px_rgba(0,0,0,0.3)] overflow-hidden text-center"
            >
              <div className="px-6 pt-6 pb-5 flex flex-col items-center">
                <div className="size-12 rounded-[14px] bg-[#ff3b30] text-white flex items-center justify-center mb-3.5 shadow-[0_8px_18px_-6px_rgba(255,59,48,0.5)]">
                  <Trash2 className="size-5" aria-hidden="true" />
                </div>

                <h3 className="text-[17px] font-semibold tracking-tight text-[#1d1d1f]">
                  Delete Automation?
                </h3>

                {/* Context Preview Row */}
                <div className="mt-3 w-full rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] px-3 py-2 flex items-center gap-2.5 text-left">
                  <div className="size-8 rounded-lg bg-white border border-[#e5e5ea] overflow-hidden shrink-0">
                    {thumbnailUrl ? (
                      <img
                        src={thumbnailUrl}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#1d1d1f] text-white">
                        <Sparkles className="size-3.5" />
                      </div>
                    )}
                  </div>
                  <p className="text-[12px] font-medium text-[#1d1d1f] truncate">
                    {caption || (isUniversal ? "Universal Rule — All Posts" : "Post Automation")}
                  </p>
                </div>

                <p className="text-[12px] leading-relaxed text-[#6e6e73] mt-3">
                  Automated replies for this rule will stop immediately. Followers you already earned remain saved.
                </p>
              </div>

              {/* Authentic iOS Hairline-Divided Alert Action Bar */}
              <div className="border-t border-[#e5e5ea] grid grid-cols-2 divide-x divide-[#e5e5ea]">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="h-12 text-[15px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] active:bg-[#e5e5ea] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    onDelete();
                  }}
                  className="h-12 text-[15px] font-semibold text-[#ff3b30] hover:bg-red-50 active:bg-red-100 transition-colors cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ————— APPLE iPHONE SETTINGS SHEET: AUTOMATION ANALYTICS DETAILS ————— */}
      <AnimatePresence>
        {showDetails && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setShowDetails(false)}
            className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 pb-20 sm:pb-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="font-apple bg-[#f5f5f7] w-full max-w-xl max-h-[85dvh] sm:max-h-[88vh] rounded-t-3xl sm:rounded-3xl border border-[#e5e5ea] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Sticky White Modal Header */}
              <div className="bg-white/95 backdrop-blur-md px-5 sm:px-6 py-4 border-b border-[#e5e5ea] flex items-start gap-3.5 shrink-0">
                <div className="relative size-14 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] overflow-hidden shrink-0">
                  {thumbnailUrl ? (
                    <img
                      src={thumbnailUrl}
                      alt="Automation media"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#1d1d1f] text-white text-[9px] uppercase font-semibold">
                      Global
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        isActive
                          ? "bg-[#ecfdf5] text-[#047857]"
                          : "bg-[#f5f5f7] text-[#6e6e73]"
                      }`}
                    >
                      {isActive ? "Active" : "Paused"}
                    </span>
                    <span className="text-[11px] text-[#86868b]">
                      Post Analytics
                    </span>
                  </div>
                  <h3 className="text-[16px] sm:text-[17px] font-semibold text-[#1d1d1f] leading-snug line-clamp-2 mt-1">
                    {caption || (isUniversal ? "Universal Rule — All Posts" : "Post Automation")}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setShowDetails(false)}
                  aria-label="Close performance details"
                  className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Scrollable Grouped Body */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 custom-scrollbar">
                <section>
                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6e6e73] px-1 mb-2.5">
                    Key Metrics
                  </h4>

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    {ESSENTIAL_AUTODM_METRICS.map((metric) => {
                      const Icon = metric.icon;
                      const val = getMetricValue(metric.key);
                      return (
                        <div
                          key={metric.key}
                          className="bg-white rounded-xl sm:rounded-2xl border border-[#e5e5ea] p-3 sm:p-4 flex flex-col justify-between gap-2 sm:gap-3"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`size-6 sm:size-7 rounded-[7px] sm:rounded-[8px] ${metric.squircleBg} text-white flex items-center justify-center shrink-0`}
                            >
                              <Icon className="size-3 sm:size-3.5" aria-hidden="true" />
                            </span>
                            <span className="text-[11px] sm:text-[12px] font-semibold text-[#4b4b50] truncate">
                              {metric.label}
                            </span>
                          </div>

                          <div className="flex items-end justify-between gap-2">
                            <span className="apple-display text-[22px] sm:text-[28px] font-semibold tracking-tight text-[#1d1d1f] leading-none tabular-nums">
                              <AnimatedCounter value={val} />
                            </span>
                            <MetricMiniGraph
                              value={val}
                              referenceMax={rowMaxReference}
                              strokeColor={metric.strokeColor}
                              variant={metric.variant}
                              idSuffix={`detail-${automation.id}-${metric.key}`}
                              className="w-[52px] h-[22px] sm:w-[84px] sm:h-[34px]"
                            />
                          </div>

                          <p className="hidden sm:block text-[11px] text-[#6e6e73] leading-snug">
                            {metric.key === "followersGained"
                              ? "Verified follows via DM gate (re-follow repeats count)."
                              : metric.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Followers Gained Instruction Callout */}
                <div className="bg-white rounded-2xl border border-[#e5e5ea] px-4 py-3 flex items-start gap-3">
                  <span className="size-7 rounded-[8px] bg-[#ecfdf5] text-[#047857] border border-[#047857]/15 flex items-center justify-center shrink-0 mt-0.5">
                    <Info className="size-3.5" />
                  </span>
                  <div className="text-[12px] text-[#4b4b50] leading-relaxed">
                    <span className="font-semibold text-[#1d1d1f]">
                      About Followers Gained:{" "}
                    </span>
                    {FOLLOWERS_GAINED_INSTRUCTION}
                  </div>
                </div>

                {/* Compact Backfill Card (shown only when backfill was enabled) */}
                {automation.backfillStatus && (
                  <section>
                    <div className="flex items-center justify-between px-1 mb-2">
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6e6e73]">
                        Previous Comments Backfill
                      </h4>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-[#e5e5ea] text-[#1d1d1f]">
                        {automation.backfillStatus}
                      </span>
                    </div>

                    <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                      <div className="px-4 py-3 flex items-center justify-between text-[13px]">
                        <span className="text-[#4b4b50]">Previous comment replies sent</span>
                        <span className="font-semibold text-[#1d1d1f] tabular-nums">
                          <AnimatedCounter value={automation.previousCommentsReplied ?? 0} />
                        </span>
                      </div>
                      <div className="px-4 py-3 flex items-center justify-between text-[13px]">
                        <span className="text-[#4b4b50]">Previous commenters DMed</span>
                        <span className="font-semibold text-[#1d1d1f] tabular-nums">
                          <AnimatedCounter value={automation.previousCommentsDmed ?? 0} />
                        </span>
                      </div>
                      <div className="px-4 py-3 flex items-center justify-between text-[13px]">
                        <span className="text-[#4b4b50]">Scanned / Matched (7d)</span>
                        <span className="font-semibold text-[#1d1d1f] tabular-nums">
                          <AnimatedCounter value={automation.backfillScanned ?? 0} /> /{" "}
                          <AnimatedCounter value={automation.backfillMatched ?? 0} />
                        </span>
                      </div>
                    </div>
                  </section>
                )}
              </div>

              {/* Sticky Footer */}
              <div className="bg-white/95 backdrop-blur-md px-5 py-3.5 border-t border-[#e5e5ea] flex items-center justify-between gap-2 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setShowDetails(false);
                    onEdit();
                  }}
                  className="rounded-full text-[#1d1d1f] hover:bg-[#f5f5f7] h-9 px-4 text-[13px] font-medium cursor-pointer"
                >
                  <Pencil className="size-3.5 mr-1.5" />
                  Edit Rule
                </Button>
                <Button
                  type="button"
                  onClick={() => setShowDetails(false)}
                  className="rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white h-9 px-5 text-[13px] font-medium cursor-pointer shadow-none"
                >
                  Done
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function AutomationGrid({
  automations,
  filteredAutomations,
  isLoading,
  filterTab,
  setFilterTab,
  onOpenCreationModal,
  onEdit,
  onDelete,
  onToggleStatus,
}: AutomationGridProps) {
  const tabs = [
    { id: "all", label: "All" },
    { id: "active", label: "Active" },
    { id: "inactive", label: "Paused" },
  ] as const;

  const [showLegend, setShowLegend] = useState(false);

  return (
    <section className="font-apple bg-white">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-6 sm:pt-10 pb-12">
        {/* Section Header + Apple iOS Segmented Control */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-5 border-b border-[#e5e5ea]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[20px] sm:text-[26px] font-semibold tracking-tight text-[#1d1d1f]">
                Your Automations
              </h2>
              <p className="text-[12px] sm:text-[13px] text-[#6e6e73] mt-0.5">
                Tap any card to view graphs, followers gained, and rule details.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLegend(true)}
              aria-label="Analytics metrics guide"
              className="sm:hidden size-8 rounded-full bg-[#f5f5f7] border border-[#e5e5ea] text-[#4b4b50] flex items-center justify-center shrink-0"
            >
              <Info className="size-4" />
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              role="tablist"
              aria-label="Filter automations"
              className="relative grid grid-cols-3 p-1 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] w-full sm:w-64"
            >
              {tabs.map((tab) => {
                const active = filterTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilterTab(tab.id)}
                    className={`relative z-10 py-1.5 px-2.5 text-[12px] font-medium rounded-[9px] transition-colors cursor-pointer ${
                      active
                        ? "text-[#1d1d1f]"
                        : "text-[#6e6e73] hover:text-[#1d1d1f]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="autodmGridFilterPill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white rounded-[9px] shadow-[0_1px_3px_rgba(0,0,0,0.08)] -z-10"
                      />
                    )}
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowLegend(true)}
              title="What each metric means"
              className="hidden sm:inline-flex items-center gap-1.5 text-[12px] font-medium text-[#4b4b50] hover:text-[#1d1d1f] bg-[#f5f5f7] hover:bg-[#e5e5ea] border border-[#e5e5ea] px-3 py-1.5 rounded-full transition-colors cursor-pointer shrink-0"
            >
              <Info className="size-3.5" />
              Guide
            </button>

            <span className="hidden md:inline-flex text-[12px] font-medium text-[#6e6e73] bg-[#f5f5f7] border border-[#e5e5ea] px-2.5 py-1.5 rounded-full tabular-nums shrink-0">
              <AnimatedCounter value={automations.length} /> total
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-7 animate-spin text-[#1d1d1f]" />
          </div>
        ) : filteredAutomations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center mt-6 rounded-2xl border border-dashed border-[#d2d2d7] bg-[#fafafc]">
            <div className="size-11 rounded-2xl bg-white border border-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center mb-3 shadow-xs">
              <Zap className="size-5" aria-hidden="true" />
            </div>
            <p className="text-[16px] font-semibold text-[#1d1d1f]">
              No automations in this view
            </p>
            <p className="text-[13px] text-[#6e6e73] mt-1 max-w-xs leading-relaxed">
              {filterTab === "all"
                ? "Create your first post or universal automation to reply to comments and convert followers."
                : "Try switching tabs above or create a new automation rule."}
            </p>
            <Button
              type="button"
              onClick={onOpenCreationModal}
              className="mt-5 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white h-10 px-5 text-[13px] font-medium shadow-none cursor-pointer"
            >
              <Plus className="size-4 mr-1.5" />
              New Automation
            </Button>
          </div>
        ) : (
          <div className="mt-4 bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden shadow-[0_6px_24px_-16px_rgba(0,0,0,0.08)]">
            {filteredAutomations.map((automation) => (
              <AutomationRow
                key={automation.id}
                automation={automation}
                onEdit={() => onEdit(automation)}
                onDelete={() => onDelete(automation.id)}
                onToggle={() => onToggleStatus(automation.id, automation.isActive)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ————— APPLE SETTINGS SHEET: METRICS GUIDE (4 Essential Metrics) ————— */}
      <AnimatePresence>
        {showLegend && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setShowLegend(false)}
            className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 pb-20 sm:pb-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="font-apple w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#f5f5f7] border border-[#e5e5ea] shadow-2xl overflow-hidden"
            >
              <div className="bg-white px-5 py-4 border-b border-[#e5e5ea] flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[18px] font-semibold tracking-tight text-[#1d1d1f]">
                    Analytics Guide
                  </h3>
                  <p className="text-[12px] text-[#6e6e73]">
                    Only the four metrics that drive growth
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLegend(false)}
                  aria-label="Close analytics guide"
                  className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-3">
                <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                  {ESSENTIAL_AUTODM_METRICS.map((metric) => {
                    const Icon = metric.icon;
                    return (
                      <div key={metric.key} className="p-3.5 flex items-start gap-3">
                        <span
                          className={`size-8 rounded-[9px] ${metric.squircleBg} text-white flex items-center justify-center shrink-0 mt-0.5`}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[#1d1d1f]">
                            {metric.label}
                          </p>
                          <p className="text-[12px] leading-relaxed text-[#6e6e73] mt-0.5">
                            {metric.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white px-5 py-3.5 border-t border-[#e5e5ea] flex justify-end">
                <Button
                  type="button"
                  onClick={() => setShowLegend(false)}
                  className="rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white h-9 px-5 text-[13px] font-medium cursor-pointer shadow-none"
                >
                  Got it
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
