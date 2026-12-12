"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  X,
  Search,
  ShoppingBag,
  FolderOpen,
  Store as StoreIcon,
  ChevronRight,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

export type ShopPickerSelection = {
  url: string;
  label: string;
  sourceName: string;
};

type PickerStore = {
  id: string;
  userId?: string;
  name?: string;
  description?: string;
  logoUrl?: string;
  creator?: string;
};

type PickerProduct = {
  id: string;
  storeId: string;
  name: string;
  code?: string;
  description?: string;
  link?: string;
  images?: string[];
  price?: number | string | null;
  category?: string;
};

type PickerCollection = {
  id: string;
  storeId: string;
  name: string;
  description?: string;
  thumbnailUrl?: string;
  productIds?: string[];
  productCount?: number;
  shareToken: string;
};

interface ShopCollectionPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (selection: ShopPickerSelection) => void;
}

function clampMetaLabel(raw: string | undefined, fallback: string): string {
  const cleaned = (raw || "").trim();
  if (!cleaned) return fallback;
  return cleaned.length > 20 ? cleaned.slice(0, 20).trim() : cleaned;
}

function PickerSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="px-1">
        <div className="h-3 w-24 rounded-full bg-[#e5e5ea]" />
      </div>
      <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="px-4 py-3 flex items-center gap-3">
            <div className="size-11 rounded-xl bg-[#f5f5f7] shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-3/5 rounded-full bg-[#e5e5ea]" />
              <div className="h-2.5 w-2/5 rounded-full bg-[#f5f5f7]" />
            </div>
            <div className="size-4 rounded-full bg-[#f5f5f7]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShopCollectionPickerModal({
  isOpen,
  onClose,
  onSelect,
}: ShopCollectionPickerModalProps) {
  const [activeTab, setActiveTab] = useState<"all" | "collections" | "products">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [store, setStore] = useState<PickerStore | null>(null);
  const [collections, setCollections] = useState<PickerCollection[]>([]);
  const [products, setProducts] = useState<PickerProduct[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const loadCatalogFromJavaBackend = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      setSearchQuery("");
      setActiveTab("all");

      try {
        const user = auth.currentUser;
        if (!user) {
          if (!cancelled) setErrorMsg("Please sign in to load your Shop & Collections.");
          return;
        }

        const token = await user.getIdToken();
        const res = await fetch("/api/v1/store-picker/items", {
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        });

        if (!res.ok) {
          throw new Error(`Failed (${res.status})`);
        }

        const data = await res.json();
        if (!cancelled) {
          setStore(data?.store || null);
          setProducts(Array.isArray(data?.products) ? data.products : []);
          setCollections(Array.isArray(data?.collections) ? data.collections : []);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? "Could not load your Shop & Collections right now."
              : "Could not load your Shop & Collections."
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadCatalogFromJavaBackend();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://loomingo.in";

  const filteredCollections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter(
      (c) =>
        (c.name || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q)
    );
  }, [collections, searchQuery]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        (p.name || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const showStoreCard =
    activeTab === "all" &&
    store &&
    (!searchQuery.trim() ||
      (store.name || "").toLowerCase().includes(searchQuery.trim().toLowerCase()));

  const showCollectionsSection =
    (activeTab === "all" || activeTab === "collections") && filteredCollections.length > 0;
  const showProductsSection =
    (activeTab === "all" || activeTab === "products") && filteredProducts.length > 0;

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        data-preview-modal="true"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        onEscapeKeyDown={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="font-apple !fixed !inset-0 !top-0 !left-0 !translate-x-0 !translate-y-0 !z-[90] !max-w-none !w-screen !h-[100dvh] !rounded-none !border-none !bg-black/50 backdrop-blur-sm p-0 sm:p-4 pb-16 sm:pb-4 flex items-end sm:items-center justify-center shadow-none outline-none gap-0"
      >
        <DialogTitle className="sr-only">Pick from Store</DialogTitle>
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 390, damping: 32 }}
          onClick={(e) => e.stopPropagation()}
          className="font-apple bg-[#f5f5f7] w-full max-w-md max-h-[84dvh] rounded-t-[30px] sm:rounded-[30px] border border-[#e5e5ea] shadow-2xl flex flex-col overflow-hidden"
        >
            {/* iPhone Grabber + Sticky White Header */}
            <div className="bg-white/95 backdrop-blur-md px-5 pt-2.5 pb-3.5 border-b border-[#e5e5ea] shrink-0 space-y-3">
              <div className="w-10 h-1 rounded-full bg-[#d2d2d7] mx-auto sm:hidden" />

              <div className="flex items-start justify-between gap-2 pt-0.5">
                <div>
                  <h3 className="text-[18px] font-semibold tracking-tight text-[#1d1d1f]">
                    Pick from Store
                  </h3>
                  <p className="text-[12px] text-[#6e6e73] mt-0.5">
                    Tap any product, collection, or storefront to link in 1 click
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Shop picker"
                  className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Apple Segmented Control */}
              <div className="grid grid-cols-3 p-1 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea]">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "collections", label: `Collections (${collections.length})` },
                    { id: "products", label: `Products (${products.length})` },
                  ] as const
                ).map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-1.5 px-2 rounded-[9px] text-[11px] sm:text-[12px] font-medium transition-all cursor-pointer truncate ${
                        active
                          ? "bg-white text-[#1d1d1f] shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                          : "text-[#6e6e73] hover:text-[#1d1d1f]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* iPhone Search Field */}
              <div className="relative">
                <Search className="size-3.5 text-[#86868b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products or collections..."
                  className="w-full h-9 pl-8 pr-8 rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] focus:bg-white text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] outline-none focus:border-[#1d1d1f] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#86868b] hover:text-[#1d1d1f] cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable iPhone Settings Grouped List Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar">
              {isLoading ? (
                <PickerSkeleton />
              ) : errorMsg ? (
                <div className="bg-white rounded-2xl border border-[#e5e5ea] p-6 text-center space-y-2.5">
                  <div className="size-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                    <AlertCircle className="size-5" />
                  </div>
                  <p className="text-[14px] font-semibold text-[#1d1d1f]">{errorMsg}</p>
                  <p className="text-[12px] text-[#6e6e73]">
                    You can still paste any custom link directly into the URL field.
                  </p>
                </div>
              ) : !store ? (
                <div className="bg-white rounded-2xl border border-[#e5e5ea] p-6 text-center space-y-3">
                  <div className="size-11 rounded-2xl bg-[#1d1d1f] text-white flex items-center justify-center mx-auto">
                    <StoreIcon className="size-5" />
                  </div>
                  <div>
                    <p className="text-[15px] font-semibold text-[#1d1d1f]">
                      No Shop set up yet
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-1 leading-relaxed">
                      Add products and collections inside Store Studio to link them automatically in DMs.
                    </p>
                  </div>
                  <Link
                    href="/store"
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[13px] font-medium px-4 py-2 transition-colors"
                  >
                    Open Store Studio
                    <ExternalLink className="size-3.5" />
                  </Link>
                </div>
              ) : !showStoreCard && !showCollectionsSection && !showProductsSection ? (
                <div className="bg-white rounded-2xl border border-[#e5e5ea] p-6 text-center space-y-2">
                  <ShoppingBag className="size-7 text-[#86868b] mx-auto" />
                  <p className="text-[14px] font-semibold text-[#1d1d1f]">No matching items</p>
                  <p className="text-[12px] text-[#6e6e73]">
                    {searchQuery
                      ? `Nothing matched "${searchQuery}" in your store.`
                      : "Your shop has no items in this tab yet."}
                  </p>
                </div>
              ) : (
                <>
                  {/* Section 1: My Shop Storefront */}
                  {showStoreCard && store && (
                    <section>
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-1.5">
                        Storefront
                      </h4>
                      <div className="bg-white rounded-2xl border border-[#e5e5ea] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            onSelect({
                              url: `${origin}/shop/${store.id}`,
                              label: clampMetaLabel(store.name, "Visit My Shop"),
                              sourceName: store.name || "My Shop",
                            });
                            onClose();
                          }}
                          className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-[#fafafc] active:bg-[#f5f5f7] transition-colors cursor-pointer"
                        >
                          <div className="size-11 rounded-xl bg-[#1d1d1f] text-white overflow-hidden shrink-0 flex items-center justify-center border border-[#e5e5ea]">
                            {store.logoUrl ? (
                              <img
                                src={store.logoUrl}
                                alt={store.name || "Store"}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <StoreIcon className="size-5" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[14px] font-semibold text-[#1d1d1f] truncate">
                              {store.name || "My Loomingo Shop"}
                            </p>
                            <p className="text-[11px] text-[#6e6e73] truncate mt-0.5">
                              Full storefront · {products.length} products
                            </p>
                          </div>
                          <ChevronRight className="size-4 text-[#c7c7cc] shrink-0" />
                        </button>
                      </div>
                    </section>
                  )}

                  {/* Section 2: Collections */}
                  {showCollectionsSection && (
                    <section>
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-1.5">
                        Collections · {filteredCollections.length}
                      </h4>
                      <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                        {filteredCollections.map((col) => {
                          const deepLink = `${origin}/shop/collection/${col.shareToken}`;
                          const count =
                            typeof col.productCount === "number"
                              ? col.productCount
                              : col.productIds?.length || 0;
                          return (
                            <button
                              key={col.id}
                              type="button"
                              onClick={() => {
                                onSelect({
                                  url: deepLink,
                                  label: clampMetaLabel(col.name, "Shop Collection"),
                                  sourceName: col.name,
                                });
                                onClose();
                              }}
                              className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-[#fafafc] active:bg-[#f5f5f7] transition-colors cursor-pointer"
                            >
                              <div className="size-11 rounded-xl bg-[#5856d6] text-white overflow-hidden shrink-0 flex items-center justify-center">
                                {col.thumbnailUrl ? (
                                  <img
                                    src={col.thumbnailUrl}
                                    alt={col.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <FolderOpen className="size-5" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-[14px] font-semibold text-[#1d1d1f] truncate">
                                  {col.name}
                                </p>
                                <p className="text-[11px] text-[#6e6e73] truncate mt-0.5">
                                  {count} {count === 1 ? "item" : "items"} · Collection link
                                </p>
                              </div>
                              <ChevronRight className="size-4 text-[#c7c7cc] shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Section 3: Shop Products */}
                  {showProductsSection && (
                    <section>
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-1.5">
                        Listed Products · {filteredProducts.length}
                      </h4>
                      <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                        {filteredProducts.map((prod) => {
                          const shopProductUrl = `${origin}/shop/${prod.storeId || store.id}/${prod.code || prod.id}`;
                          const thumb = prod.images?.[0];
                          const priceLabel =
                            prod.price != null && Number(prod.price) > 0
                              ? `₹${Number(prod.price).toLocaleString("en-IN")}`
                              : null;
                          return (
                            <div key={prod.id} className="px-4 py-3 space-y-2">
                              <button
                                type="button"
                                onClick={() => {
                                  onSelect({
                                    url: shopProductUrl,
                                    label: clampMetaLabel(prod.name, "Shop Product"),
                                    sourceName: prod.name,
                                  });
                                  onClose();
                                }}
                                className="w-full flex items-center gap-3 text-left hover:opacity-85 transition-opacity cursor-pointer"
                              >
                                <div className="size-11 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] overflow-hidden shrink-0 flex items-center justify-center">
                                  {thumb ? (
                                    <img
                                      src={thumb}
                                      alt={prod.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <ShoppingBag className="size-5 text-[#6e6e73]" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-[14px] font-semibold text-[#1d1d1f] truncate">
                                    {prod.name}
                                  </p>
                                  <p className="text-[11px] text-[#6e6e73] truncate mt-0.5">
                                    {[priceLabel, prod.category || "Shop Item"]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </p>
                                </div>
                                <ChevronRight className="size-4 text-[#c7c7cc] shrink-0" />
                              </button>

                              {prod.link && (
                                <div className="pl-14 flex items-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSelect({
                                        url: prod.link as string,
                                        label: clampMetaLabel(prod.name, "Shop Now"),
                                        sourceName: `${prod.name} (Direct Link)`,
                                      });
                                      onClose();
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1d1d1f] bg-[#f5f5f7] hover:bg-[#e5e5ea] border border-[#e5e5ea] rounded-full px-2.5 py-0.5 transition-colors cursor-pointer"
                                  >
                                    <ExternalLink className="size-2.5" />
                                    Use direct affiliate link instead
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </>
              )}
            </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
