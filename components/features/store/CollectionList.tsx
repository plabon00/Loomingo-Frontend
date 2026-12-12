"use client";

import { useState } from "react";
import { Share2, Trash2, Check, PackageOpen, FolderOpen, ChevronRight, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import type { ProductCollection } from "@/lib/store";

interface CollectionListProps {
  collections: ProductCollection[];
  onDelete: (id: string) => void;
  themeColor?: string;
  isLoading?: boolean;
}

export function CollectionList({ collections, onDelete, isLoading = false }: CollectionListProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
        {[1, 2, 3].map((n) => (
          <div key={n} className="bg-white rounded-2xl border border-[#e5e5ea] p-4 space-y-3">
            <div className="w-full aspect-[2/1] rounded-xl bg-[#f5f5f7]" />
            <div className="h-4 w-2/3 rounded-full bg-[#e5e5ea]" />
            <div className="h-3 w-full rounded-full bg-[#f5f5f7]" />
            <div className="pt-3 border-t border-[#f2f2f7] flex items-center justify-between">
              <div className="h-5 w-20 rounded-full bg-[#f5f5f7]" />
              <div className="size-4 rounded-full bg-[#f5f5f7]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (collections.length === 0) {
    return (
      <div className="font-apple flex flex-col items-center text-center py-16 px-4 bg-white rounded-2xl border border-dashed border-[#d2d2d7]">
        <div className="size-12 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] text-[#5856d6] flex items-center justify-center mb-3.5">
          <FolderOpen className="size-6" />
        </div>
        <p className="text-[16px] font-semibold text-[#1d1d1f]">No collections yet</p>
        <p className="text-[13px] text-[#6e6e73] mt-1 max-w-xs leading-relaxed">
          Switch to the Products tab, tap Select, and bundle products into a shareable collection link for Reels &amp; AutoDM.
        </p>
      </div>
    );
  }

  const handleShare = (e: React.MouseEvent, collection: ProductCollection) => {
    e.stopPropagation();
    const link = `${window.location.origin}/shop/collection/${collection.shareToken}`;
    navigator.clipboard.writeText(link);
    setCopiedId(collection.id);
    setTimeout(() => setCopiedId(null), 2000);

    if (navigator.share) {
      navigator.share({ title: collection.name, url: link }).catch(() => {});
    }
  };

  const handleDelete = async (e: React.MouseEvent, collection: ProductCollection) => {
    e.stopPropagation();
    setDeletingId(collection.id);
    await onDelete(collection.id);
    setDeletingId(null);
  };

  const handleCardClick = (collection: ProductCollection) => {
    window.open(`/shop/collection/${collection.shareToken}`, "_blank");
  };

  return (
    <div className="font-apple grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <AnimatePresence mode="popLayout">
        {collections.map((collection, index) => {
          const productCount = Array.isArray(collection.productIds)
            ? collection.productIds.length
            : JSON.parse((collection.productIds as any) || "[]").length;

          return (
            <motion.div
              layout
              key={collection.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: Math.min(index * 0.04, 0.24) }}
              whileHover={{ y: -2 }}
              onClick={() => handleCardClick(collection)}
              className="group relative bg-white border border-[#e5e5ea] hover:border-[#d2d2d7] rounded-2xl p-4 shadow-[0_6px_22px_-16px_rgba(0,0,0,0.08)] hover:shadow-[0_14px_32px_-16px_rgba(0,0,0,0.14)] transition-all duration-200 cursor-pointer overflow-hidden flex flex-col justify-between gap-3"
            >
              <div>
                {collection.thumbnailUrl ? (
                  <div className="w-full aspect-[2/1] rounded-xl overflow-hidden mb-3.5 bg-[#f5f5f7] border border-[#e5e5ea]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={collection.thumbnailUrl} alt={collection.name} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-full aspect-[2.6/1] rounded-xl mb-3.5 bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-center">
                    <span className="size-10 rounded-xl bg-[#5856d6] text-white flex items-center justify-center shadow-xs">
                      <FolderOpen className="size-5" />
                    </span>
                  </div>
                )}

                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <h3 className="text-[16px] font-semibold text-[#1d1d1f] truncate">
                      {collection.name}
                    </h3>
                    {collection.description && (
                      <p className="text-[12px] text-[#6e6e73] mt-1 line-clamp-2 leading-relaxed">
                        {collection.description}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => handleShare(e, collection)}
                      className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] flex items-center justify-center text-[#4b4b50] hover:text-[#1d1d1f] transition-colors cursor-pointer"
                      aria-label="Copy share link"
                    >
                      {copiedId === collection.id ? (
                        <Check className="size-3.5 text-[#047857]" />
                      ) : (
                        <Share2 className="size-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, collection)}
                      disabled={deletingId === collection.id}
                      className="size-8 rounded-full bg-[#f5f5f7] hover:bg-red-50 flex items-center justify-center text-[#6e6e73] hover:text-red-600 transition-colors cursor-pointer disabled:opacity-50"
                      aria-label="Delete collection"
                    >
                      {deletingId === collection.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#f2f2f7]">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#f5f5f7] border border-[#e5e5ea] text-[#1d1d1f] tabular-nums">
                    <PackageOpen className="size-3 text-[#5856d6]" />
                    {productCount} {productCount === 1 ? "item" : "items"}
                  </span>
                  <span className="text-[11px] text-[#86868b] tabular-nums">
                    {new Date(collection.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <ChevronRight className="size-4 text-[#c7c7cc] group-hover:text-[#1d1d1f] group-hover:translate-x-0.5 transition-all" />
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
