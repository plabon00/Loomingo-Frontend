"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { DesktopSidebar, MobileNavbar, BottomDock } from "@/components/layout/AppNavigation";
import Footer from "@/components/layout/dashboard-footer";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  ArrowLeft,
  FileDown,
  Search,
  X,
  Trash2,
  Edit3,
  Calendar,
  Save,
  Plus,
  ArrowUpDown,
  ChevronDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { InvoiceHtmlPreview } from "@/components/invoice/InvoiceHtmlPreview";
import { ScaledA4, buildInvoicePreviewData } from "@/components/invoice/ScaledInvoicePreview";
import { FormSafetyPromise } from "@/components/ui/privacy-promise";
import { downloadInvoicePdfInBrowser } from "@/lib/invoice-pdf";
import {
  compareInvoicesNewestFirst,
  invoiceApiFetch,
  mergeInvoicesLocalAndRemote,
  readCachedCreatorSettings,
  readCachedInvoices,
  writeCachedCreatorSettings,
  writeCachedInvoices,
} from "@/lib/invoice-client";

type Invoice = {
  id: string;
  invoiceNumber: string;
  brandName: string;
  createdAt: string;
  pdfUrl: string;
  [key: string]: any;
};

type SortOption =
  | "date_desc"
  | "date_asc"
  | "amount_desc"
  | "amount_asc"
  | "brand_asc"
  | "brand_desc"
  | "number_desc"
  | "number_asc";

const SORT_LABELS: Record<SortOption, string> = {
  date_desc: "Newest first",
  date_asc: "Oldest first",
  amount_desc: "Amount: High to low",
  amount_asc: "Amount: Low to high",
  brand_asc: "Campaign: A to Z",
  brand_desc: "Campaign: Z to A",
  number_desc: "Invoice #: High to low",
  number_asc: "Invoice #: Low to high",
};

function getCampaignTitle(inv: Invoice): string {
  const raw = inv?.campaignName || inv?.invoiceData?.campaignName || "";
  return String(raw).trim() || "Sponsorship Deal";
}

function getInvoiceAmount(inv: Invoice): number {
  if (typeof inv.totalAmount === "number" && !Number.isNaN(inv.totalAmount)) {
    return inv.totalAmount;
  }
  const items = Array.isArray(inv.lineItems)
    ? inv.lineItems
    : Array.isArray(inv.invoiceData?.lineItems)
      ? inv.invoiceData.lineItems
      : [];
  return items.reduce(
    (sum: number, item: any) => sum + (Number(item?.price) || 0) * (Number(item?.quantity) || 1),
    0
  );
}

function getCurrencySymbol(currency?: string): string {
  if (currency === "USD") return "$";
  if (currency === "EUR") return "€";
  if (currency === "GBP") return "£";
  return "₹";
}

