"use client";

import { Store } from "@/lib/store";
import { Edit2, Image as ImageIcon, Share2, Check, Store as StoreIcon } from "lucide-react";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

export function StoreHeader({ store, onEdit }: { store: Store; onEdit?: () => void }) {
  const [copied, setCopied] = useState(false);
  const accent = store.themeColor || "#1d1d1f";
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const tl = gsap.timeline();

      tl.fromTo(
        ".gsap-store-card",
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.48, ease: "power3.out" }
      );

      tl.fromTo(
        [".gsap-store-logo", ".gsap-store-text", ".gsap-store-btn"],
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: "power2.out" },
        "-=0.25"
      );
    },
    { scope: containerRef }
  );

  const handleShare = async () => {
    const url = `${window.location.origin}/shop/${store.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Store link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);

    if (navigator.share) {
      try {
        await navigator.share({
          title: store.name,
          url,
        });
      } catch {
        // user cancelled or unavailable
      }
    }
  };

  const isOwner = !!onEdit;

  return (
    <div className="font-apple relative w-full flex flex-col items-center bg-white border-b border-[#e5e5ea]" ref={containerRef}>
      {/* Apple Atelier Hero Banner */}
      <div className="w-full h-44 sm:h-52 lg:h-64 bg-[#f5f5f7] overflow-hidden relative border-b border-[#e5e5ea]">
        {store.banner ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={store.banner} alt="Store Banner" className="w-full h-full object-cover" />
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center text-[#86868b]"
            style={{
              background:
                "linear-gradient(135deg, #f5f5f7 0%, #efeff2 50%, #e8e8ed 100%)",
            }}
          >
            <ImageIcon className="size-8 mb-1.5 opacity-40" />
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] opacity-60">
              Storefront Banner
            </span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/15 to-transparent pointer-events-none" />
      </div>

      {/* Overlapping Elevated Apple Card */}
      <div className="w-full max-w-6xl px-4 sm:px-8 relative -mt-12 sm:-mt-14 z-10 pb-7">
        <div className="gsap-store-card bg-white/95 backdrop-blur-2xl rounded-3xl border border-[#e5e5ea] p-5 sm:p-6 shadow-[0_14px_40px_-16px_rgba(0,0,0,0.12)] flex flex-col sm:flex-row gap-5 sm:gap-6 items-start sm:items-center relative">
          {/* Logo Squircle */}
          <div className="gsap-store-logo shrink-0 -mt-10 sm:-mt-12 rounded-2xl bg-white p-1.5 border border-[#e5e5ea] shadow-[0_10px_24px_-12px_rgba(0,0,0,0.18)]">
            <div className="rounded-xl overflow-hidden size-16 sm:size-22 bg-[#f5f5f7] flex items-center justify-center text-[#86868b]">
              {store.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={store.logoUrl} alt="Store Logo" className="w-full h-full object-cover" />
              ) : (
                <StoreIcon className="size-7 sm:size-8 text-[#4b4b50]" />
              )}
            </div>
          </div>

          {/* Store Identity */}
          <div className="gsap-store-text flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: accent }}
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6e6e73]">
                {isOwner ? "Your Storefront" : "Creator Store"}
              </span>
            </div>

            <h1 className="apple-display text-[24px] sm:text-[32px] font-semibold tracking-[-0.03em] text-[#1d1d1f] truncate leading-tight">
              {store.name || "Untitled Shop"}
            </h1>

            <p className="text-[13px] sm:text-[14px] text-[#6e6e73] mt-0.5">
              Curated{" "}
              <span className="font-editorial italic text-[16px] text-[#4b4b50]">
                by {store.creator || "Creator"}
              </span>
            </p>

            {store.description && (
              <p className="text-[14px] text-[#4b4b50] leading-relaxed max-w-2xl line-clamp-2 mt-2">
                {store.description}
              </p>
            )}
          </div>

          {/* Apple Pill Action Buttons */}
          <div className="gsap-store-btn flex flex-row items-center gap-2.5 shrink-0 w-full sm:w-auto pt-1 sm:pt-0">
            <button
              type="button"
              onClick={handleShare}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-10 px-4 sm:px-5 rounded-full bg-white hover:bg-[#f5f5f7] text-[#1d1d1f] border border-[#d2d2d7] text-[13px] sm:text-[14px] font-medium transition-colors cursor-pointer active:scale-[0.98]"
              title="Share Store"
            >
              {copied ? (
                <Check className="size-4 text-[#047857]" />
              ) : (
                <Share2 className="size-4 text-[#6e6e73]" />
              )}
              <span>{copied ? "Copied" : "Share"}</span>
            </button>

            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-10 px-4 sm:px-5 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[13px] sm:text-[14px] font-medium transition-colors cursor-pointer active:scale-[0.98]"
                title="Edit Store"
              >
                <Edit2 className="size-3.5" />
                <span>Edit Store</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
