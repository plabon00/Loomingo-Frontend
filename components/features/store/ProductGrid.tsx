"use client";

import { useState } from "react";
import { Edit2, Trash2, ArrowUpRight, Share2, Check, Plus, PackageOpen } from "lucide-react";
import type { Product } from "@/lib/store";
import { ProductPreviewModal } from "@/components/modals/product-preview-modal";
import { motion, AnimatePresence } from "motion/react";

const cardTransition = { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const };

export default function ProductGrid({
  products,
  onEdit,
  onDelete,
  onAddProduct,
  initialPreviewProduct,
  themeColor,
  selectionMode = false,
  selectedIds = [],
  onToggleSelect,
  variant = "card",
}: {
  products: Product[];
  onEdit?: (p: Product) => void;
  onDelete?: (id: string) => void;
  onAddProduct?: () => void;
  initialPreviewProduct?: Product | null;
  themeColor?: string;
  selectionMode?: boolean;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  variant?: "card" | "flat";
}) {
  const [previewProduct, setPreviewProduct] = useState<Product | null>(initialPreviewProduct || null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const accent = themeColor || "#1d1d1f";

  if (products.length === 0 && !onAddProduct) {
    return (
      <div className="font-apple flex flex-col items-center text-center py-20 px-4 text-[#6e6e73] text-sm border border-dashed border-[#d2d2d7] rounded-2xl bg-white">
        <div className="size-11 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-center mb-3">
          <PackageOpen className="size-5 text-[#6e6e73]" />
        </div>
        <p className="text-[16px] font-semibold text-[#1d1d1f]">Nothing listed yet</p>
        <p className="text-[13px] text-[#6e6e73] mt-1">Products added to this shop will appear here.</p>
      </div>
    );
  }

  const handleShare = (e: React.MouseEvent, p: Product) => {
    e.stopPropagation();
    const code = p.code || p.id;
    navigator.clipboard.writeText(`${window.location.origin}/shop/${p.storeId}/${code}`);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleEdit = (e: React.MouseEvent, p: Product) => {
    e.stopPropagation();
    onEdit?.(p);
  };

  const handleDelete = (e: React.MouseEvent, p: Product) => {
    e.stopPropagation();
    onDelete?.(p.id);
  };

  return (
    <>
      <div className="font-apple grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
        {onAddProduct && (
          <motion.div
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={cardTransition}
            onClick={onAddProduct}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onAddProduct();
              }
            }}
            className="group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#d2d2d7] hover:border-[#1d1d1f] bg-white hover:bg-[#fafafc] transition-all duration-200 h-full min-h-[220px] sm:min-h-[300px] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#1d1d1f]/25 p-4 text-center"
          >
            <div className="size-12 rounded-2xl bg-[#1d1d1f] text-white flex items-center justify-center mb-3.5 transition-transform duration-300 group-hover:scale-105 shadow-xs">
              <Plus className="size-5" />
            </div>
            <span className="font-semibold text-[14px] text-[#1d1d1f]">Add Product</span>
            <span className="text-[12px] text-[#6e6e73] mt-0.5">
              Stock your storefront
            </span>
          </motion.div>
        )}

        <AnimatePresence mode="popLayout">
          {products.map((p, index) => {
            const isSelected = selectionMode && selectedIds.includes(p.id);
            return (
              <motion.div
                layout
                key={p.id}
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
                transition={{ ...cardTransition, delay: Math.min(index * 0.04, 0.3) }}
                onClick={() => {
                  if (selectionMode && onToggleSelect) {
                    onToggleSelect(p.id);
                  } else {
                    setPreviewProduct(p);
                  }
                }}
                className={`group relative flex flex-col overflow-hidden transition-all duration-200 h-full cursor-pointer ${
                  variant === "flat"
                    ? `bg-transparent rounded-2xl ${isSelected ? "ring-2 ring-[#1d1d1f]" : "hover:-translate-y-1"}`
                    : `bg-white rounded-2xl ${
                        isSelected
                          ? "border-2 border-[#1d1d1f] shadow-md"
                          : "border border-[#e5e5ea] hover:border-[#d2d2d7] shadow-[0_6px_20px_-14px_rgba(0,0,0,0.08)] hover:shadow-[0_14px_30px_-16px_rgba(0,0,0,0.14)] hover:-translate-y-0.5"
                      }`
                }`}
              >
                {/* Image Section */}
                <div
                  className={`aspect-[4/5] relative overflow-hidden ${
                    variant === "flat" ? "bg-white/60 rounded-2xl" : "bg-[#f5f5f7] border-b border-[#f2f2f7]"
                  }`}
                >
                  {selectionMode && (
                    <div
                      className={`absolute top-2.5 left-2.5 z-20 size-6 rounded-full flex items-center justify-center transition-all duration-200 shadow-sm ${
                        isSelected
                          ? "bg-[#1d1d1f] text-white scale-105"
                          : "bg-white/95 backdrop-blur-sm border border-[#d2d2d7] text-transparent"
                      }`}
                    >
                      <Check className="size-3.5 stroke-[3]" />
                    </div>
                  )}

                  {selectionMode && (
                    <div
                      className={`absolute inset-0 z-10 transition-colors duration-200 pointer-events-none ${
                        isSelected ? "bg-black/10" : "bg-transparent group-hover:bg-black/[0.04]"
                      }`}
                    />
                  )}

                  {p.images?.[0] ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      loading="lazy"
                      className={`w-full h-full object-cover transition-transform duration-500 ease-[0.22,1,0.36,1] ${
                        isSelected ? "scale-[1.02]" : "group-hover:scale-[1.06]"
                      }`}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-[#c7c7cc]">
                      <PackageOpen className="size-8" />
                    </div>
                  )}

                  {/* Quick Floating Action Pills */}
                  {!selectionMode && (
                    <div className="absolute top-2.5 right-2.5 z-30 flex flex-col gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
                      <button
                        type="button"
                        onClick={(e) => handleShare(e, p)}
                        className="size-8 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center text-[#4b4b50] hover:text-[#1d1d1f] shadow-sm border border-[#e5e5ea] transition-transform active:scale-95 cursor-pointer"
                        aria-label="Share product"
                      >
                        {copiedId === p.id ? (
                          <Check className="size-3.5 text-[#047857]" />
                        ) : (
                          <Share2 className="size-3.5" />
                        )}
                      </button>

                      {onEdit && (
                        <button
                          type="button"
                          onClick={(e) => handleEdit(e, p)}
                          className="size-8 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center text-[#4b4b50] hover:text-[#1d1d1f] shadow-sm border border-[#e5e5ea] transition-transform active:scale-95 cursor-pointer"
                          aria-label="Edit product"
                        >
                          <Edit2 className="size-3.5" />
                        </button>
                      )}

                      {onDelete && (
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, p)}
                          className="size-8 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center text-[#6e6e73] hover:text-red-600 shadow-sm border border-[#e5e5ea] transition-transform active:scale-95 cursor-pointer"
                          aria-label="Delete product"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="p-3.5 flex flex-col flex-grow bg-white">
                  <h3 className="text-[14px] font-semibold text-[#1d1d1f] truncate tracking-tight">
                    {p.name}
                  </h3>
                  {p.description && (
                    <p className="text-[12px] text-[#6e6e73] truncate mt-0.5">
                      {p.description}
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[15px] font-semibold text-[#1d1d1f] tabular-nums">
                      {p.price != null ? `₹${Number(p.price).toLocaleString("en-IN")}` : "View price"}
                    </span>
                    {p.category && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#f5f5f7] text-[#6e6e73] truncate max-w-[90px]">
                        {p.category.split(",")[0]}
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Button */}
                {!selectionMode && (
                  <div className="px-3.5 pb-3.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (p.isWhatsapp && p.whatsappNumber) {
                          const productLink = `${window.location.origin}/shop/${p.storeId}/${p.code || p.id}`;
                          const msg = encodeURIComponent(
                            `Hi, I would like to purchase ${p.name} for ₹${Number(p.price).toFixed(2)}.\n\nProduct Link: ${productLink}`
                          );
                          window.open(`https://wa.me/${p.whatsappNumber}?text=${msg}`, "_blank");
                        } else {
                          window.open(p.link || "#", "_blank");
                        }
                      }}
                      style={variant === "flat" ? { backgroundColor: accent } : undefined}
                      className={`group/btn w-full h-9 flex items-center justify-center gap-1.5 text-white text-[12px] font-medium rounded-full transition-all cursor-pointer ${
                        variant === "flat"
                          ? "hover:brightness-105"
                          : "bg-[#1d1d1f] hover:bg-[#333336]"
                      }`}
                    >
                      <span>Get it now</span>
                      <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                    </button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {previewProduct && (
        <ProductPreviewModal
          product={previewProduct}
          onClose={() => setPreviewProduct(null)}
          themeColor={themeColor}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}
    </>
  );
}
