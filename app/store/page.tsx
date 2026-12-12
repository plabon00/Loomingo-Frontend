"use client";

import { useEffect, useState, useOptimistic, startTransition, useRef, useCallback } from "react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { MobileNavbar, BottomDock, DesktopSidebar } from "@/components/layout/AppNavigation";
import { StoreHeader } from "@/components/features/store/StoreHeader";
import ProductGrid from "@/components/features/store/ProductGrid";
import { CollectionList } from "@/components/features/store/CollectionList";
import { StoreDetailsModal } from "@/components/modals/store-details-modal";
import { ProductModal } from "@/components/modals/product-modal";
import { CreateCollectionModal } from "@/components/modals/create-collection-modal";
import { Store, Product, ProductCollection, API_URL, storeFetcher, mapStoreFromDB, emptyStore } from "@/lib/store";
import { addProductAction, deleteProductAction, saveStoreAction, createCollectionAction, getCollectionsAction, deleteCollectionAction } from "@/app/actions/store";
import { ChevronDown, Trash2, PencilLine, CheckSquare, X, FolderOpen, PackagePlus, ShoppingBag } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import useSWR from "swr";
import { Footer } from "@/components/layout/Footer";
import { Toaster, toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";

type OptimisticAction = { action: "add" | "edit" | "delete"; product: Product };
type StoreTab = "products" | "collections";

function StoreSkeleton() {
  return (
    <div className="font-apple min-h-screen bg-[#f5f5f7] pt-[calc(3.5rem+var(--promo-h,0px))] md:pt-[calc(3rem+var(--promo-h,0px))] pb-24 md:pb-8 animate-pulse">
      <MobileNavbar />
      <DesktopSidebar />
      <BottomDock />

      {/* Storefront Header Skeleton */}
      <div className="bg-white border-b border-[#e5e5ea]">
        <div className="w-full h-44 sm:h-52 lg:h-64 bg-[#efeff2]" />
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 relative -mt-12 sm:-mt-14 pb-7">
          <div className="bg-white rounded-3xl border border-[#e5e5ea] p-5 sm:p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
            <div className="size-16 sm:size-22 -mt-10 sm:-mt-12 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] shrink-0" />
            <div className="flex-1 space-y-2.5 w-full">
              <div className="h-3 w-28 rounded-full bg-[#e5e5ea]" />
              <div className="h-7 w-52 rounded-full bg-[#e5e5ea]" />
              <div className="h-3.5 w-36 rounded-full bg-[#f5f5f7]" />
            </div>
            <div className="flex gap-2.5 w-full sm:w-auto">
              <div className="h-10 w-24 rounded-full bg-[#f5f5f7]" />
              <div className="h-10 w-28 rounded-full bg-[#e5e5ea]" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Shelf Skeleton */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="h-10 w-60 rounded-xl bg-[#e5e5ea]" />
          <div className="h-9 w-24 rounded-full bg-[#e5e5ea]" />
        </div>

        <div className="flex gap-2">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-8 w-20 rounded-full bg-white border border-[#e5e5ea]" />
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-[#e5e5ea] overflow-hidden">
              <div className="aspect-[4/5] bg-[#f5f5f7]" />
              <div className="p-3.5 space-y-2">
                <div className="h-4 w-3/4 rounded-full bg-[#e5e5ea]" />
                <div className="h-3 w-1/2 rounded-full bg-[#f5f5f7]" />
                <div className="h-9 w-full rounded-full bg-[#f5f5f7] mt-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ResponsiveCategories({
  categories,
  activeCategory,
  setActiveCategory,
}: {
  categories: string[];
  activeCategory: string;
  setActiveCategory: (c: string) => void;
}) {
  const [visibleCount, setVisibleCount] = useState(categories.length);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      if (!containerRef.current) return;
      const container = containerRef.current;
      const children = Array.from(container.children) as HTMLElement[];
      const containerWidth = container.parentElement?.offsetWidth || container.offsetWidth;

      const childWidths = children.map((child) => {
        if (child.hasAttribute("data-more-btn")) return 0;
        return child.offsetWidth + 6;
      });
      const totalWidth = childWidths.reduce((a, b) => a + b, 0) - 6;

      if (totalWidth <= containerWidth) {
        setVisibleCount(categories.length);
        return;
      }

      let width = 0;
      let count = 0;
      const moreButtonWidth = 46 + 6;

      for (let i = 0; i < children.length; i++) {
        if (children[i].hasAttribute("data-more-btn")) continue;
        const nextWidth = width + childWidths[i];
        if (nextWidth + moreButtonWidth > containerWidth) break;
        width = nextWidth;
        count++;
      }
      setVisibleCount(Math.max(1, count));
    };

    update();
    window.addEventListener("resize", update);

    const observer = new MutationObserver(update);
    if (containerRef.current) {
      observer.observe(containerRef.current, { childList: true, subtree: true, characterData: true });
    }

    return () => {
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }, [categories]);

  const visibleCategories = categories.slice(0, visibleCount);
  const hiddenCategories = categories.slice(visibleCount);

  return (
    <div className="mb-5 relative w-full overflow-hidden">
      <div
        ref={containerRef}
        className="absolute opacity-0 pointer-events-none flex gap-1.5 w-max"
        aria-hidden="true"
      >
        {categories.map((c) => (
          <button
            key={c}
            className="px-3.5 py-1.5 rounded-full text-[12px] font-medium border whitespace-nowrap"
          >
            {c}
          </button>
        ))}
      </div>

      <div className="flex gap-1.5 items-center w-full">
        <div className="flex gap-1.5 items-center flex-nowrap overflow-hidden">
          {visibleCategories.map((c) => {
            const isActive = activeCategory === c;
            return (
              <button
                key={c as string}
                type="button"
                onClick={() => setActiveCategory(c as string)}
                className={`relative px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                  isActive ? "text-white" : "text-[#4b4b50] hover:text-[#1d1d1f]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="store-category-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#1d1d1f] shadow-xs"
                  />
                )}
                {!isActive && (
                  <span
                    className="absolute inset-0 rounded-full bg-white border border-[#e5e5ea]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{c as string}</span>
              </button>
            );
          })}
        </div>

        {hiddenCategories.length > 0 && (
          <div className="ml-auto flex-shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  data-more-btn
                  className="size-8 rounded-full bg-white text-[#1d1d1f] border border-[#d2d2d7] flex items-center justify-center hover:bg-[#f5f5f7] transition-colors cursor-pointer"
                  aria-label="More categories"
                >
                  <ChevronDown className="size-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 z-[100] max-h-[350px] overflow-y-auto rounded-2xl !bg-white !text-[#1d1d1f] border border-[#e5e5ea] shadow-xl p-1.5"
              >
                {hiddenCategories.map((c) => (
                  <DropdownMenuItem
                    key={c as string}
                    onClick={() => setActiveCategory(c as string)}
                    className={`cursor-pointer rounded-xl px-3.5 py-2 mb-0.5 last:mb-0 text-[13px] font-medium ${
                      activeCategory === c
                        ? "!bg-[#1d1d1f] !text-white"
                        : "!text-[#1d1d1f] hover:!bg-[#f5f5f7] focus:!bg-[#f5f5f7]"
                    }`}
                  >
                    {c as string}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
    </div>
  );
}

export default function StoreManagerPage() {
  const { user } = useAuthUser();

  const { data: rawData, mutate, isLoading } = useSWR(
    user ? `${API_URL}/api/store?userId=${user.uid}` : null,
    storeFetcher
  );

  const [isEditingStore, setIsEditingStore] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  const [confirmAction, setConfirmAction] = useState<{
    type: "edit" | "delete";
    product: Product;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<StoreTab>("products");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showCreateCollection, setShowCreateCollection] = useState(false);
  const [collections, setCollections] = useState<ProductCollection[]>([]);
  const [collectionsLoaded, setCollectionsLoaded] = useState(false);

  const store = rawData?.store
    ? mapStoreFromDB(rawData.store)
    : user
      ? emptyStore(user.uid)
      : null;

  useEffect(() => {
    if (store?.id && !collectionsLoaded) {
      getCollectionsAction(store.id).then((result) => {
        if (result.success) {
          setCollections(result.collections);
        }
        setCollectionsLoaded(true);
      });
    }
  }, [store?.id, collectionsLoaded]);

  const [optimisticProducts, setOptimisticProducts] = useOptimistic(
    store?.products || [],
    (state, { action, product }: OptimisticAction) => {
      if (action === "delete") return state.filter((p) => p.id !== product.id);
      const exists = state.some((p) => p.id === product.id);
      if (exists) return state.map((p) => (p.id === product.id ? product : p));
      return [...state, product];
    }
  );

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const handleExitSelectionMode = useCallback(() => {
    setSelectionMode(false);
    setSelectedIds([]);
  }, []);

  const handleCreateCollection = useCallback(
    async (name: string, description: string, thumbnailUrl: string): Promise<string | null> => {
      if (!store) return null;
      const result = await createCollectionAction(
        store.id,
        name,
        description,
        thumbnailUrl,
        selectedIds
      );
      if (result.success && result.collection) {
        toast.success("Collection created!");
        setCollections((prev) => [result.collection, ...prev]);
        handleExitSelectionMode();
        return result.collection.shareToken;
      } else {
        toast.error("Failed to create collection");
        return null;
      }
    },
    [store, selectedIds, handleExitSelectionMode]
  );

  const handleDeleteCollection = useCallback(async (id: string) => {
    const result = await deleteCollectionAction(id);
    if (result.success) {
      setCollections((prev) => prev.filter((c) => c.id !== id));
      toast.success("Collection deleted");
    } else {
      toast.error("Failed to delete collection");
    }
  }, []);

  if (isLoading || !store || !user) {
    return <StoreSkeleton />;
  }

  const handleSaveStore = async (updated: Store) => {
    setIsEditingStore(false);
    toast.success("Store details updated");
    const result = await saveStoreAction(user.uid, updated);
    if (result.success) {
      mutate({ store: result.store });
    }
  };

  const handleSaveProduct = async (product: Product) => {
    setIsAddingProduct(false);
    setEditingProduct(undefined);

    const isEdit = store.products.some((p) => p.id === product.id);
    const tempProduct = { ...product, id: product.id || Math.random().toString() };

    startTransition(() => {
      setOptimisticProducts({ action: isEdit ? "edit" : "add", product: tempProduct });
    });

    const result = await addProductAction(store.id, store.handle || store.id, product);

    if (result.success) {
      toast.success(isEdit ? "Product updated" : "Product added");
      mutate();
    } else {
      toast.error("Failed to save product");
      mutate();
    }
  };

  const executeDeleteProduct = async (product: Product) => {
    startTransition(() => {
      setOptimisticProducts({ action: "delete", product });
    });

    const result = await deleteProductAction(store.handle || store.id, product.id);

    if (result.success) {
      toast.success("Product deleted");
      mutate();
    } else {
      toast.error("Failed to delete product");
      mutate();
    }
  };

  const allCategories = optimisticProducts.flatMap((p) =>
    p.category ? p.category.split(",").map((s) => s.trim()) : []
  );
  const uniqueCategories = Array.from(new Set(allCategories.filter(Boolean)));
  const hasOthers = uniqueCategories.includes("Others");
  const categories = [
    "All",
    ...uniqueCategories.filter((c) => c !== "Others"),
    ...(hasOthers ? ["Others"] : []),
  ];

  const filteredProducts =
    activeCategory === "All"
      ? optimisticProducts
      : optimisticProducts.filter(
          (p) => p.category && p.category.split(",").map((s) => s.trim()).includes(activeCategory)
        );

  return (
    <div className="font-apple min-h-screen bg-[#f5f5f7] text-[#1d1d1f] pt-[calc(3.5rem+var(--promo-h,0px))] md:pt-[calc(3rem+var(--promo-h,0px))] pb-24 md:pb-0">
      <MobileNavbar />
      <DesktopSidebar />
      <BottomDock />

      <StoreHeader store={store} onEdit={() => setIsEditingStore(true)} />

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
        {/* Apple iOS Segmented Tab Bar + Selection Control */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div
            role="tablist"
            aria-label="Store sections"
            className="relative grid grid-cols-2 p-1 rounded-xl bg-[#e5e5ea]/80 border border-[#d2d2d7]/60 w-full sm:w-72"
          >
            {(
              [
                { id: "products", label: `Products (${optimisticProducts.length})`, icon: ShoppingBag },
                { id: "collections", label: `Collections (${collections.length})`, icon: FolderOpen },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTab(tab.id);
                    handleExitSelectionMode();
                  }}
                  className={`relative z-10 py-1.5 px-3 rounded-[9px] text-[12px] sm:text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    active ? "text-[#1d1d1f]" : "text-[#6e6e73] hover:text-[#1d1d1f]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="storeSegmentedPill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-white rounded-[9px] shadow-[0_1px_3px_rgba(0,0,0,0.08)] -z-10"
                    />
                  )}
                  <Icon className="size-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === "products" && (
            <div className="flex items-center justify-end gap-2">
              <AnimatePresence mode="wait">
                {selectionMode ? (
                  <motion.div
                    key="active"
                    initial={{ opacity: 0, scale: 0.95, x: 8 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95, x: 8 }}
                    transition={{ duration: 0.18 }}
                    className="flex items-center gap-2"
                  >
                    <span className="text-[12px] font-semibold px-3 py-1.5 rounded-full bg-white border border-[#e5e5ea] text-[#1d1d1f] flex items-center gap-1.5 tabular-nums">
                      <CheckSquare className="size-3.5 text-[#5856d6]" />
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={handleExitSelectionMode}
                      className="h-8 px-3.5 rounded-full bg-white hover:bg-[#e5e5ea] border border-[#d2d2d7] text-[#1d1d1f] text-[12px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <X className="size-3.5" />
                      Cancel
                    </button>
                  </motion.div>
                ) : (
                  <motion.button
                    key="inactive"
                    type="button"
                    initial={{ opacity: 0, scale: 0.95, x: 8 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95, x: 8 }}
                    transition={{ duration: 0.18 }}
                    onClick={() => setSelectionMode(true)}
                    className="h-9 px-4 rounded-full bg-white border border-[#d2d2d7] text-[#1d1d1f] text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-[#fafafc] transition-colors cursor-pointer"
                  >
                    <CheckSquare className="size-3.5 text-[#5856d6]" />
                    Bundle Collection
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Animated Content */}
        <AnimatePresence mode="wait">
          {activeTab === "products" && (
            <motion.div
              key="products"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <div className="flex items-baseline justify-between mb-3.5">
                <h2 className="text-[20px] sm:text-[24px] font-semibold tracking-tight text-[#1d1d1f]">
                  Listed Products
                  <span className="font-editorial italic font-normal text-[#6e6e73] text-[18px] sm:text-[20px] ml-2">
                    {optimisticProducts.length === 0
                      ? "— empty shelf"
                      : `${optimisticProducts.length} ${optimisticProducts.length === 1 ? "item" : "items"}`}
                  </span>
                </h2>
              </div>

              <ResponsiveCategories
                categories={categories as string[]}
                activeCategory={activeCategory}
                setActiveCategory={setActiveCategory}
              />

              <ProductGrid
                products={filteredProducts}
                onEdit={
                  selectionMode
                    ? undefined
                    : (p) => setConfirmAction({ type: "edit", product: p })
                }
                onDelete={
                  selectionMode
                    ? undefined
                    : (id) => {
                        const p = store.products.find((x) => x.id === id);
                        if (p) setConfirmAction({ type: "delete", product: p });
                      }
                }
                onAddProduct={selectionMode ? undefined : () => setIsAddingProduct(true)}
                themeColor={store.themeColor}
                selectionMode={selectionMode}
                selectedIds={selectedIds}
                onToggleSelect={handleToggleSelect}
              />
            </motion.div>
          )}

          {activeTab === "collections" && (
            <motion.div
              key="collections"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <div className="flex items-baseline justify-between mb-5">
                <h2 className="text-[20px] sm:text-[24px] font-semibold tracking-tight text-[#1d1d1f]">
                  Collections
                  <span className="font-editorial italic font-normal text-[#6e6e73] text-[18px] sm:text-[20px] ml-2">
                    {collections.length} curated
                  </span>
                </h2>
              </div>

              <CollectionList
                collections={collections}
                onDelete={handleDeleteCollection}
                themeColor={store.themeColor}
                isLoading={!collectionsLoaded}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Bundle Bar (Apple Obsidian Dock) */}
      <AnimatePresence>
        {selectionMode && selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[150] md:left-[calc(50%+8rem)] w-[calc(100%-2rem)] max-w-md"
          >
            <div className="bg-[#1d1d1f]/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/15 px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 shrink-0 rounded-xl bg-[#5856d6] flex items-center justify-center">
                  <PackagePlus className="size-5 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-white text-[14px] font-semibold truncate tabular-nums">
                    {selectedIds.length} product{selectedIds.length !== 1 ? "s" : ""} selected
                  </p>
                  <p className="text-white/60 text-[12px]">Ready to bundle as a collection</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateCollection(true)}
                className="shrink-0 h-9 px-4 rounded-full bg-white hover:bg-[#f5f5f7] text-[#1d1d1f] text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Create
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
      <Toaster position="bottom-center" />

      {isEditingStore && (
        <StoreDetailsModal
          store={store}
          onClose={() => setIsEditingStore(false)}
          onSave={handleSaveStore}
        />
      )}

      {(isAddingProduct || editingProduct) && (
        <ProductModal
          product={editingProduct}
          onClose={() => {
            setIsAddingProduct(false);
            setEditingProduct(undefined);
          }}
          onSave={handleSaveProduct}
        />
      )}

      {showCreateCollection && (
        <CreateCollectionModal
          selectedCount={selectedIds.length}
          onClose={() => setShowCreateCollection(false)}
          onSubmit={handleCreateCollection}
        />
      )}

      {/* Apple iOS Alert Confirmation Dialog */}
      <AnimatePresence>
        {confirmAction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
            onClick={() => setConfirmAction(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 6 }}
              transition={{ type: "spring", stiffness: 440, damping: 30 }}
              className="font-apple bg-white rounded-[26px] shadow-[0_24px_64px_-14px_rgba(0,0,0,0.3)] max-w-[330px] w-full text-center border border-[#e5e5ea] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
              role="alertdialog"
              aria-modal="true"
              aria-label={confirmAction.type === "delete" ? "Confirm delete product" : "Confirm edit product"}
            >
              <div className="px-6 pt-6 pb-5 flex flex-col items-center">
                <div
                  className={`size-12 rounded-[14px] flex items-center justify-center mb-3.5 text-white ${
                    confirmAction.type === "delete"
                      ? "bg-[#ff3b30] shadow-[0_8px_18px_-6px_rgba(255,59,48,0.45)]"
                      : "bg-[#1d1d1f]"
                  }`}
                >
                  {confirmAction.type === "delete" ? (
                    <Trash2 className="size-5" />
                  ) : (
                    <PencilLine className="size-5" />
                  )}
                </div>
                <h3 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight">
                  {confirmAction.type === "delete" ? "Remove Product?" : "Edit Product?"}
                </h3>
                <p className="text-[13px] font-medium text-[#1d1d1f] mt-1 truncate max-w-full">
                  {confirmAction.product.name}
                </p>
                <p className="text-[#6e6e73] mt-1.5 text-[12px] leading-relaxed">
                  {confirmAction.type === "delete"
                    ? "This removes it from your storefront permanently."
                    : "You can update images, title, pricing, or links."}
                </p>
              </div>

              <div className="border-t border-[#e5e5ea] grid grid-cols-2 divide-x divide-[#e5e5ea]">
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="h-12 font-medium text-[15px] text-[#1d1d1f] hover:bg-[#f5f5f7] active:bg-[#e5e5ea] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmAction.type === "delete") {
                      executeDeleteProduct(confirmAction.product);
                    } else {
                      setEditingProduct(confirmAction.product);
                    }
                    setConfirmAction(null);
                  }}
                  className={`h-12 font-semibold text-[15px] transition-colors cursor-pointer ${
                    confirmAction.type === "delete"
                      ? "text-[#ff3b30] hover:bg-red-50 active:bg-red-100"
                      : "text-[#1d1d1f] hover:bg-[#f5f5f7] active:bg-[#e5e5ea]"
                  }`}
                >
                  {confirmAction.type === "delete" ? "Remove" : "Edit"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
