"use client";

import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Share2,
  Check,
  ArrowUpRight,
  MessageCircle,
  Globe,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { Product } from "@/lib/store";
import { toast } from "sonner";

function getDestinationHost(rawUrl?: string): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function formatInrPrice(price?: number | null): string | null {
  if (price == null || Number.isNaN(Number(price))) return null;
  const num = Number(price);
  const hasFraction = Math.abs(num % 1) > 0.001;
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function openProductDestination(product: Product) {
  if (product.isWhatsapp && product.whatsappNumber) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://loomingo.in";
    const productLink = `${origin}/shop/${product.storeId}/${product.code || product.id}`;
    const formatted = formatInrPrice(product.price);
    const msgText = formatted
      ? `Hi, I would like to purchase ${product.name} for ${formatted}.\n\nProduct Link: ${productLink}`
      : `Hi, I would like to inquire about ${product.name}.\n\nProduct Link: ${productLink}`;
    window.open(
      `https://wa.me/${product.whatsappNumber}?text=${encodeURIComponent(msgText)}`,
      "_blank",
      "noopener,noreferrer"
    );
    return;
  }

  if (product.link) {
    window.open(product.link, "_blank", "noopener,noreferrer");
  }
}

interface ProductShowcaseProps {
  product: Product;
  headerActions?: ReactNode;
  storeName?: string;
  creatorName?: string;
  compact?: boolean;
}

