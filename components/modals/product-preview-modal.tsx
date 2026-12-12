"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { X, Edit2, Trash2, MoreHorizontal } from "lucide-react";
import { Product } from "@/lib/store";
import { ProductShowcase } from "@/components/features/store/ProductShowcase";

export function ProductPreviewModal({
  product,
  onClose,
  onEdit,
  onDelete,
}: {
  product: Product;
  onClose: () => void;
  themeColor?: string;
  onEdit?: (p: Product) => void;
  onDelete?: (id: string) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const headerActions = (
    <>
      {(onEdit || onDelete) && (
        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
            aria-label="Product actions"
            className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center transition-colors cursor-pointer"
          >
            <MoreHorizontal className="size-4" />
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-full mt-2 w-44 bg-white rounded-2xl shadow-xl border border-[#e5e5ea] overflow-hidden py-1 z-30 animate-in fade-in zoom-in-95 duration-150"
            >
              {onEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onClose();
                    onEdit(product);
                  }}
                  className="w-full text-left px-3.5 py-2.5 text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Edit2 className="size-3.5 text-[#6e6e73]" />
                  <span>Edit Product</span>
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onClose();
                    onDelete(product.id);
                  }}
                  className="w-full text-left px-3.5 py-2.5 text-[13px] font-medium text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors cursor-pointer border-t border-[#e5e5ea]"
                >
                  <Trash2 className="size-3.5" />
                  <span>Delete Product</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onClose}
        aria-label="Close product preview"
        className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center transition-colors cursor-pointer"
      >
        <X className="size-4" />
      </button>
    </>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="font-apple fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-md sm:p-5"
    >
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        onClick={(e) => {
          e.stopPropagation();
          if (menuOpen) setMenuOpen(false);
        }}
        className="relative w-full max-w-4xl max-h-[92dvh] bg-white rounded-t-[30px] sm:rounded-[28px] border border-[#e5e5ea] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Mobile grabber bar */}
        <div className="sm:hidden bg-[#f5f5f7] pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#d2d2d7]" />
        </div>

        <ProductShowcase
          product={product}
          headerActions={headerActions}
          compact
        />
      </motion.div>
    </motion.div>
  );
}