export default function InvoiceHistory() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("date_desc");
  const [creatorSettings, setCreatorSettings] = useState<any>(null);

  // Modal state
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [previewData, setPreviewData] = useState<{ invoiceData: any; lineItems: any[] } | null>(null);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Edit Date state
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [editDate, setEditDate] = useState("");
  const [isSavingDate, setIsSavingDate] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        router.push("/");
        return;
      }

      const cachedInv = readCachedInvoices(currentUser.uid);
      const cachedSettings = readCachedCreatorSettings(currentUser.uid);
      if (cachedInv.length > 0 || cachedSettings) {
        if (cachedInv.length > 0) setInvoices([...cachedInv].sort(compareInvoicesNewestFirst));
        if (cachedSettings) setCreatorSettings(cachedSettings);
        setIsLoading(false);
      }

      try {
        const data = await invoiceApiFetch<{ invoices?: any[]; settings?: any }>(currentUser, "/bootstrap");
        if (data.invoices) {
          const merged = mergeInvoicesLocalAndRemote(readCachedInvoices(currentUser.uid), data.invoices);
          setInvoices(merged);
          writeCachedInvoices(currentUser.uid, merged);
        }
        if (data.settings) {
          setCreatorSettings(data.settings);
          writeCachedCreatorSettings(currentUser.uid, data.settings);
        }
      } catch (err) {
        console.error("Failed to load invoices", err);
      } finally {
        setIsLoading(false);
      }
    });
    return () => unsub();
  }, [router]);

  const filteredAndSortedInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = invoices.filter(
      (inv) =>
        !q ||
        (inv.brandName || "").toLowerCase().includes(q) ||
        (inv.invoiceNumber || "").toLowerCase().includes(q) ||
        (inv.campaignName || inv.invoiceData?.campaignName || "").toLowerCase().includes(q)
    );

    const copy = [...filtered];
    copy.sort((a, b) => {
      switch (sortBy) {
        case "date_asc":
          return compareInvoicesNewestFirst(b, a);
        case "date_desc":
          return compareInvoicesNewestFirst(a, b);
        case "amount_asc": {
          const diff = getInvoiceAmount(a) - getInvoiceAmount(b);
          return diff !== 0 ? diff : compareInvoicesNewestFirst(a, b);
        }
        case "amount_desc": {
          const diff = getInvoiceAmount(b) - getInvoiceAmount(a);
          return diff !== 0 ? diff : compareInvoicesNewestFirst(a, b);
        }
        case "brand_asc": {
          const cmp = getCampaignTitle(a).localeCompare(getCampaignTitle(b), undefined, { sensitivity: "base" });
          return cmp !== 0 ? cmp : (a.brandName || "").localeCompare(b.brandName || "", undefined, { sensitivity: "base" });
        }
        case "brand_desc": {
          const cmp = getCampaignTitle(b).localeCompare(getCampaignTitle(a), undefined, { sensitivity: "base" });
          return cmp !== 0 ? cmp : (b.brandName || "").localeCompare(a.brandName || "", undefined, { sensitivity: "base" });
        }
        case "number_asc":
          return (a.invoiceNumber || "").localeCompare(b.invoiceNumber || "", undefined, { numeric: true, sensitivity: "base" });
        case "number_desc":
          return (b.invoiceNumber || "").localeCompare(a.invoiceNumber || "", undefined, { numeric: true, sensitivity: "base" });
        default:
          return 0;
      }
    });
    return copy;
  }, [invoices, searchQuery, sortBy]);

  const toggleColumnSort = (asc: SortOption, desc: SortOption) => {
    setSortBy((prev) => (prev === desc ? asc : desc));
  };

  const openPreview = async (inv: Invoice) => {
    setSelectedInvoice(inv);
    setPreviewPdfUrl(null);
    setPreviewData(buildInvoicePreviewData(inv));
    setIsPreviewLoading(false);
  };

  const closePreview = () => {
    setSelectedInvoice(null);
    setPreviewData(null);
    if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl);
    setPreviewPdfUrl(null);
  };

  const downloadAnyInvoice = async (inv: Invoice) => {
    const structured = buildInvoicePreviewData(inv);
    if (!structured) return false;
    await downloadInvoicePdfInBrowser({
      invoiceData: structured.invoiceData,
      lineItems: structured.lineItems,
      creatorSettings,
      fileName: inv.invoiceNumber || `Invoice_${Date.now()}`,
    });
    return true;
  };

  const handleDownload = async () => {
    if (!selectedInvoice) return;
    setIsDownloading(true);
    try {
      const ok = await downloadAnyInvoice(selectedInvoice);
      if (!ok) alert("Could not prepare the PDF. Please try again.");
    } catch {
      alert("Error generating PDF in browser.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDirectDownload = async (inv: Invoice) => {
    setDownloadingId(inv.id);
    try {
      const ok = await downloadAnyInvoice(inv);
      if (!ok) alert("Could not prepare the PDF. Please try again.");
    } catch {
      alert("Error generating PDF in browser.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (inv: Invoice) => {
    if (!user || !confirm(`Delete invoice ${inv.invoiceNumber}? This cannot be undone.`)) return;
    try {
      if (!String(inv.id).startsWith("local_")) {
        await invoiceApiFetch(user, `/invoices/${inv.id}`, { method: "DELETE" });
      }
      const next = invoices.filter((i) => i.id !== inv.id);
      setInvoices(next);
      writeCachedInvoices(user.uid, next);
    } catch {
      alert("Failed to delete invoice.");
    }
  };

  const openEditDate = (inv: Invoice) => {
    setEditingInvoice(inv);
    const d = inv.createdAt ? new Date(inv.createdAt) : new Date();
    setEditDate(isNaN(d.getTime()) ? new Date().toISOString().split('T')[0] : d.toISOString().split('T')[0]);
  };

  const handleUpdateInvoiceDate = async () => {
    if (!user || !editingInvoice || !editDate) return;
    setIsSavingDate(true);
    try {
      const newDate = new Date(editDate).toISOString();
      let updatedInv: any = null;
      if (!String(editingInvoice.id).startsWith("local_")) {
        const res = await invoiceApiFetch<{ invoice: any }>(user, `/invoices/${editingInvoice.id}`, {
          method: "PUT",
          body: JSON.stringify({ createdAt: newDate, liveDate: editDate }),
        });
        updatedInv = res?.invoice || null;
      }
      const next = invoices
        .map((i) =>
          i.id === editingInvoice.id
            ? updatedInv || { ...i, createdAt: newDate, invoiceData: i.invoiceData ? { ...i.invoiceData, liveDate: editDate } : i.invoiceData }
            : i
        )
        .sort(compareInvoicesNewestFirst);
      setInvoices(next);
      writeCachedInvoices(user.uid, next);
      if (selectedInvoice?.id === editingInvoice.id) {
        setSelectedInvoice((prev) => (prev ? (updatedInv || { ...prev, createdAt: newDate }) : prev));
      }
      setEditingInvoice(null);
    } catch {
      alert("Failed to update the invoice date.");
    } finally {
      setIsSavingDate(false);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#f5f5f7]">
        <Loader2 className="animate-spin text-[#1d1d1f] size-8" />
      </div>
    );
  }

  return (
    <div className="font-apple min-h-[100dvh] bg-[#f5f5f7] text-[#1d1d1f] pb-24 md:pb-0">
      <DesktopSidebar />
      <MobileNavbar />

      <main className="pt-[calc(4rem+var(--promo-h,0px))] md:pt-[calc(4.5rem+var(--promo-h,0px))] min-h-[100dvh]">
        {/* Full-bleed Pure Canvas Header Band */}
        <section className="bg-white border-b border-[#e5e5ea]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-6 sm:pt-9 pb-7">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-5">
              <div>
                <Link
                  href="/apps/invoice-generator"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] transition-colors mb-3"
                >
                  <ArrowLeft className="size-3.5" />
                  Invoice Studio
                </Link>
                <h1 className="apple-display text-[32px] sm:text-[42px] font-semibold tracking-[-0.03em] text-[#1d1d1f] leading-[1.06]">
                  Invoice{" "}
                  <span className="font-editorial italic font-normal text-[#4b4b50]">
                    ledger.
                  </span>
                </h1>
                <p className="text-[14px] sm:text-[15px] text-[#6e6e73] mt-2 max-w-xl leading-relaxed">
                  View, sort, adjust issue dates, and re-export any saved invoice locally as an A4 PDF.
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap w-full lg:w-auto items-center gap-2.5">
                <div className="relative flex-1 min-w-[180px] lg:w-64">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[#86868b]" />
                  <Input
                    placeholder="Search brand, campaign, or #"
                    className="h-10 pl-9 rounded-full bg-[#f5f5f7] border-[#d2d2d7] text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus-visible:bg-white focus-visible:border-[#1d1d1f] focus-visible:ring-[#1d1d1f]/12 transition-colors"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="relative shrink-0">
                  <ArrowUpDown className="size-3.5 text-[#6e6e73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    aria-label="Sort invoices"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="h-10 pl-9 pr-8 rounded-full border border-[#d2d2d7] bg-white text-[13px] font-medium text-[#1d1d1f] appearance-none outline-none cursor-pointer hover:bg-[#f5f5f7] focus:border-[#1d1d1f] transition-colors"
                  >
                    {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                      <option key={key} value={key}>
                        {SORT_LABELS[key]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="size-3.5 text-[#6e6e73] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <Link href="/apps/invoice-generator" className="shrink-0">
                  <Button className="h-10 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[13px] font-medium px-5 shadow-none transition-colors cursor-pointer">
                    <Plus className="size-4 sm:mr-1.5" />
                    <span className="hidden sm:inline">New Invoice</span>
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Parchment Ledger Body */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 py-7 sm:py-10 space-y-6">
          <div className="bg-white rounded-2xl border border-[#e5e5ea] shadow-[0_10px_30px_-14px_rgba(0,0,0,0.08)] overflow-hidden">
            {filteredAndSortedInvoices.length > 0 ? (
              <>
                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#fafafc] border-b border-[#e5e5ea]">
                        <th className="px-6 py-3.5 text-[11px] font-semibold text-[#6e6e73] uppercase tracking-[0.08em]">
                          <button
                            type="button"
                            onClick={() => toggleColumnSort("number_asc", "number_desc")}
                            className="inline-flex items-center gap-1 hover:text-[#1d1d1f] transition-colors cursor-pointer"
                          >
                            Invoice No.
                            {sortBy === "number_asc" && <ArrowUp className="size-3 text-[#1d1d1f]" />}
                            {sortBy === "number_desc" && <ArrowDown className="size-3 text-[#1d1d1f]" />}
                          </button>
                        </th>
                        <th className="px-6 py-3.5 text-[11px] font-semibold text-[#6e6e73] uppercase tracking-[0.08em]">
                          <button
                            type="button"
                            onClick={() => toggleColumnSort("brand_asc", "brand_desc")}
                            className="inline-flex items-center gap-1 hover:text-[#1d1d1f] transition-colors cursor-pointer"
                          >
                            Campaign
                            {sortBy === "brand_asc" && <ArrowUp className="size-3 text-[#1d1d1f]" />}
                            {sortBy === "brand_desc" && <ArrowDown className="size-3 text-[#1d1d1f]" />}
                          </button>
                        </th>
                        <th className="px-6 py-3.5 text-[11px] font-semibold text-[#6e6e73] uppercase tracking-[0.08em] text-right">
                          <button
                            type="button"
                            onClick={() => toggleColumnSort("amount_asc", "amount_desc")}
                            className="inline-flex items-center gap-1 hover:text-[#1d1d1f] transition-colors cursor-pointer"
                          >
                            Amount
                            {sortBy === "amount_asc" && <ArrowUp className="size-3 text-[#1d1d1f]" />}
                            {sortBy === "amount_desc" && <ArrowDown className="size-3 text-[#1d1d1f]" />}
                          </button>
                        </th>
                        <th className="px-6 py-3.5 text-[11px] font-semibold text-[#6e6e73] uppercase tracking-[0.08em]">
                          <button
                            type="button"
                            onClick={() => toggleColumnSort("date_asc", "date_desc")}
                            className="inline-flex items-center gap-1 hover:text-[#1d1d1f] transition-colors cursor-pointer"
                          >
                            Date Created
                            {sortBy === "date_asc" && <ArrowUp className="size-3 text-[#1d1d1f]" />}
                            {sortBy === "date_desc" && <ArrowDown className="size-3 text-[#1d1d1f]" />}
                          </button>
                        </th>
                        <th className="px-6 py-3.5 text-[11px] font-semibold text-[#6e6e73] uppercase tracking-[0.08em] text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e5ea]">
                      {filteredAndSortedInvoices.map((inv) => {
                        const amount = getInvoiceAmount(inv);
                        const symbol = getCurrencySymbol(inv.currency || inv.invoiceData?.currency);
                        return (
                          <tr
                            key={inv.id}
                            className="hover:bg-[#fafafc] transition-colors duration-200 cursor-pointer"
                            onClick={() => openPreview(inv)}
                          >
                            <td className="px-6 py-4 font-mono font-medium text-[13px] text-[#1d1d1f]">
                              {inv.invoiceNumber}
                            </td>
                            <td className="px-6 py-4">
                              <div className="min-w-0 max-w-[280px]">
                                <p className="text-[14px] font-medium text-[#1d1d1f] truncate">
                                  {getCampaignTitle(inv)}
                                </p>
                                <p className="text-[11px] text-[#6e6e73] truncate mt-0.5 leading-tight">
                                  {inv.brandName}
                                </p>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-[14px] font-semibold text-[#1d1d1f] text-right tabular-nums">
                              {symbol}{amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="px-6 py-4 text-[13px] text-[#6e6e73] tabular-nums">
                              {new Date(inv.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); openEditDate(inv); }}
                                  className="inline-flex items-center justify-center p-2 text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] rounded-full transition-colors cursor-pointer"
                                  title="Edit invoice date"
                                >
                                  <Edit3 className="size-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); handleDirectDownload(inv); }}
                                  disabled={downloadingId === inv.id}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[12px] font-medium text-[#1d1d1f] transition-colors disabled:opacity-50 cursor-pointer"
                                  title="Download PDF"
                                >
                                  {downloadingId === inv.id ? <Loader2 className="size-3.5 animate-spin" /> : <FileDown className="size-3.5" />}
                                  <span>PDF</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); handleDelete(inv); }}
                                  className="inline-flex items-center justify-center p-2 text-[#86868b] hover:text-red-600 hover:bg-red-50 rounded-full transition-colors cursor-pointer"
                                  title="Delete Invoice"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile card list */}
                <div className="md:hidden divide-y divide-[#e5e5ea]">
                  {filteredAndSortedInvoices.map((inv) => {
                    const amount = getInvoiceAmount(inv);
                    const symbol = getCurrencySymbol(inv.currency || inv.invoiceData?.currency);
                    return (
                      <div
                        key={inv.id}
                        onClick={() => openPreview(inv)}
                        className="p-4 flex items-center justify-between gap-3 active:bg-[#f5f5f7] cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[15px] text-[#1d1d1f] truncate">
                            {getCampaignTitle(inv)}
                          </p>
                          <p className="text-[11px] text-[#6e6e73] truncate mt-0.5 leading-tight">
                            {inv.brandName}
                          </p>
                          <p className="text-[12px] text-[#86868b] mt-1 tabular-nums font-mono">
                            {inv.invoiceNumber} · <span className="font-sans font-medium text-[#1d1d1f]">{symbol}{amount.toLocaleString("en-IN")}</span> · {new Date(inv.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); openEditDate(inv); }}
                            className="p-2 text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] rounded-full transition-colors cursor-pointer"
                            title="Edit invoice date"
                          >
                            <Edit3 className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDirectDownload(inv); }}
                            disabled={downloadingId === inv.id}
                            className="p-2 text-[#1d1d1f] hover:bg-[#f5f5f7] rounded-full transition-colors disabled:opacity-50 cursor-pointer"
                            title="Download PDF"
                          >
                            {downloadingId === inv.id ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDelete(inv); }}
                            className="p-2 text-[#86868b] hover:text-red-600 hover:bg-red-50 rounded-full transition-colors cursor-pointer"
                            title="Delete Invoice"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="text-center py-20 px-4">
                <div className="size-12 rounded-2xl bg-[#f5f5f7] text-[#6e6e73] flex items-center justify-center mx-auto mb-4">
                  <FileDown className="size-6" />
                </div>
                <h3 className="text-[17px] font-semibold text-[#1d1d1f] mb-1">No invoices found</h3>
                <p className="text-[14px] text-[#6e6e73]">
                  {searchQuery ? "Try adjusting your search terms." : "You haven't generated any invoices yet."}
                </p>
                {!searchQuery && (
                  <Link href="/apps/invoice-generator">
                    <Button className="mt-6 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white h-10 px-6 text-[13px] font-medium cursor-pointer">
                      Create your first invoice
                    </Button>
                  </Link>
                )}
              </div>
            )}
          </div>

          <FormSafetyPromise message="Your archived invoice records, amounts, and client billing history stay encrypted inside your private workspace." />
        </section>
        <Footer />
      </main>

      {/* Dark Atelier PDF Preview Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col p-3 sm:p-6">
          <div className="flex items-center justify-between mb-3 sm:mb-4 gap-2 max-w-4xl w-full mx-auto">
            <div className="min-w-0">
              <h3 className="text-white font-semibold text-[16px] sm:text-[18px] truncate">
                Invoice Preview{" "}
                <span className="font-mono font-normal text-white/65 text-[13px] sm:text-[15px]">
                  · {selectedInvoice.invoiceNumber}
                </span>
              </h3>
              <p className="text-[12px] text-white/60 truncate">{selectedInvoice.brandName}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => openEditDate(selectedInvoice)}
                className="rounded-full bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white cursor-pointer h-9 px-3.5 text-[13px]"
              >
                <Edit3 className="size-3.5 sm:mr-1.5" />
                <span className="hidden sm:inline">Edit Date</span>
              </Button>
              <Button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading || (isPreviewLoading && !previewData)}
                className="rounded-full bg-white hover:bg-[#f5f5f7] text-[#1d1d1f] cursor-pointer h-9 px-4 text-[13px] font-medium shadow-none"
              >
                {isDownloading ? <Loader2 className="animate-spin size-3.5 sm:mr-1.5" /> : <FileDown className="size-3.5 sm:mr-1.5" />}
                <span className="hidden sm:inline">Download PDF</span>
              </Button>
              <button
                type="button"
                onClick={closePreview}
                aria-label="Close preview"
                className="size-9 rounded-full bg-white/12 text-white hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 rounded-2xl overflow-y-auto shadow-2xl custom-scrollbar max-w-4xl w-full mx-auto bg-[#f5f5f7]">
            {previewData ? (
              <div className="w-full max-w-3xl mx-auto p-2 sm:p-8">
                <ScaledA4 className="shadow-[0_18px_45px_rgba(0,0,0,0.18)] rounded-md">
                  <InvoiceHtmlPreview invoiceData={previewData.invoiceData} lineItems={previewData.lineItems} creatorSettings={creatorSettings} />
                </ScaledA4>
              </div>
            ) : previewPdfUrl ? (
              <iframe src={`${previewPdfUrl}#view=FitH`} className="w-full h-full border-0 bg-white" />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-[#6e6e73]">
                <Loader2 className="size-9 animate-spin mb-3 text-[#1d1d1f]" />
                <p className="text-[14px] font-medium">Rendering A4 preview...</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Apple Settings Sheet: Edit Invoice Date Modal */}
      {editingInvoice && (
        <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#f5f5f7] w-full max-w-sm rounded-3xl shadow-2xl border border-[#e5e5ea] overflow-hidden">
            <div className="bg-white px-5 py-4 border-b border-[#e5e5ea]">
              <h3 className="font-semibold text-[18px] text-[#1d1d1f] tracking-tight">Edit Invoice Date</h3>
              <p className="text-[12px] text-[#6e6e73] font-mono mt-0.5">
                {editingInvoice.invoiceNumber} · {editingInvoice.brandName}
              </p>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 space-y-2">
                <label className="text-[13px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                  <Calendar className="size-3.5 text-[#1d1d1f]" />
                  Invoice Issue Date
                </label>
                <Input
                  type="date"
                  className="h-10 rounded-xl border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] focus-visible:border-[#1d1d1f] focus-visible:ring-[#1d1d1f]/15"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                />
                <p className="text-[12px] text-[#6e6e73] leading-relaxed">
                  Only the issue date can be modified after creation to preserve your invoice record integrity.
                </p>
              </div>
              <FormSafetyPromise />
            </div>

            <div className="bg-white px-5 py-4 border-t border-[#e5e5ea] flex gap-2 justify-end">
              <Button
                type="button"
                variant="ghost"
                className="rounded-full text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] cursor-pointer h-10 px-4"
                onClick={() => setEditingInvoice(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleUpdateInvoiceDate}
                disabled={isSavingDate || !editDate}
                className="rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white cursor-pointer h-10 px-5 font-medium shadow-none"
              >
                {isSavingDate ? <Loader2 className="size-4 animate-spin mr-1.5" /> : <Save className="size-4 mr-1.5" />}
                Save Date
              </Button>
            </div>
          </div>
        </div>
      )}

      <BottomDock />
    </div>
  );
}
