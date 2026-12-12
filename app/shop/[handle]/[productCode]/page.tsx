"use client";

import { use, useState } from "react";
import Link from "next/link";
import ProductGrid from "@/components/features/store/ProductGrid";
import { ProductShowcase } from "@/components/features/store/ProductShowcase";
import { MobileNavbar, BottomDock, DesktopSidebar } from "@/components/layout/AppNavigation";
import { Footer } from "@/components/layout/Footer";
import { useAuthUser } from "@/hooks/use-auth-user";
import { API_URL, storeFetcher, mapStoreFromDB } from "@/lib/store";
import { ChevronLeft, Store as StoreIcon, PackageOpen } from "lucide-react";
import useSWR from "swr";

function ProductDetailSkeleton({ inApp }: { inApp: boolean }) {
  return (
    <div
      className={`font-apple min-h-screen bg-[#f5f5f7] ${
        inApp
          ? "pt-[calc(3.5rem+var(--promo-h,0px))] md:pt-[calc(3rem+var(--promo-h,0px))] pb-20 md:pb-0"
          : ""
      }`}
    >
      <div className="h-14 bg-white border-b border-[#e5e5ea]" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-pulse">
        <div className="bg-white rounded-[28px] border border-[#e5e5ea] overflow-hidden grid grid-cols-1 md:grid-cols-[1.06fr_1fr]">
          <div className="bg-[#f5f5f7] p-6 aspect-square max-h-[420px] flex items-center justify-center">
            <div className="w-full h-full rounded-[22px] bg-[#e5e5ea]/75" />
          </div>
          <div className="p-6 sm:p-7 space-y-5">
            <div className="flex gap-2">
              <div className="h-5 w-20 rounded-full bg-[#f5f5f7]" />
              <div className="h-5 w-16 rounded-full bg-[#f5f5f7]" />
            </div>
            <div className="space-y-2.5">
              <div className="h-7 w-4/5 rounded-lg bg-[#e5e5ea]" />
              <div className="h-6 w-1/3 rounded-lg bg-[#f5f5f7]" />
            </div>
            <div className="h-32 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea]" />
            <div className="pt-2 flex gap-2.5">
              <div className="h-12 flex-1 rounded-full bg-[#e5e5ea]" />
              <div className="h-12 w-24 rounded-full bg-[#f5f5f7]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductDirectLinkPage({
  params,
}: {
  params: Promise<{ handle: string; productCode: string }>;
}) {
  const resolvedParams = use(params);
  const { handle, productCode } = resolvedParams;

  const { user, isLoading: isAuthLoading } = useAuthUser();
  const inApp = !isAuthLoading && !!user;
  const [activeCategory, setActiveCategory] = useState("All");

  const { data: rawData, error, isLoading } = useSWR(
    handle ? `${API_URL}/api/store/${handle}` : null,
    storeFetcher
  );

  const store = rawData?.store ? mapStoreFromDB(rawData.store) : null;

  if (isLoading) {
    return (
      <>
        {inApp && (
          <>
            <MobileNavbar />
            <DesktopSidebar />
            <BottomDock />
          </>
        )}
        <ProductDetailSkeleton inApp={inApp} />
      </>
    );
  }

  if (error || !store) {
    return (
      <div className="font-apple flex min-h-screen flex-col items-center justify-center bg-[#f5f5f7] px-4 text-[#1d1d1f]">
        <div className="max-w-md w-full bg-white rounded-[28px] border border-[#e5e5ea] p-8 text-center space-y-4">
          <div className="size-12 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-center mx-auto">
            <StoreIcon className="size-5 text-[#6e6e73]" />
          </div>
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight text-[#1d1d1f]">
              Store Not Found
            </h1>
            <p className="text-[13px] text-[#6e6e73] mt-1">
              This storefront link is unavailable or has been removed.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex h-10 px-5 items-center justify-center rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[13px] font-medium transition-colors"
          >
            Back to Loomingo
          </Link>
        </div>
      </div>
    );
  }

  const targetProduct = store.products.find(
    (p) => p.code === productCode || p.id === productCode
  );

  const otherProducts = targetProduct
    ? store.products.filter((p) => p.id !== targetProduct.id)
    : store.products;

  const allCategories = otherProducts.flatMap((p) =>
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
      ? otherProducts
      : otherProducts.filter(
          (p) =>
            p.category &&
            p.category
              .split(",")
              .map((s) => s.trim())
              .includes(activeCategory)
        );

  return (
    <div
      className={`font-apple min-h-screen flex flex-col bg-[#f5f5f7] text-[#1d1d1f] ${
        inApp
          ? "pt-[calc(3.5rem+var(--promo-h,0px))] md:pt-[calc(3rem+var(--promo-h,0px))] pb-20 md:pb-0"
          : "pb-0"
      }`}
    >
      {inApp && (
        <>
          <MobileNavbar />
          <DesktopSidebar />
          <BottomDock />
        </>
      )}

      {/* Sticky Apple Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-[#e5e5ea]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href={`/shop/${handle}`}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1d1d1f] hover:text-[#6e6e73] transition-colors min-w-0"
          >
            <ChevronLeft className="size-4 shrink-0" />
            <span className="truncate">{store.name || "Storefront"}</span>
          </Link>

          <Link
            href={`/shop/${handle}`}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] border border-[#e5e5ea] text-[12px] font-medium text-[#1d1d1f] transition-colors shrink-0"
          >
            <StoreIcon className="size-3.5 text-[#6e6e73]" />
            <span>View Full Store</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10">
        {/* Hero Product Showcase */}
        {targetProduct ? (
          <section className="rounded-[28px] border border-[#e5e5ea] bg-white shadow-[0_2px_14px_rgba(0,0,0,0.03)] overflow-hidden">
            <ProductShowcase
              product={targetProduct}
              storeName={store.name}
              creatorName={store.creator}
            />
          </section>
        ) : (
          <section className="rounded-[28px] border border-[#e5e5ea] bg-white p-8 text-center space-y-3">
            <div className="size-12 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-center mx-auto">
              <PackageOpen className="size-5 text-[#6e6e73]" />
            </div>
            <div>
              <h1 className="text-[20px] font-semibold tracking-tight text-[#1d1d1f]">
                Product no longer available
              </h1>
              <p className="text-[13px] text-[#6e6e73] mt-1">
                This item may have been removed, but you can explore other picks from{" "}
                {store.name}.
              </p>
            </div>
          </section>
        )}

        {/* More from this Storefront */}
        {otherProducts.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
              <div>
                <h2 className="text-[20px] sm:text-[24px] font-semibold tracking-tight text-[#1d1d1f]">
                  More from{" "}
                  <span className="font-editorial italic font-normal text-[#4b4b50]">
                    {store.name}
                  </span>
                </h2>
                <p className="text-[12px] text-[#6e6e73] mt-0.5">
                  Tap any item to preview details or open directly
                </p>
              </div>
              <span className="text-[12px] text-[#86868b] font-medium tabular-nums">
                {otherProducts.length}{" "}
                {otherProducts.length === 1 ? "more item" : "more items"}
              </span>
            </div>

            {categories.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      activeCategory === category
                        ? "bg-[#1d1d1f] text-white"
                        : "bg-white border border-[#e5e5ea] text-[#6e6e73] hover:text-[#1d1d1f]"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <div className="text-center py-14 bg-white rounded-3xl border border-[#e5e5ea]">
                <p className="text-[14px] text-[#6e6e73] font-medium">
                  No products in this category.
                </p>
              </div>
            ) : (
              <ProductGrid
                products={filteredProducts}
                themeColor={store.themeColor}
              />
            )}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