export function ProductShowcase({
  product,
  headerActions,
  storeName,
  creatorName,
  compact = false,
}: ProductShowcaseProps) {
  const [currentImage, setCurrentImage] = useState(0);
  const [copied, setCopied] = useState(false);

  const images =
    product.images?.filter((src) => Boolean(src && src.trim())) || [];
  const hasMultipleImages = images.length > 1;
  const formattedPrice = formatInrPrice(product.price);
  const destinationHost = getDestinationHost(product.link);
  const categoryList = product.category
    ? product.category
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 2)
    : [];

  const canOpenAction = Boolean(
    (product.isWhatsapp && product.whatsappNumber) || (product.link && product.link.trim())
  );

  const nextImage = () => {
    if (!hasMultipleImages) return;
    setCurrentImage((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    if (!hasMultipleImages) return;
    setCurrentImage((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const code = product.code || product.id;
    const url = `${window.location.origin}/shop/${product.storeId}/${code}`;

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Product link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }

    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, url });
      } catch {
        // User dismissed share sheet
      }
    }
  };

  return (
    <div
      className={`font-apple grid grid-cols-1 md:grid-cols-[1.06fr_1fr] bg-white overflow-hidden ${
        compact ? "flex-1 min-h-0" : ""
      }`}
    >
      {/* Left: Apple Studio Media Stage */}
      <div className="bg-[#f5f5f7] p-4 sm:p-6 flex flex-col justify-center gap-3 border-b md:border-b-0 md:border-r border-[#e5e5ea] shrink-0">
        <div className="relative aspect-square w-full max-h-[340px] md:max-h-[420px] mx-auto bg-white rounded-[22px] border border-[#e5e5ea] shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden flex items-center justify-center p-3 sm:p-5">
          {images[currentImage] ? (
            <motion.img
              key={images[currentImage]}
              initial={{ opacity: 0.4, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              src={images[currentImage]}
              alt={product.name}
              className="w-full h-full object-contain select-none"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 text-[#86868b]">
              <div className="size-12 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-center">
                <ShoppingBag className="size-5 text-[#6e6e73]" />
              </div>
              <span className="text-[12px] font-medium">No preview image</span>
            </div>
          )}

          {hasMultipleImages && (
            <>
              <button
                type="button"
                onClick={prevImage}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 size-9 rounded-full bg-white/95 backdrop-blur-md border border-[#e5e5ea] text-[#1d1d1f] hover:bg-white shadow-sm flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={nextImage}
                aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 size-9 rounded-full bg-white/95 backdrop-blur-md border border-[#e5e5ea] text-[#1d1d1f] hover:bg-white shadow-sm flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
              >
                <ChevronRight className="size-4" />
              </button>

              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-[#1d1d1f]/75 backdrop-blur-md text-white text-[11px] font-medium tabular-nums">
                {currentImage + 1} / {images.length}
              </div>
            </>
          )}
        </div>

        {/* Interactive Thumbnail Filmstrip */}
        {hasMultipleImages && (
          <div className="flex items-center justify-center gap-2.5 pt-0.5">
            {images.map((src, idx) => {
              const active = idx === currentImage;
              return (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setCurrentImage(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`size-13 rounded-xl bg-white overflow-hidden p-1 transition-all cursor-pointer ${
                    active
                      ? "ring-2 ring-[#1d1d1f] border border-transparent shadow-sm"
                      : "border border-[#e5e5ea] opacity-70 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-contain rounded-lg"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Curated Details & Apple Grouped Specs */}
      <div className="flex flex-col min-h-0 bg-white">
        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5 custom-scrollbar">
          {/* Top Utility & Metadata Row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {categoryList.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#f5f5f7] border border-[#e5e5ea] text-[11px] font-medium text-[#6e6e73]"
                >
                  {cat}
                </span>
              ))}
              {product.affiliatePlatform && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#f5f5f7] border border-[#e5e5ea] text-[11px] font-medium text-[#1d1d1f]">
                  <Sparkles className="size-3 text-[#6e6e73]" />
                  {product.affiliatePlatform}
                </span>
              )}
              {product.code && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#f5f5f7] border border-[#e5e5ea] text-[10px] font-mono text-[#86868b]">
                  #{product.code}
                </span>
              )}
            </div>

            {headerActions && (
              <div className="flex items-center gap-1.5 shrink-0">{headerActions}</div>
            )}
          </div>

          {/* Product Heading & Price */}
          <div className="space-y-2">
            {(storeName || creatorName) && (
              <p className="text-[12px] font-medium text-[#6e6e73]">
                {storeName}
                {creatorName ? (
                  <>
                    {" "}
                    · curated{" "}
                    <span className="font-editorial italic text-[#1d1d1f] text-[14px]">
                      by {creatorName}
                    </span>
                  </>
                ) : null}
              </p>
            )}
            <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[#1d1d1f] leading-[1.18]">
              {product.name}
            </h2>
            {formattedPrice && (
              <div className="flex items-baseline gap-2 pt-0.5">
                <span className="text-[22px] sm:text-[25px] font-semibold text-[#1d1d1f] tabular-nums tracking-tight">
                  {formattedPrice}
                </span>
                <span className="text-[11px] font-medium text-[#86868b]">
                  Listed price
                </span>
              </div>
            )}
          </div>

          {/* Apple Settings-Style Grouped Details */}
          <div className="rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
            <div className="p-4 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                Overview
              </p>
              <p className="text-[13px] sm:text-[14px] text-[#4b4b50] leading-relaxed whitespace-pre-wrap">
                {product.description?.trim()
                  ? product.description
                  : "Hand-picked recommendation ready to view or order directly."}
              </p>
            </div>

            <div className="px-4 py-3 flex items-center gap-3">
              <div
                className={`size-9 rounded-xl flex items-center justify-center shrink-0 ${
                  product.isWhatsapp
                    ? "bg-emerald-600 text-white"
                    : "bg-[#1d1d1f] text-white"
                }`}
              >
                {product.isWhatsapp ? (
                  <MessageCircle className="size-4" />
                ) : (
                  <Globe className="size-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#1d1d1f] truncate">
                  {product.isWhatsapp
                    ? "Direct WhatsApp Order"
                    : product.affiliatePlatform
                      ? `Shop via ${product.affiliatePlatform}`
                      : "External Product Link"}
                </p>
                <p className="text-[11px] text-[#6e6e73] truncate">
                  {product.isWhatsapp
                    ? "Starts a pre-filled WhatsApp message with details"
                    : destinationHost
                      ? `Opens safely at ${destinationHost}`
                      : "Opens verified product destination"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Apple CTA Bar */}
        <div className="px-5 sm:px-7 py-4 bg-white/95 backdrop-blur-md border-t border-[#e5e5ea] flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={!canOpenAction}
            onClick={() => openProductDestination(product)}
            className="flex-1 h-11 sm:h-12 px-5 rounded-full bg-[#1d1d1f] hover:bg-[#333336] disabled:opacity-45 text-white text-[14px] sm:text-[15px] font-medium flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
          >
            {product.isWhatsapp ? (
              <>
                <MessageCircle className="size-4" />
                <span>Order on WhatsApp</span>
              </>
            ) : (
              <>
                <span>Get it now</span>
                <ArrowUpRight className="size-4" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share product"
            className="h-11 sm:h-12 px-4 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] border border-[#e5e5ea] text-[#1d1d1f] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            {copied ? (
              <>
                <Check className="size-4 text-emerald-600" />
                <span className="hidden sm:inline">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="size-4" />
                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
