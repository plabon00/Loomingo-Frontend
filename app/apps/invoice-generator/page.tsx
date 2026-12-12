"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { DesktopSidebar, MobileNavbar, BottomDock } from "@/components/layout/AppNavigation";
import Footer from "@/components/layout/dashboard-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toaster } from "@/components/ui/sonner";
import { FormSafetyPromise } from "@/components/ui/privacy-promise";
import { toast } from "sonner";
import { Plus, Trash2, Settings, Loader2, FileDown, Check, X, Building, Megaphone, List, ChevronDown, ChevronRight, Calendar, Edit3, ArrowRight, ArrowLeft, Save, FileText, Search, Receipt, Landmark, AlertCircle, CheckCircle2, QrCode, Table2 } from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { InvoiceHtmlPreview } from "@/components/invoice/InvoiceHtmlPreview";
import { ScaledA4, TemplateThumbnail, buildInvoicePreviewData } from "@/components/invoice/ScaledInvoicePreview";
import { UpiQrCodeBlock } from "@/components/invoice/UpiQrCodeBlock";
import { downloadInvoicePdfInBrowser } from "@/lib/invoice-pdf";
import {
  buildDefaultInvoiceUpiNote,
  buildUpiPaymentUri,
} from "@/lib/upi-qr";
import {
  PaymentMethod,
  UpiPaymentAccount,
  buildNextInvoiceNumber,
  compareInvoicesNewestFirst,
  createLocalInvoiceRecord,
  extractPaymentMethods,
  extractUpiAccounts,
  getDefaultPaymentMethod,
  getDefaultUpiAccount,
  invoiceApiFetch,
  maskAccountNumber,
  mergeInvoicesLocalAndRemote,
  readCachedBrands,
  readCachedCreatorSettings,
  readCachedInvoices,
  writeCachedBrands,
  writeCachedCreatorSettings,
  writeCachedInvoices,
} from "@/lib/invoice-client";

const TEMPLATES = [
  { id: 1, name: "Modern Teal" },
  { id: 2, name: "Retro Beige" },
  { id: 3, name: "Teal Ribbon" },
  { id: 4, name: "Blue Wave" },
  { id: 5, name: "Minimal Gold" },
  { id: 6, name: "Dark Pro" },
];

function TemplateMiniWireframe({ templateId }: { templateId: number }) {
  const isBeige = templateId === 2;
  const headerColor =
    templateId === 1
      ? "#129b9e"
      : templateId === 2
        ? "#1f2937"
        : templateId === 3
          ? "#329c9e"
          : templateId === 4
            ? "#0f4c81"
            : templateId === 5
              ? "#cca63f"
              : "#18181b";

  return (
    <div
      className={`w-full aspect-[3/4] rounded-md border overflow-hidden relative flex flex-col justify-between p-1.5 ${
        isBeige ? "bg-[#f7f4ec] border-[#e6decb]" : "bg-white border-[#e5e5ea]"
      }`}
    >
      {/* Rough top banner / header geometry */}
      <div>
        {templateId === 6 ? (
          <div className="-mx-1.5 -mt-1.5 mb-1.5 h-3.5 bg-[#18181b] px-1.5 flex items-center justify-between">
            <span className="h-1 w-5 rounded-full bg-white/80" />
            <span className="h-1 w-2.5 rounded-full bg-white/50" />
          </div>
        ) : templateId === 3 || templateId === 4 ? (
          <div
            className="-mx-1.5 -mt-1.5 mb-1.5 h-2.5 px-1.5 flex items-center justify-between"
            style={{
              backgroundColor: headerColor,
              borderBottomRightRadius: templateId === 4 ? "8px" : "0px",
            }}
          >
            <span className="h-1 w-4 rounded-full bg-white/80" />
          </div>
        ) : (
          <div className="flex items-center justify-between mb-1.5">
            <span className="h-1.5 w-6 rounded-sm" style={{ backgroundColor: headerColor }} />
            <span className="h-1 w-3 rounded-full bg-[#d4d4d8]" />
          </div>
        )}

        {/* Rough invoice line skeleton */}
        <div className="space-y-1">
          <div className="h-1 w-3/4 rounded-full bg-[#e4e4e7]" />
          <div className="h-1 w-1/2 rounded-full bg-[#e4e4e7]" />
          <div
            className="mt-1.5 h-2 rounded-[2px] w-full"
            style={{
              backgroundColor: isBeige ? "#ebe4d2" : "#f4f4f5",
              borderTop: `1px solid ${headerColor}`,
            }}
          />
          <div className="h-1 w-full rounded-full bg-[#f4f4f5]" />
          <div className="h-1 w-5/6 rounded-full bg-[#f4f4f5]" />
        </div>
      </div>

      {/* Rough bottom QR + signature / ribbon footer */}
      <div>
        <div className="flex items-end justify-between gap-1 mb-0.5">
          <div className="size-2.5 border border-[#18181b]/70 bg-white grid grid-cols-2 gap-[1px] p-[1px]">
            <span className="bg-[#18181b]" />
            <span className="bg-transparent" />
            <span className="bg-transparent" />
            <span className="bg-[#18181b]" />
          </div>
          <div className="w-4 h-[2px] rounded-full" style={{ backgroundColor: headerColor }} />
        </div>
        {(templateId === 3 || templateId === 4 || templateId === 5) && (
          <div
            className="-mx-1.5 -mb-1.5 mt-1 h-1.5"
            style={{ backgroundColor: templateId === 5 ? "#e3c565" : headerColor }}
          />
        )}
      </div>
    </div>
  );
}

const DELIVERABLE_OPTIONS = ["Instagram Reel", "Instagram Story", "YouTube Video", "YouTube Short", "Static Post", "Carousel Post", "Other"];
const ITEM_TYPES = ["Reels + Story", "Reels", "Story", "Ad Rights", "Others"];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const YEARS = ["2024", "2025", "2026", "2027", "2028"];

const getCurrencySymbol = (c: string) => (c === "USD" ? "$" : c === "EUR" ? "€" : c === "GBP" ? "£" : "₹");

function computeInvoiceTotal(inv: any): { amount: number; currency: string } {
  const structured = buildInvoicePreviewData(inv);
  const currency =
    structured?.invoiceData?.currency ||
    inv?.currency ||
    inv?.invoiceData?.currency ||
    "INR";
  if (typeof inv?.totalAmount === "number" && !Number.isNaN(inv.totalAmount)) {
    return { amount: inv.totalAmount, currency };
  }
  const items = structured?.lineItems || inv?.lineItems || [];
  const amount = Array.isArray(items)
    ? items.reduce(
        (sum: number, item: any) => sum + (Number(item?.price) || 0) * (Number(item?.quantity) || 1),
        0
      )
    : 0;
  return { amount, currency };
}

// ————— Ledger design tokens —————
// Obsidian ink for primary actions, subtle emerald for verified/monetary cues, Apple paper surfaces.
const INK = "#1d1d1f";
const INK_HOVER = "#333336";
const MONEY = "#047857";      // Restrained financial emerald accent
const PAPER = "#ffffff";      // Apple white page

// Shared control styles: explicit colors so inputs stay readable
// regardless of the system dark-mode preference (page is light-locked).
const inputCls = "h-10 sm:h-11 rounded-xl border-[var(--apple-hairline)] bg-white text-zinc-900 text-base sm:text-sm placeholder:text-zinc-400 shadow-sm focus-visible:ring-2 focus-visible:ring-[#1d1d1f]/15 focus-visible:border-[#1d1d1f] transition-all duration-200";
const selectCls = "w-full rounded-xl border border-[var(--apple-hairline)] bg-white text-zinc-900 text-base sm:text-sm outline-none focus:border-[#1d1d1f] appearance-none shadow-sm h-10 sm:h-11 transition-colors";
const cardCls = "border-t border-[var(--apple-hairline)]"; // flat section divider, no card
const kickerCls = "text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--apple-gray-2)]";

const sectionReveal = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
};

export default function InvoiceGeneratorDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Dashboard Data
  const [invoices, setInvoices] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [creatorSettings, setCreatorSettings] = useState<any>(null);

  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<"history" | "brands" | "templates">("history");
  const [wizardStep, setWizardStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [isBrandSearchOpen, setIsBrandSearchOpen] = useState(false);
  const [brandSearchQuery, setBrandSearchQuery] = useState("");
  const [formErrors, setFormErrors] = useState<string[]>([]);

  // Preview State
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewData, setPreviewData] = useState<{ invoiceData: any; lineItems: any[] } | null>(null);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<any>(null); // saved invoice record (null = wizard preview)
  const [selectedInvoiceNumber, setSelectedInvoiceNumber] = useState("");
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);

  // Edit Date Modal
  const [editingInvoice, setEditingInvoice] = useState<any>(null);
  const [editDate, setEditDate] = useState("");
  const [isSavingDate, setIsSavingDate] = useState(false);

  // Brand Edit Modal
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<any>(null);
  const [isSavingBrand, setIsSavingBrand] = useState(false);
  const [isDeletingBrand, setIsDeletingBrand] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [formData, setFormData] = useState({
    templateId: 1,
    brandName: "",
    billingAddress: "",
    gstin: "",
    pan: "",
    contact: "",
    brandEmail: "",
    contactNumber: "",
    bankHolderName: "",
    igUserName: "",
    liveDate: new Date().toISOString().split('T')[0],
    currency: "INR",
    campaignName: "",
  });

  const [selectedDeliverables, setSelectedDeliverables] = useState<string[]>([]);
  const [otherDeliverable, setOtherDeliverable] = useState("");
  const [showOtherDeliverableInput, setShowOtherDeliverableInput] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string>("");

  // UPI QR Payment state (per invoice)
  const [includeUpiQr, setIncludeUpiQr] = useState<boolean>(true);
  const [selectedUpiId, setSelectedUpiId] = useState<string>("");
  const [upiAddress, setUpiAddress] = useState<string>("");
  const [upiPayeeName, setUpiPayeeName] = useState<string>("");
  const [upiNote, setUpiNote] = useState<string>("");
  const [upiNoteEditedManually, setUpiNoteEditedManually] = useState<boolean>(false);

  const [lineItems, setLineItems] = useState([
    { no: 1, type: "Reels", name: "Instagram Reel", quantity: 1, price: 0, adRightsFrom: "", adRightsTo: "", adRightsYear: new Date().getFullYear().toString() }
  ]);

  useEffect(() => {
    if (!isWizardOpen) return;
    const savedUpis = extractUpiAccounts(creatorSettings);
    const matchedUpi = savedUpis.find((u) => u.id === selectedUpiId) || getDefaultUpiAccount(creatorSettings);
    if (matchedUpi && !upiAddress) {
      setSelectedUpiId(matchedUpi.id);
      setUpiAddress(matchedUpi.upiId);
      setUpiPayeeName(matchedUpi.payeeName || creatorSettings?.creatorName || "");
    }
    if (upiNoteEditedManually) return;
    const draftInvNumber = buildNextInvoiceNumber(
      invoices,
      formData.igUserName || creatorSettings?.igUserName
    );
    setUpiNote(
      buildDefaultInvoiceUpiNote({
        campaignName: formData.campaignName,
        invoiceNumber: draftInvNumber,
      })
    );
  }, [
    isWizardOpen,
    upiNoteEditedManually,
    formData.campaignName,
    formData.igUserName,
    selectedUpiId,
    upiAddress,
    creatorSettings,
    invoices,
  ]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchDashboardData(currentUser);
      } else {
        router.push("/");
      }
    });
    return () => unsub();
  }, [router]);

  const fetchDashboardData = async (currentUser: User) => {
    const userId = currentUser.uid;
    const cachedInv = readCachedInvoices(userId);
    const cachedBrands = readCachedBrands(userId);
    const cachedSettings = readCachedCreatorSettings(userId);

    if (cachedInv.length > 0 || cachedBrands.length > 0 || cachedSettings) {
      if (cachedInv.length > 0) setInvoices([...cachedInv].sort(compareInvoicesNewestFirst));
      if (cachedBrands.length > 0) setBrands(cachedBrands);
      if (cachedSettings) setCreatorSettings(cachedSettings);
      setIsLoading(false);
    }

    try {
      const data = await invoiceApiFetch<{
        invoices?: any[];
        brands?: any[];
        settings?: any;
      }>(currentUser, "/bootstrap");

      const merged = mergeInvoicesLocalAndRemote(readCachedInvoices(userId), data.invoices || []);
      setInvoices(merged);
      writeCachedInvoices(userId, merged);

      const brandList = data.brands || [];
      setBrands(brandList);
      writeCachedBrands(userId, brandList);

      if (data.settings) {
        setCreatorSettings(data.settings);
        writeCachedCreatorSettings(userId, data.settings);
      }
    } catch (err) {
      console.error("Error fetching dashboard data", err);
    } finally {
      setIsLoading(false);
    }
  };

  const openPreviewFromHistory = async (inv: any) => {
    setSelectedInvoiceNumber(inv.invoiceNumber);
    setPreviewInvoice(inv);
    setPreviewPdfUrl(null);
    setIsPreviewModalOpen(true);

    const data = buildInvoicePreviewData(inv);
    setPreviewData(data);
    setIsPreviewLoading(false);
  };

  const handleBrandDelete = async () => {
    if (!editingBrand?.id || !user) return;
    setIsDeletingBrand(true);
    try {
      if (!String(editingBrand.id).startsWith("local_")) {
        await invoiceApiFetch(user, `/brands/${editingBrand.id}`, { method: "DELETE" });
      }
      const updatedBrands = brands.filter((b) => b.id !== editingBrand.id);
      setBrands(updatedBrands);
      writeCachedBrands(user.uid, updatedBrands);
      setShowDeleteConfirm(false);
      setIsBrandModalOpen(false);
      toast.success("Brand deleted successfully!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to delete brand. Please try again.");
    } finally {
      setIsDeletingBrand(false);
    }
  };

  const buildWizardPayload = () => {
    let finalDeliverables = selectedDeliverables.filter(d => d !== "Other").join(", ");
    if (selectedDeliverables.includes("Other") && otherDeliverable) {
      finalDeliverables += finalDeliverables ? `, ${otherDeliverable}` : otherDeliverable;
    }

    const formattedLineItems = lineItems.map(item => {
      if (item.type === "Ad Rights" && item.adRightsFrom && item.adRightsTo) {
        const yearStr = item.adRightsYear ? ` ${item.adRightsYear}` : ` ${new Date().getFullYear()}`;
        return { ...item, name: `Advertisement Rights from ${item.adRightsFrom} - ${item.adRightsTo}${yearStr}` };
      }
      return item;
    });

    const paymentMethods = extractPaymentMethods(creatorSettings);
    const chosenBank =
      paymentMethods.find((m) => m.id === selectedPaymentId) ||
      getDefaultPaymentMethod(creatorSettings) ||
      null;

    const draftInvNumber = buildNextInvoiceNumber(
      invoices,
      formData.igUserName || creatorSettings?.igUserName
    );
    const totalAmount = formattedLineItems.reduce(
      (sum, item) => sum + Number(item?.price || 0) * Number(item?.quantity || 1),
      0
    );
    const cleanUpi = upiAddress.trim();
    const cleanPayee =
      upiPayeeName.trim() ||
      chosenBank?.holderName ||
      creatorSettings?.creatorName ||
      "Creator";
    const cleanNote =
      upiNote.trim() ||
      buildDefaultInvoiceUpiNote({
        campaignName: formData.campaignName,
        invoiceNumber: draftInvNumber,
      });

    const isInr = String(formData.currency || "INR").toUpperCase() === "INR";
    const upiPaymentUrl =
      includeUpiQr && isInr && cleanUpi.includes("@")
        ? buildUpiPaymentUri({
            upiId: cleanUpi,
            payeeName: cleanPayee,
            amount: totalAmount,
            currency: formData.currency,
            note: cleanNote,
            invoiceNumber: draftInvNumber,
          })
        : null;

    const paymentDetailsPayload =
      chosenBank || upiPaymentUrl || !includeUpiQr
        ? {
            ...(chosenBank || {}),
            includeUpiQr: Boolean(includeUpiQr && upiPaymentUrl),
            upiId: cleanUpi || chosenBank?.upiId || "",
            upiPayeeName: cleanPayee,
            upiNote: cleanNote,
            ...(upiPaymentUrl ? { upiPaymentUrl } : {}),
          }
        : null;

    return {
      ...formData,
      deliverables: finalDeliverables,
      lineItems: formattedLineItems,
      paymentDetails: paymentDetailsPayload,
      ...(upiPaymentUrl ? { upiPaymentUrl } : {}),
    };
  };

  const handleDownloadPreview = async () => {
    setIsDownloading(true);
    try {
      if (previewData) {
        await downloadInvoicePdfInBrowser({
          invoiceData: previewData.invoiceData,
          lineItems: previewData.lineItems,
          creatorSettings,
          fileName: selectedInvoiceNumber || previewData.invoiceData?.invoiceNumber || `Invoice_${Date.now()}`,
        });
        return;
      }
      toast.error("Invoice line items unavailable for PDF rendering.");
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate PDF in browser.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDirectDownload = async (inv: any) => {
    const id = inv?.id || inv?.invoiceNumber;
    setDownloadingInvoiceId(id);
    try {
      const data = buildInvoicePreviewData(inv);
      if (data) {
        await downloadInvoicePdfInBrowser({
          invoiceData: data.invoiceData,
          lineItems: data.lineItems,
          creatorSettings,
          fileName: inv.invoiceNumber || `Invoice_${Date.now()}`,
        });
        return;
      }
      toast.error("Could not prepare this invoice PDF.");
    } catch (e) {
      console.error(e);
      toast.error("Failed to download PDF.");
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  // Line Item Handlers
  const addLineItem = () => {
    setLineItems([...lineItems, { no: lineItems.length + 1, type: "Others", name: "", quantity: 1, price: 0, adRightsFrom: "", adRightsTo: "", adRightsYear: new Date().getFullYear().toString() }]);
  };

  const updateLineItem = (index: number, field: string, value: any) => {
    const newItems = [...lineItems];
    newItems[index] = { ...newItems[index], [field]: value };

    if (field === "type") {
      if (value === "Reels") newItems[index].name = "Instagram Reel Content & Promotion";
      else if (value === "Story") newItems[index].name = "Instagram Story Content & Promotion";
      else if (value === "Reels + Story") newItems[index].name = "Instagram Reel + Story Campaign Package";
      else if (value === "Ad Rights") newItems[index].name = "Advertisement Rights";
      else if (value === "Others") newItems[index].name = "";
    }
    setLineItems(newItems);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index).map((item, i) => ({ ...item, no: i + 1 })));
  };

  const toggleDeliverable = (deliv: string) => {
    setSelectedDeliverables(prev => {
      if (prev.includes(deliv)) return prev.filter(d => d !== deliv);
      if (prev.length >= 5) {
        toast.error("You can select a maximum of 5 deliverables.");
        return prev;
      }
      return [...prev, deliv];
    });
  };

  const handleAddCustomDeliverable = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = otherDeliverable.trim();
      if (val !== '') {
        if (!selectedDeliverables.includes(val)) {
          if (selectedDeliverables.length >= 5) {
            toast.error("You can select a maximum of 5 deliverables.");
            return;
          }
          setSelectedDeliverables([...selectedDeliverables, val]);
        }
        setOtherDeliverable("");
        setShowOtherDeliverableInput(false);
      }
    }
  };

  // Instant client-side preview: scales to fit every screen (no PDF zoom issues).
  const handleGenerate = () => {
    const errors: string[] = [];
    if (!formData.brandName) errors.push("brandName");
    if (!formData.campaignName?.trim()) errors.push("campaignName");
    if (!formData.billingAddress) errors.push("billingAddress");
    if (lineItems.length === 0) {
      toast.error("You must add at least one line item.");
      return;
    }
    if (errors.length > 0) {
      setFormErrors(errors);
      toast.error("Please fill all mandatory fields marked in red.");
      return;
    }
    setFormErrors([]);

    const payload = buildWizardPayload();
    const previewNumber = buildNextInvoiceNumber(invoices, payload.igUserName);
    setPreviewInvoice(null);
    setPreviewPdfUrl(null);
    setSelectedInvoiceNumber(previewNumber);
    setPreviewData({ invoiceData: { ...payload, invoiceNumber: previewNumber }, lineItems: payload.lineItems });
    setIsPreviewLoading(false);
    setIsPreviewModalOpen(true);
  };

  const handleSaveInvoice = async () => {
    if (!user) return;
    if (!formData.brandName?.trim() || !formData.campaignName?.trim()) {
      setFormErrors((prev) =>
        Array.from(
          new Set([
            ...prev,
            ...(!formData.brandName?.trim() ? ["brandName"] : []),
            ...(!formData.campaignName?.trim() ? ["campaignName"] : []),
          ])
        )
      );
      toast.error("Brand Name and Campaign Name are required.");
      setWizardStep(1);
      return;
    }
    setIsSaving(true);
    try {
      const invoiceData = buildWizardPayload();
      const localRecord = createLocalInvoiceRecord(user.uid, invoiceData, invoices);

      const optimisticList = [localRecord, ...invoices].sort(compareInvoicesNewestFirst);
      setInvoices(optimisticList);
      writeCachedInvoices(user.uid, optimisticList);
      setIsWizardOpen(false);
      toast.success(`Invoice Generated: ${localRecord.invoiceNumber}`);

      // Persist structured invoice metadata directly to Loomingo's Spring Boot PostgreSQL backend
      try {
        const res = await invoiceApiFetch<{ success: boolean; invoice: any }>(user, "/invoices", {
          method: "POST",
          body: JSON.stringify({
            invoiceData: localRecord.invoiceData,
            createdAt: localRecord.createdAt,
          }),
        });
        if (res?.invoice) {
          const reconciled = readCachedInvoices(user.uid)
            .map((item) => (item.id === localRecord.id ? res.invoice : item))
            .sort(compareInvoicesNewestFirst);
          setInvoices(reconciled);
          writeCachedInvoices(user.uid, reconciled);
        }
      } catch {
        toast.error("Saved locally on this device; database sync failed.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const openEditDate = (inv: any) => {
    setEditingInvoice(inv);
    const d = inv.createdAt ? new Date(inv.createdAt) : new Date();
    setEditDate(isNaN(d.getTime()) ? new Date().toISOString().split('T')[0] : d.toISOString().split('T')[0]);
  };

  const handleUpdateInvoiceDate = async () => {
    if (!user || !editingInvoice || !editDate) return;
    setIsSavingDate(true);
    try {
      const nextIso = new Date(editDate).toISOString();
      let updatedFromServer: any = null;
      if (!String(editingInvoice.id).startsWith("local_")) {
        const res = await invoiceApiFetch<{ invoice: any }>(user, `/invoices/${editingInvoice.id}`, {
          method: "PUT",
          body: JSON.stringify({ createdAt: nextIso, liveDate: editDate }),
        });
        updatedFromServer = res?.invoice || null;
      }
      const nextInvoices = invoices
        .map((i) =>
          i.id === editingInvoice.id
            ? updatedFromServer || {
                ...i,
                createdAt: nextIso,
                invoiceData: i.invoiceData ? { ...i.invoiceData, liveDate: editDate } : i.invoiceData,
              }
            : i
        )
        .sort(compareInvoicesNewestFirst);
      setInvoices(nextInvoices);
      writeCachedInvoices(user.uid, nextInvoices);
      setEditingInvoice(null);
      toast.success("Invoice date updated successfully.");
    } catch {
      toast.error("Failed to update invoice date.");
    } finally {
      setIsSavingDate(false);
    }
  };

  const handleBrandSave = async () => {
    if (!user || !editingBrand?.name) return;
    setIsSavingBrand(true);
    try {
      const isNew = !editingBrand.id;
      const body = {
        name: editingBrand.name,
        address: editingBrand.address,
        gstin: editingBrand.gstin,
        pan: editingBrand.pan,
        contact: editingBrand.contact,
        email: editingBrand.email,
      };
      const res = await invoiceApiFetch<{ brand: any }>(
        user,
        isNew ? "/brands" : `/brands/${editingBrand.id}`,
        { method: isNew ? "POST" : "PUT", body: JSON.stringify(body) }
      );
      const savedBrand = res?.brand || { ...editingBrand, id: editingBrand.id || `local_brand_${Date.now()}` };
      const nextBrands = isNew
        ? [savedBrand, ...brands]
        : brands.map((b) => (b.id === editingBrand.id ? savedBrand : b));
      setBrands(nextBrands);
      writeCachedBrands(user.uid, nextBrands);
      if (isWizardOpen && isNew) {
        setFormData((prev) => ({
          ...prev,
          brandName: savedBrand.name || "",
          billingAddress: savedBrand.address || "",
          gstin: savedBrand.gstin || "",
          pan: savedBrand.pan || "",
          contact: savedBrand.contact || "",
          brandEmail: savedBrand.email || "",
        }));
      }
      setIsBrandModalOpen(false);
      toast.success(isNew ? "Brand created successfully!" : "Brand updated successfully!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to save brand. Please try again.");
    } finally {
      setIsSavingBrand(false);
    }
  };

  const openNewInvoiceWizard = (templateId: number = 1) => {
    setFormData({ templateId, brandName: "", billingAddress: "", gstin: "", pan: "", contact: "", brandEmail: "", contactNumber: "", bankHolderName: "", igUserName: creatorSettings?.igUserName || "", liveDate: new Date().toISOString().split('T')[0], currency: "INR", campaignName: "" });
    setSelectedDeliverables([]);
    setOtherDeliverable("");
    setShowOtherDeliverableInput(false);
    const defaultBank = getDefaultPaymentMethod(creatorSettings);
    setSelectedPaymentId(defaultBank?.id || "");
    const defaultUpi = getDefaultUpiAccount(creatorSettings);
    const nextInvNum = buildNextInvoiceNumber(invoices, creatorSettings?.igUserName || "");
    setSelectedUpiId(defaultUpi?.id || "");
    setUpiAddress(defaultUpi?.upiId || defaultBank?.upiId || "");
    setUpiPayeeName(defaultUpi?.payeeName || defaultBank?.holderName || creatorSettings?.creatorName || "");
    setUpiNoteEditedManually(false);
    setUpiNote(
      buildDefaultInvoiceUpiNote({
        campaignName: "",
        invoiceNumber: nextInvNum,
      })
    );
    setIncludeUpiQr(true);
    setLineItems([{ no: 1, type: "Reels", name: "Instagram Reel Content & Promotion", quantity: 1, price: 0, adRightsFrom: "", adRightsTo: "", adRightsYear: new Date().getFullYear().toString() }]);
    setWizardStep(1);
    setFormErrors([]);
    setIsWizardOpen(true);
  };

  const closePreviewModal = () => {
    setIsPreviewModalOpen(false);
    setPreviewData(null);
    setPreviewInvoice(null);
    if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl);
    setPreviewPdfUrl(null);
  };

  const savedBanks = extractPaymentMethods(creatorSettings);
  const defaultBank = getDefaultPaymentMethod(creatorSettings);
  const isProfileReady = Boolean(creatorSettings?.creatorName?.trim()) && savedBanks.length > 0;

  return (
    <div className="font-apple min-h-[100dvh] bg-white text-[#1d1d1f] pb-24 md:pb-0">
      <Toaster position="top-center" richColors />
      <DesktopSidebar />
      <MobileNavbar />

      <main className="pt-[calc(4rem+var(--promo-h,0px))] md:pt-[calc(3rem+var(--promo-h,0px))] w-full overflow-x-hidden">
        {/* ━━━━ BAND 1 · HERO & ARCHITECTURAL SPEC BAR (Pure White) ━━━━ */}
        <section className="w-full bg-white border-b border-[#e5e5ea]">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-10 sm:pb-12 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                  Creator Billing Studio
                </p>
                <h1 className="apple-display text-[34px] sm:text-[48px] tracking-[-0.028em] text-[#1d1d1f]">
                  Get paid <span className="font-editorial font-normal italic">properly.</span>
                </h1>
                <p className="text-[16px] sm:text-[18px] text-[#4b4b50] max-w-xl leading-relaxed">
                  Tax-compliant sponsorship invoices, brand profiles, and local A4 PDF exports — styled like fine stationery.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-3 shrink-0 w-full md:w-auto">
                <Link
                  href="/apps/invoice-generator/creator-details"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#d2d2d7] bg-[#fafafc] hover:bg-[#f0f0f3] text-[#1d1d1f] h-11 px-5 text-[14px] font-medium transition-colors whitespace-nowrap"
                >
                  <Settings className="size-4 text-[#4b4b50]" />
                  <span>Creator Settings</span>
                </Link>
                <Button
                  type="button"
                  onClick={() => openNewInvoiceWizard()}
                  disabled={isLoading}
                  className="rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white h-11 px-6 text-[14px] font-medium shadow-none transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="size-4 mr-1.5" />
                  Create Invoice
                </Button>
              </div>
            </div>

            {/* Quiet Setup Status Row */}
            {!isLoading && user && (
              <Link
                href="/apps/invoice-generator/creator-details"
                className="block rounded-2xl border border-[#e5e5ea] bg-[#fafafc] hover:bg-[#f5f5f7] px-4 sm:px-5 py-3.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`size-8 rounded-full flex items-center justify-center shrink-0 ${
                        isProfileReady
                          ? "bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0]"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {isProfileReady ? (
                        <CheckCircle2 className="size-4" />
                      ) : (
                        <AlertCircle className="size-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#1d1d1f] truncate">
                        {isProfileReady
                          ? `Billing as ${creatorSettings.creatorName}`
                          : "Complete Creator Settings before billing"}
                      </p>
                      <p className="text-[12px] text-[#6e6e73] truncate mt-0.5">
                        {isProfileReady && defaultBank
                          ? `Default payout: ${defaultBank.bankName} (${maskAccountNumber(defaultBank.accountNumber)}) · ${savedBanks.length} ${savedBanks.length === 1 ? "bank" : "banks"} saved`
                          : "Add your business profile, PAN/GSTIN, signature, and payout bank details."}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1d1d1f] shrink-0">
                    <span className="hidden sm:inline">{isProfileReady ? "Manage" : "Set Up"}</span>
                    <ChevronRight className="size-4 text-[#6e6e73]" />
                  </span>
                </div>
              </Link>
            )}

            {/* Architectural Ledger Bar */}
            <div className="border-t border-[#e5e5ea] pt-5 grid grid-cols-3 divide-x divide-[#e5e5ea]">
              {[
                {
                  value: isLoading ? "—" : invoices.length,
                  label: "Invoices raised",
                  hint: "Saved on ledger",
                },
                {
                  value: isLoading ? "—" : brands.length,
                  label: "Brands on file",
                  hint: "Client rolodex",
                },
                {
                  value: TEMPLATES.length,
                  label: "Templates",
                  hint: "A4 stationery",
                },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className={idx === 0 ? "pr-4 sm:pr-6" : "px-4 sm:px-6"}
                >
                  <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73] truncate">
                    {stat.label}
                  </p>
                  <p className="apple-display text-[26px] sm:text-[38px] tabular-nums mt-1">
                    {stat.value}
                  </p>
                  <p className="text-[12px] text-[#86868b] mt-0.5 hidden sm:block">
                    {stat.hint}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Mobile Segmented Control Dock (Parchment strip) */}
        {!isLoading && user && (
          <div className="sm:hidden bg-[#f5f5f7] px-5 pt-5">
            <div
              role="tablist"
              aria-label="Invoice workspace sections"
              className="grid grid-cols-3 p-1 rounded-xl bg-[#e5e5ea]"
            >
              {(
                [
                  { key: "history", label: `Invoices (${invoices.length})` },
                  { key: "brands", label: `Brands (${brands.length})` },
                  { key: "templates", label: "Templates" },
                ] as const
              ).map(({ key, label }) => {
                const active = activeMobileTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveMobileTab(key)}
                    className={`py-2 px-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer truncate ${
                      active
                        ? "bg-white text-[#1d1d1f] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                        : "text-[#6e6e73]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isLoading || !user ? (
          <div className="w-full bg-[#f5f5f7] py-12">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-6 animate-pulse">
              <div className="h-6 w-40 bg-[#e5e5ea] rounded-full" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="h-64 bg-white rounded-2xl border border-[#e5e5ea]" />
                <div className="h-64 bg-white rounded-2xl border border-[#e5e5ea] hidden sm:block" />
                <div className="h-64 bg-white rounded-2xl border border-[#e5e5ea] hidden lg:block" />
                <div className="h-64 bg-white rounded-2xl border border-[#e5e5ea] hidden lg:block" />
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* ━━━━ BAND 2 · RECENT INVOICES GALLERY (Apple Parchment #f5f5f7) ━━━━ */}
            <motion.section
              {...sectionReveal}
              className={`w-full bg-[#f5f5f7] py-8 sm:py-14 ${
                activeMobileTab === "history" ? "block" : "hidden sm:block"
              }`}
            >
              <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-6">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                      Paper Trail
                    </p>
                    <h2 className="apple-display text-[24px] sm:text-[32px] mt-1">
                      Recent invoices
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <Link
                      href="/apps/invoice-generator/history?view=sheet"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#d2d2d7] bg-white text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors whitespace-nowrap"
                    >
                      <Table2 className="size-3.5 text-[#6e6e73]" />
                      <span>Sheet View</span>
                    </Link>
                    <Link
                      href="/apps/invoice-generator/history"
                      className="inline-flex items-center gap-1 text-[14px] font-medium text-[#1d1d1f] hover:underline whitespace-nowrap"
                    >
                      <span>View all ({invoices.length})</span>
                      <ChevronRight className="size-4 text-[#6e6e73]" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openNewInvoiceWizard()}
                      className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white h-9 px-4 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="size-3.5" /> New Invoice
                    </button>
                  </div>
                </div>

                {invoices.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#e5e5ea] p-10 text-center space-y-3 shadow-[0_10px_30px_-14px_rgba(0,0,0,0.08)]">
                    <div className="size-12 rounded-2xl bg-[#f5f5f7] border border-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center mx-auto">
                      <Receipt className="size-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-[18px] font-semibold text-[#1d1d1f]">
                        No invoices raised yet
                      </h3>
                      <p className="text-[14px] text-[#6e6e73] max-w-md mx-auto">
                        Create your first sponsorship invoice in two guided steps and export a print-ready A4 PDF directly in your browser.
                      </p>
                    </div>
                    <Button
                      type="button"
                      onClick={() => openNewInvoiceWizard()}
                      className="rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white h-10 px-6 text-[14px] font-medium shadow-none cursor-pointer"
                    >
                      <Plus className="size-4 mr-1.5" /> Create First Invoice
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Mobile Grouped Inset List */}
                    <div className="sm:hidden bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden shadow-[0_6px_24px_-12px_rgba(0,0,0,0.08)]">
                      {invoices.slice(0, 8).map((inv, i) => {
                        const { amount, currency } = computeInvoiceTotal(inv);
                        const rowKey = inv.id || inv.invoiceNumber || i;
                        const isRowDownloading = downloadingInvoiceId === (inv.id || inv.invoiceNumber);
                        return (
                          <div key={rowKey} className="p-4 space-y-3">
                            <button
                              type="button"
                              onClick={() => openPreviewFromHistory(inv)}
                              className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="size-10 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center shrink-0">
                                  <FileText className="size-4" />
                                </span>
                                <div className="min-w-0">
                                  <p className="text-[15px] font-semibold text-[#1d1d1f] truncate">
                                    {inv.campaignName || inv.invoiceData?.campaignName || "Sponsorship Deal"}
                                  </p>
                                  <p className="text-[12px] text-[#6e6e73] truncate">
                                    {inv.brandName} ·{" "}
                                    <span className="font-mono">{inv.invoiceNumber}</span>
                                  </p>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-[14px] font-semibold text-[#1d1d1f] tabular-nums">
                                  {getCurrencySymbol(currency)}
                                  {amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                                </p>
                                <p className="text-[11px] text-[#86868b] tabular-nums">
                                  {inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : "—"}
                                </p>
                              </div>
                            </button>

                            <div className="flex items-center gap-2 pt-0.5">
                              <button
                                type="button"
                                onClick={() => openPreviewFromHistory(inv)}
                                className="flex-1 h-8 rounded-lg bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[12px] font-medium text-[#1d1d1f] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDirectDownload(inv)}
                                disabled={isRowDownloading}
                                className="flex-1 h-8 rounded-lg bg-[#1d1d1f] hover:bg-[#333336] text-[12px] font-medium text-white inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                {isRowDownloading ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <FileDown className="size-3.5" />
                                )}
                                Export PDF
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditDate(inv)}
                                className="h-8 px-3 rounded-lg bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[12px] font-medium text-[#6e6e73] inline-flex items-center justify-center gap-1 cursor-pointer"
                                title="Edit invoice date"
                              >
                                <Edit3 className="size-3.5" />
                                Date
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Archival Specimen Cards */}
                    <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      {invoices.slice(0, 8).map((inv, i) => {
                        const thumb = buildInvoicePreviewData(inv);
                        const { amount, currency } = computeInvoiceTotal(inv);
                        const isCardDownloading = downloadingInvoiceId === (inv.id || inv.invoiceNumber);
                        return (
                          <motion.div
                            key={inv.id || i}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: Math.min(i * 0.04, 0.25), duration: 0.3 }}
                            className="bg-white rounded-2xl border border-[#e5e5ea] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.10)] hover:shadow-[0_18px_40px_-12px_rgba(0,0,0,0.16)] hover:-translate-y-0.5 transition-all duration-300 overflow-hidden flex flex-col group"
                          >
                            <div
                              onClick={() => openPreviewFromHistory(inv)}
                              className="relative h-40 overflow-hidden cursor-pointer bg-[#fafafc] border-b border-[#e5e5ea]"
                            >
                              {thumb ? (
                                <ScaledA4 className="pointer-events-none select-none">
                                  <InvoiceHtmlPreview
                                    invoiceData={thumb.invoiceData}
                                    lineItems={thumb.lineItems}
                                    creatorSettings={creatorSettings}
                                  />
                                </ScaledA4>
                              ) : (
                                <div className="h-full flex items-center justify-center">
                                  <FileText className="size-9 text-[#d2d2d7]" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/[0.04] via-transparent to-transparent" />
                            </div>

                            <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                              <div
                                onClick={() => openPreviewFromHistory(inv)}
                                className="cursor-pointer space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-md bg-[#f5f5f7] text-[#4b4b50] border border-[#e5e5ea] truncate">
                                    {inv.invoiceNumber}
                                  </span>
                                  <span className="text-[14px] font-semibold text-[#1d1d1f] tabular-nums shrink-0">
                                    {getCurrencySymbol(currency)}
                                    {amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                                  </span>
                                </div>
                                <h3 className="text-[15px] font-semibold text-[#1d1d1f] truncate pt-0.5">
                                  {inv.campaignName || inv.invoiceData?.campaignName || "Sponsorship Deal"}
                                </h3>
                                <p className="text-[12px] text-[#6e6e73] truncate">
                                  {inv.brandName} ·{" "}
                                  <span className="tabular-nums">
                                    {inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : "—"}
                                  </span>
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 pt-2.5 border-t border-[#e5e5ea]">
                                <button
                                  type="button"
                                  onClick={() => openPreviewFromHistory(inv)}
                                  className="flex-1 h-8 rounded-lg bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[12px] font-medium text-[#1d1d1f] transition-colors cursor-pointer"
                                >
                                  Preview
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDirectDownload(inv);
                                  }}
                                  disabled={isCardDownloading}
                                  title="Download PDF"
                                  className="h-8 px-3 rounded-lg bg-[#1d1d1f] hover:bg-[#333336] text-white text-[12px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  {isCardDownloading ? (
                                    <Loader2 className="size-3.5 animate-spin" />
                                  ) : (
                                    <FileDown className="size-3.5" />
                                  )}
                                  PDF
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openEditDate(inv);
                                  }}
                                  title="Edit invoice date"
                                  className="size-8 rounded-lg bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#6e6e73] hover:text-[#1d1d1f] inline-flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Edit3 className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </motion.section>

            {/* ━━━━ BAND 3 · DARK APPLE STUDIO STATIONERY SHOWCASE (#1d1d1f) ━━━━ */}
            <motion.section
              {...sectionReveal}
              className={`w-full bg-[#1d1d1f] text-white py-10 sm:py-16 ${
                activeMobileTab === "templates" ? "block" : "hidden sm:block"
              }`}
            >
              <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-7">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a1a1a6]">
                      Stationery Drawer
                    </p>
                    <h2 className="text-[24px] sm:text-[34px] font-semibold tracking-[-0.02em] text-white mt-1">
                      Six studio <span className="font-editorial font-normal italic text-[#e5e5ea]">layouts.</span>
                    </h2>
                  </div>
                  <p className="text-[13px] sm:text-[14px] text-[#a1a1a6] max-w-sm">
                    Select any A4 template below to start a new invoice with your PAN, GSTIN, signature, and chosen payout bank.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {TEMPLATES.map((t, i) => (
                    <motion.button
                      key={t.id}
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i * 0.04, 0.24), duration: 0.28 }}
                      whileHover={{ y: -4 }}
                      onClick={() => openNewInvoiceWizard(t.id)}
                      className="w-full text-left rounded-2xl bg-[#272729] border border-white/10 overflow-hidden hover:border-white/30 shadow-[0_20px_44px_-14px_rgba(0,0,0,0.65)] transition-all cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <div className="border-b border-white/10 bg-[#2a2a2c]">
                        <TemplateThumbnail templateId={t.id} />
                      </div>
                      <div className="px-3.5 py-3 flex items-center justify-between gap-1.5">
                        <span className="text-[12px] font-medium text-white truncate">
                          {t.name}
                        </span>
                        <ArrowRight className="size-3.5 text-[#a1a1a6] group-hover:text-white group-hover:translate-x-0.5 shrink-0 transition-all" />
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.section>

            {/* ━━━━ BAND 4 · CLIENT ROLODEX / SAVED BRANDS (Pure White) ━━━━ */}
            <motion.section
              {...sectionReveal}
              className={`w-full bg-white py-8 sm:py-14 ${
                activeMobileTab === "brands" ? "block" : "hidden sm:block"
              }`}
            >
              <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-6">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6e6e73]">
                      Client Rolodex
                    </p>
                    <h2 className="apple-display text-[24px] sm:text-[32px] mt-1">
                      Saved brands
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBrand({ name: "", address: "", gstin: "", pan: "", contact: "", email: "" });
                      setIsBrandModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-[#fafafc] hover:bg-[#f0f0f3] text-[#1d1d1f] h-9 px-4 text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    <Plus className="size-3.5" /> Add Brand
                  </button>
                </div>

                {brands.length === 0 ? (
                  <div className="bg-[#fafafc] rounded-2xl border border-[#e5e5ea] p-8 text-center space-y-2.5">
                    <div className="size-10 rounded-xl bg-white border border-[#e5e5ea] text-[#4b4b50] flex items-center justify-center mx-auto">
                      <Building className="size-5" />
                    </div>
                    <p className="text-[15px] font-semibold text-[#1d1d1f]">No client brands saved yet</p>
                    <p className="text-[13px] text-[#6e6e73] max-w-sm mx-auto">
                      Store brand names, billing addresses, and GSTIN/PAN once to auto-fill future invoices.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBrand({ name: "", address: "", gstin: "", pan: "", contact: "", email: "" });
                        setIsBrandModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[13px] font-medium px-5 py-2 transition-colors cursor-pointer"
                    >
                      <Plus className="size-3.5" /> Add First Brand
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Mobile Grouped List */}
                    <div className="sm:hidden bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                      {brands.map((b, i) => (
                        <div key={b.id || i} className="p-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="size-9 rounded-xl bg-[#1d1d1f] text-white text-[13px] font-semibold flex items-center justify-center shrink-0">
                              {(b.name || "?").charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="text-[15px] font-semibold text-[#1d1d1f] truncate">{b.name}</p>
                              <p className="text-[12px] text-[#6e6e73] truncate">
                                {b.address || "No billing address"}
                              </p>
                              {(b.gstin || b.pan) && (
                                <p className="text-[11px] font-medium text-[#047857] mt-0.5">
                                  Tax ID attached
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBrand(b);
                              setIsBrandModalOpen(true);
                            }}
                            className="h-8 px-3.5 rounded-full border border-[#d2d2d7] bg-[#fafafc] hover:bg-[#f0f0f3] text-[12px] font-medium text-[#1d1d1f] shrink-0 cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Editorial Grid */}
                    <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {brands.map((b, i) => (
                        <motion.div
                          key={b.id || i}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: Math.min(i * 0.03, 0.2), duration: 0.25 }}
                          className="bg-[#fafafc] hover:bg-white rounded-2xl border border-[#e5e5ea] hover:border-[#d2d2d7] hover:shadow-[0_8px_24px_-10px_rgba(0,0,0,0.08)] p-5 flex flex-col justify-between gap-4 transition-all"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="size-10 rounded-xl bg-[#1d1d1f] text-white text-[14px] font-semibold flex items-center justify-center shrink-0">
                                {(b.name || "?").charAt(0).toUpperCase()}
                              </span>
                              <div className="min-w-0">
                                <h3 className="text-[15px] font-semibold text-[#1d1d1f] truncate">{b.name}</h3>
                                <p className="text-[12px] text-[#6e6e73] truncate mt-0.5">
                                  {b.address || "No billing address saved"}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBrand(b);
                                setIsBrandModalOpen(true);
                              }}
                              className="size-8 rounded-full border border-[#e5e5ea] bg-white hover:bg-[#f5f5f7] text-[#6e6e73] hover:text-[#1d1d1f] inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                              title="Edit brand"
                            >
                              <Edit3 className="size-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#e5e5ea] text-[12px]">
                            <span className="text-[#6e6e73] truncate">
                              {b.email || b.contact || "No contact details"}
                            </span>
                            {(b.gstin || b.pan) ? (
                              <span className="inline-flex items-center gap-1 text-[#047857] font-medium shrink-0">
                                <Check className="size-3" /> Tax ID
                              </span>
                            ) : (
                              <span className="text-[#86868b] shrink-0">No Tax ID</span>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </>
                )}

                <p className="text-[12px] text-[#6e6e73]">
                  Save brand addresses and GSTIN/PAN details here so every future invoice auto-fills the “Bill To” block.
                </p>
              </div>
            </motion.section>
          </>
        )}
        <Footer />
      </main>

      {/* ————— NEW INVOICE WIZARD (Apple Settings Style) ————— */}
      <AnimatePresence>
        {isWizardOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 pb-20 sm:pb-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="bg-[#f5f5f7] w-full h-auto max-h-[85dvh] sm:max-h-[90vh] max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#e5e5ea] flex flex-col overflow-hidden"
            >
              {/* Sticky Apple Settings Modal Header */}
              <div className="bg-white/95 backdrop-blur-md px-5 sm:px-6 pt-5 pb-4 border-b border-[#e5e5ea] shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[20px] font-semibold text-[#1d1d1f] tracking-tight leading-tight">
                      New Invoice
                    </h3>
                    <p className="text-[13px] text-[#6e6e73] mt-0.5">
                      {wizardStep === 1
                        ? "Step 1 of 2 · Select who you are billing and campaign details"
                        : "Step 2 of 2 · Choose template, payout bank, and line-item rates"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsWizardOpen(false)}
                    aria-label="Close new invoice wizard"
                    className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* iOS Segmented Control */}
                <div className="mt-4 bg-[#e5e5ea]/80 p-1 rounded-xl grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className={`py-1.5 px-3 rounded-[9px] text-[13px] font-medium transition-all cursor-pointer ${
                      wizardStep === 1
                        ? "bg-white text-[#1d1d1f] shadow-sm"
                        : "text-[#6e6e73] hover:text-[#1d1d1f]"
                    }`}
                  >
                    1. Client &amp; Deal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!formData.brandName) {
                        toast.error("Select a brand first to proceed to pricing.");
                        return;
                      }
                      setWizardStep(2);
                    }}
                    className={`py-1.5 px-3 rounded-[9px] text-[13px] font-medium transition-all ${
                      wizardStep === 2
                        ? "bg-white text-[#1d1d1f] shadow-sm cursor-pointer"
                        : formData.brandName
                        ? "text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
                        : "text-[#8e8e93] cursor-not-allowed"
                    }`}
                  >
                    2. Pricing &amp; Payout
                  </button>
                </div>
              </div>

              {/* Scrollable Grouped Settings Body */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6 bg-[#f5f5f7] custom-scrollbar">
                <AnimatePresence mode="wait" initial={false}>
                  {/* STEP 1: Client, Campaign & Deliverables */}
                  {wizardStep === 1 && (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-6"
                    >
                      {/* Section 1: Client / Bill To */}
                      <section>
                        <div className="flex items-center justify-between px-1 mb-2">
                          <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                            Client · Bill To
                          </h4>
                          <div className="flex items-center gap-3">
                            {brands.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isBrandSearchOpen) setBrandSearchQuery("");
                                  setIsBrandSearchOpen(!isBrandSearchOpen);
                                }}
                                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1d1d1f] hover:text-[#4b4b50] hover:underline cursor-pointer"
                              >
                                <Search className="size-3.5" />
                                {isBrandSearchOpen ? "Hide Search" : "Search"}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBrand({ name: "", address: "", gstin: "", pan: "", contact: "", email: "" });
                                setIsBrandModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1d1d1f] hover:text-[#4b4b50] hover:underline cursor-pointer"
                            >
                              <Plus className="size-3.5" /> Add Brand
                            </button>
                          </div>
                        </div>

                        <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden shadow-[0_6px_20px_-14px_rgba(0,0,0,0.08)]">
                          {isBrandSearchOpen && (
                            <div className="p-3 bg-[#fafafc]">
                              <div className="relative">
                                <Search className="size-3.5 text-[#86868b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                  autoFocus
                                  type="text"
                                  placeholder="Filter saved brands by name..."
                                  value={brandSearchQuery}
                                  onChange={(e) => setBrandSearchQuery(e.target.value)}
                                  className="w-full h-9 pl-8 pr-8 rounded-xl border border-[#d2d2d7] bg-white text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#1d1d1f] focus:ring-2 focus:ring-[#1d1d1f]/12"
                                />
                                {brandSearchQuery && (
                                  <button
                                    type="button"
                                    onClick={() => setBrandSearchQuery("")}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#86868b] hover:text-[#1d1d1f] cursor-pointer"
                                  >
                                    <X className="size-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {brands.length === 0 ? (
                            <div className="p-6 text-center space-y-2.5">
                              <div className="size-10 rounded-xl bg-[#f5f5f7] text-[#6e6e73] flex items-center justify-center mx-auto">
                                <Building className="size-5" />
                              </div>
                              <p className="text-[14px] font-medium text-[#1d1d1f]">No brands saved yet</p>
                              <p className="text-[12px] text-[#6e6e73] max-w-xs mx-auto">
                                Save your first client brand so their billing address and tax details fill automatically.
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBrand({ name: "", address: "", gstin: "", pan: "", contact: "", email: "" });
                                  setIsBrandModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[13px] font-medium px-4 py-1.5 transition-colors cursor-pointer"
                              >
                                <Plus className="size-3.5" /> Add Brand
                              </button>
                            </div>
                          ) : (
                            <div className="max-h-56 overflow-y-auto divide-y divide-[#e5e5ea] custom-scrollbar">
                              {brands
                                .filter((b) => b.name.toLowerCase().includes(brandSearchQuery.toLowerCase()))
                                .map((b) => {
                                  const isSelected = formData.brandName === b.name;
                                  return (
                                    <button
                                      key={b.id}
                                      type="button"
                                      onClick={() => {
                                        setFormData({
                                          ...formData,
                                          brandName: b.name,
                                          billingAddress: b.address || "",
                                          gstin: b.gstin || "",
                                          pan: b.pan || "",
                                          contact: b.contact || "",
                                          brandEmail: b.email || "",
                                        });
                                      }}
                                      className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                                        isSelected ? "bg-[#f5f5f7]" : "hover:bg-[#fafafa]"
                                      }`}
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        <span
                                          className={`size-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                            isSelected
                                              ? "bg-[#1d1d1f] text-white"
                                              : "bg-[#f5f5f7] text-[#6e6e73]"
                                          }`}
                                        >
                                          <Building className="size-4" />
                                        </span>
                                        <div className="min-w-0">
                                          <p className="text-[14px] font-semibold text-[#1d1d1f] truncate">{b.name}</p>
                                          <p className="text-[12px] text-[#6e6e73] truncate">
                                            {b.address || "No billing address saved"}
                                            {b.gstin ? ` · GSTIN ${b.gstin}` : ""}
                                          </p>
                                        </div>
                                      </div>
                                      <span
                                        className={`size-5 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                                          isSelected
                                            ? "bg-[#1d1d1f] border-[#1d1d1f] text-white"
                                            : "border-[#d2d2d7] bg-white"
                                        }`}
                                      >
                                        {isSelected && <Check className="size-3" />}
                                      </span>
                                    </button>
                                  );
                                })}
                              {brands.filter((b) => b.name.toLowerCase().includes(brandSearchQuery.toLowerCase())).length === 0 && (
                                <p className="px-4 py-4 text-[13px] text-[#6e6e73] text-center">
                                  No saved brands match &ldquo;{brandSearchQuery}&rdquo;.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                        <p className="text-[12px] text-[#6e6e73] px-1 mt-2 leading-relaxed">
                          Choose who is paying for this invoice. Selecting a brand auto-fills their billing address, email, PAN, and GSTIN onto the PDF.
                        </p>
                      </section>

                      {/* Section 2: Campaign Details */}
                      <section>
                        <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                          Campaign Details
                        </h4>
                        <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden shadow-[0_6px_20px_-14px_rgba(0,0,0,0.08)]">
                          <div className="p-4 space-y-1.5">
                            <label className="text-[13px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                              <Megaphone className="size-3.5 text-[#1d1d1f]" />
                              Campaign Name <span className="text-red-500">*</span>
                            </label>
                            <Input
                              required
                              placeholder="e.g. Summer Launch 2026"
                              className={`h-10 rounded-xl bg-white text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus-visible:border-[#1d1d1f] focus-visible:ring-[#1d1d1f]/15 ${
                                formErrors.includes("campaignName")
                                  ? "border-red-500 focus-visible:border-red-500"
                                  : "border-[#d2d2d7]"
                              }`}
                              value={formData.campaignName}
                              onChange={(e) => {
                                const val = e.target.value;
                                setFormData({ ...formData, campaignName: val });
                                if (val.trim()) {
                                  setFormErrors((prev) => prev.filter((err) => err !== "campaignName"));
                                }
                              }}
                            />
                            <p className="text-[12px] text-[#6e6e73]">
                              Required — identifies this sponsorship on your invoice, dashboard, and UPI payment note.
                            </p>
                          </div>

                          <div className="p-4 space-y-1.5">
                            <label className="text-[13px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                              <Calendar className="size-3.5 text-[#1d1d1f]" />
                              Live / Issue Date <span className="text-red-500">*</span>
                            </label>
                            <Input
                              type="date"
                              className="h-10 rounded-xl border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] focus-visible:border-[#1d1d1f] focus-visible:ring-[#1d1d1f]/15"
                              value={formData.liveDate}
                              onChange={(e) => setFormData({ ...formData, liveDate: e.target.value })}
                            />
                            <p className="text-[12px] text-[#6e6e73]">
                              Sets the invoice issue date and marks when the campaign went live.
                            </p>
                          </div>
                        </div>
                      </section>

                      {/* Section 3: Deliverables */}
                      <section>
                        <div className="flex items-center justify-between px-1 mb-2">
                          <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                            Deliverables
                          </h4>
                          <span className="text-[11px] font-medium text-[#6e6e73] tabular-nums">
                            {selectedDeliverables.length}/5 selected
                          </span>
                        </div>

                        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 space-y-3">
                          <div className="flex flex-wrap gap-2">
                            {DELIVERABLE_OPTIONS.filter((opt) => opt !== "Other").map((opt) => {
                              const active = selectedDeliverables.includes(opt);
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => toggleDeliverable(opt)}
                                  className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-all cursor-pointer active:scale-95 inline-flex items-center gap-1 ${
                                    active
                                      ? "bg-[#1d1d1f] text-white border-[#1d1d1f] shadow-xs"
                                      : "bg-[#f5f5f7] text-[#1d1d1f] border-[#e5e5ea] hover:border-[#1d1d1f]/40"
                                  }`}
                                >
                                  {active ? <Check className="size-3" /> : <Plus className="size-3 text-[#6e6e73]" />}
                                  {opt}
                                </button>
                              );
                            })}
                            {selectedDeliverables
                              .filter((d) => !DELIVERABLE_OPTIONS.includes(d))
                              .map((customDeliv) => (
                                <button
                                  key={customDeliv}
                                  type="button"
                                  onClick={() => toggleDeliverable(customDeliv)}
                                  className="px-3 py-1.5 rounded-full text-[12px] font-medium border bg-[#1d1d1f] text-white border-[#1d1d1f] shadow-xs cursor-pointer inline-flex items-center gap-1"
                                >
                                  {customDeliv}
                                  <X className="size-3 opacity-85" />
                                </button>
                              ))}
                            <button
                              type="button"
                              onClick={() => setShowOtherDeliverableInput(!showOtherDeliverableInput)}
                              className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-all cursor-pointer inline-flex items-center gap-1 ${
                                showOtherDeliverableInput
                                  ? "bg-[#1d1d1f] text-white border-[#1d1d1f]"
                                  : "bg-white text-[#1d1d1f] border-[#d2d2d7] hover:bg-[#f5f5f7]"
                              }`}
                            >
                              {showOtherDeliverableInput ? <X className="size-3" /> : <Plus className="size-3" />}
                              Custom
                            </button>
                          </div>

                          <AnimatePresence>
                            {showOtherDeliverableInput && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.18 }}
                                className="flex gap-2 pt-1 overflow-hidden"
                              >
                                <Input
                                  placeholder="e.g. LinkedIn Post or Podcast Read"
                                  className="h-9 rounded-xl border-[#d2d2d7] bg-white text-[13px] text-[#1d1d1f] placeholder:text-[#86868b]"
                                  value={otherDeliverable}
                                  onChange={(e) => setOtherDeliverable(e.target.value)}
                                  onKeyDown={handleAddCustomDeliverable}
                                  autoFocus
                                />
                                <Button
                                  type="button"
                                  onClick={() => {
                                    const trimmed = otherDeliverable.trim();
                                    if (!trimmed) return;
                                    if (selectedDeliverables.length >= 5) {
                                      toast.error("Maximum 5 deliverables allowed.");
                                      return;
                                    }
                                    if (!selectedDeliverables.includes(trimmed)) {
                                      setSelectedDeliverables([...selectedDeliverables, trimmed]);
                                    }
                                    setOtherDeliverable("");
                                    setShowOtherDeliverableInput(false);
                                  }}
                                  className="h-9 rounded-xl bg-[#1d1d1f] hover:bg-[#333336] text-white text-[13px] px-4 shrink-0 cursor-pointer"
                                >
                                  Add
                                </Button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                        <p className="text-[12px] text-[#6e6e73] px-1 mt-2 leading-relaxed">
                          Tap up to 5 deliverable tags to label the scope of work on your invoice summary. Use Custom to add platforms not listed above.
                        </p>
                      </section>
                    </motion.div>
                  )}

                  {/* STEP 2: Template, Payout Bank & Line Items */}
                  {wizardStep === 2 && (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-6"
                    >
                      {/* Section 1: PDF Template */}
                      <section>
                        <div className="flex items-center justify-between px-1 mb-1.5">
                          <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                            Invoice Style
                          </h4>
                          <span className="text-[11px] font-medium text-[#1d1d1f]">
                            {TEMPLATES.find((t) => t.id === formData.templateId)?.name || "Modern Teal"}
                          </span>
                        </div>
                        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-2.5 grid grid-cols-3 sm:grid-cols-6 gap-2 shadow-[0_6px_20px_-14px_rgba(0,0,0,0.06)]">
                          {TEMPLATES.map((t) => {
                            const selected = formData.templateId === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setFormData({ ...formData, templateId: t.id })}
                                className={`group relative flex flex-col items-center p-1.5 rounded-xl border transition-all cursor-pointer text-center ${
                                  selected
                                    ? "border-[#1d1d1f] bg-[#f5f5f7] ring-1 ring-[#1d1d1f]"
                                    : "border-[#e5e5ea] bg-white hover:border-[#d2d2d7] hover:bg-[#fafafa]"
                                }`}
                              >
                                {selected && (
                                  <span className="absolute top-1 right-1 z-10 size-3.5 rounded-full bg-[#1d1d1f] text-white flex items-center justify-center shadow-xs">
                                    <Check className="size-2.5 stroke-[2.5]" />
                                  </span>
                                )}
                                <div className="w-11 sm:w-full max-w-[54px]">
                                  <TemplateMiniWireframe templateId={t.id} />
                                </div>
                                <span
                                  className={`mt-1 text-[10px] leading-tight truncate w-full ${
                                    selected ? "font-semibold text-[#1d1d1f]" : "font-medium text-[#6e6e73]"
                                  }`}
                                >
                                  {t.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </section>

                      {/* Section 2: Payout Bank Account */}
                      {(() => {
                        const savedBanks: PaymentMethod[] = extractPaymentMethods(creatorSettings);
                        const activeBankId =
                          selectedPaymentId ||
                          savedBanks.find((b) => b.isDefault)?.id ||
                          savedBanks[0]?.id ||
                          "";
                        const activeBank = savedBanks.find((b) => b.id === activeBankId) || savedBanks[0];
                        return (
                          <section>
                            <div className="flex items-center justify-between px-1 mb-2">
                              <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                                Payout Bank Account
                              </h4>
                              <Link
                                href="/apps/invoice-generator/creator-details"
                                className="text-[12px] font-medium text-[#1d1d1f] hover:text-[#4b4b50] hover:underline"
                              >
                                Manage Banks
                              </Link>
                            </div>

                            <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 space-y-3 shadow-[0_6px_20px_-14px_rgba(0,0,0,0.08)]">
                              {savedBanks.length > 0 ? (
                                <>
                                  <div className="relative">
                                    <select
                                      className="w-full h-10 pl-3.5 pr-9 rounded-xl border border-[#d2d2d7] bg-white text-[14px] font-medium text-[#1d1d1f] outline-none appearance-none focus:border-[#1d1d1f] cursor-pointer"
                                      value={activeBankId}
                                      onChange={(e) => setSelectedPaymentId(e.target.value)}
                                    >
                                      {savedBanks.map((bank) => (
                                        <option key={bank.id} value={bank.id}>
                                          {bank.bankName} · {maskAccountNumber(bank.accountNumber)} ({bank.accountType})
                                          {bank.isDefault ? " — Default" : ""}
                                        </option>
                                      ))}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-[#86868b] pointer-events-none" />
                                  </div>
                                  {activeBank && (
                                    <div className="rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12px]">
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <Landmark className="size-4 text-[#047857] shrink-0" />
                                        <div className="min-w-0">
                                          <p className="font-medium text-[#1d1d1f] truncate">
                                            {activeBank.bankName} · {maskAccountNumber(activeBank.accountNumber)}
                                          </p>
                                          <p className="text-[#6e6e73] truncate">
                                            {activeBank.holderName || "Creator"} · IFSC {activeBank.ifscCode || "—"}
                                          </p>
                                        </div>
                                      </div>
                                      {activeBank.isDefault && (
                                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#ecfdf5] text-[#047857] border border-[#047857]/15 shrink-0">
                                          Default
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div className="text-[13px] text-[#6e6e73] flex items-center justify-between gap-2">
                                  <span>No payout bank accounts saved yet.</span>
                                  <Link
                                    href="/apps/invoice-generator/creator-details"
                                    className="text-[#1d1d1f] font-medium hover:underline shrink-0"
                                  >
                                    Add Bank Account
                                  </Link>
                                </div>
                              )}
                            </div>
                            <p className="text-[12px] text-[#6e6e73] px-1 mt-2 leading-relaxed">
                              Choose which Bank Name, Account Number, and IFSC code will appear inside the payment box on this invoice.
                            </p>
                          </section>
                        );
                      })()}

                      {/* Section 2B: Scan-to-Pay UPI QR Scanner */}
                      {(() => {
                        const savedUpis: UpiPaymentAccount[] = extractUpiAccounts(creatorSettings);
                        const isInr = String(formData.currency || "INR").toUpperCase() === "INR";
                        const draftInvNumber = buildNextInvoiceNumber(
                          invoices,
                          formData.igUserName || creatorSettings?.igUserName
                        );
                        const draftTotal = lineItems.reduce(
                          (sum, item) => sum + (Number(item?.price) || 0) * (Number(item?.quantity) || 1),
                          0
                        );
                        const activeSavedUpi = savedUpis.find((u) => u.id === selectedUpiId) || null;
                        const previewUpiUrl =
                          includeUpiQr && isInr && upiAddress.trim().includes("@")
                            ? buildUpiPaymentUri({
                                upiId: upiAddress.trim(),
                                payeeName: upiPayeeName.trim() || creatorSettings?.creatorName || "Creator",
                                amount: draftTotal,
                                currency: formData.currency,
                                note: upiNote.trim(),
                                invoiceNumber: draftInvNumber,
                              })
                            : null;

                        return (
                          <section>
                            <div className="flex items-center justify-between px-1 mb-1.5">
                              <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                                UPI Payment Scanner
                              </h4>
                              <Link
                                href="/apps/invoice-generator/creator-details"
                                className="text-[12px] font-medium text-[#1d1d1f] hover:text-[#4b4b50] hover:underline"
                              >
                                Manage UPI IDs
                              </Link>
                            </div>

                            <div className="bg-white rounded-2xl border border-[#e5e5ea] p-3.5 space-y-2.5 shadow-[0_6px_20px_-14px_rgba(0,0,0,0.08)]">
                              <label className="flex items-center justify-between gap-3 cursor-pointer">
                                <div className="flex items-center gap-2 min-w-0">
                                  <QrCode className="size-4 text-[#1d1d1f] shrink-0" />
                                  <span className="text-[13px] font-medium text-[#1d1d1f] truncate">
                                    Attach Scan-to-Pay UPI QR
                                  </span>
                                </div>
                                <input
                                  type="checkbox"
                                  checked={includeUpiQr}
                                  onChange={(e) => setIncludeUpiQr(e.target.checked)}
                                  className="size-4 accent-[#1d1d1f] rounded shrink-0"
                                />
                              </label>

                              {includeUpiQr && !isInr && (
                                <p className="rounded-xl bg-[#fffbeb] px-3 py-2 text-[11px] text-[#92400e]">
                                  UPI QR codes generate only for INR (₹) invoices.
                                </p>
                              )}

                              {includeUpiQr && isInr && (
                                <>
                                  {savedUpis.length > 0 ? (
                                    <div className="space-y-1.5">
                                      <label className="text-[11px] font-medium text-[#6e6e73] block px-0.5">
                                        Select Saved UPI ID
                                      </label>
                                      <div className="relative">
                                        <select
                                          value={selectedUpiId || savedUpis[0]?.id || ""}
                                          onChange={(e) => {
                                            const nextId = e.target.value;
                                            setSelectedUpiId(nextId);
                                            const chosen = savedUpis.find((u) => u.id === nextId);
                                            if (chosen) {
                                              setUpiAddress(chosen.upiId);
                                              setUpiPayeeName(chosen.payeeName || creatorSettings?.creatorName || "");
                                              if (!upiNoteEditedManually) {
                                                setUpiNote(
                                                  buildDefaultInvoiceUpiNote({
                                                    campaignName: formData.campaignName,
                                                    invoiceNumber: draftInvNumber,
                                                  })
                                                );
                                              }
                                            }
                                          }}
                                          className="w-full h-9 pl-3 pr-8 rounded-xl border border-[#d2d2d7] bg-white text-[13px] font-medium text-[#1d1d1f] outline-none appearance-none focus:border-[#1d1d1f] cursor-pointer"
                                        >
                                          {savedUpis.map((u) => (
                                            <option key={u.id} value={u.id}>
                                              {u.upiId} — {u.payeeName}
                                              {u.isDefault ? " (Default)" : ""}
                                            </option>
                                          ))}
                                        </select>
                                        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-[#86868b] pointer-events-none" />
                                      </div>

                                      <div className="rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] px-3 py-2 flex items-center justify-between gap-2">
                                        <div className="min-w-0 flex items-center gap-2 flex-wrap">
                                          <span className="text-[11px] font-bold text-[#1d1d1f] font-mono truncate">
                                            {upiAddress || "—"}
                                          </span>
                                          <span className="text-[10px] text-[#86868b]">•</span>
                                          <span className="text-[11px] font-bold text-[#1d1d1f] truncate">
                                            {upiPayeeName || creatorSettings?.creatorName || "—"}
                                          </span>
                                        </div>
                                        {activeSavedUpi?.isDefault && (
                                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#ecfdf5] text-[#047857] border border-[#047857]/15 shrink-0">
                                            Default
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  ) : upiAddress ? (
                                    <div className="rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] px-3 py-2 flex items-center gap-2 flex-wrap">
                                      <span className="text-[11px] font-bold text-[#1d1d1f] font-mono truncate">
                                        {upiAddress}
                                      </span>
                                      <span className="text-[10px] text-[#86868b]">•</span>
                                      <span className="text-[11px] font-bold text-[#1d1d1f] truncate">
                                        {upiPayeeName || creatorSettings?.creatorName || "—"}
                                      </span>
                                    </div>
                                  ) : (
                                    <div className="rounded-xl bg-[#f5f5f7] px-3 py-2 flex items-center justify-between gap-2">
                                      <span className="text-[12px] text-[#6e6e73]">
                                        No saved UPI ID found.
                                      </span>
                                      <Link
                                        href="/apps/invoice-generator/creator-details"
                                        className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full bg-[#1d1d1f] text-white text-[11px] font-medium hover:bg-[#333336]"
                                      >
                                        Add UPI ID
                                      </Link>
                                    </div>
                                  )}

                                  <div className="flex items-center gap-2.5 pt-0.5">
                                    {previewUpiUrl && (
                                      <UpiQrCodeBlock
                                        upiPaymentUrl={previewUpiUrl}
                                        upiId={upiAddress.trim()}
                                        size={56}
                                        className="shrink-0"
                                      />
                                    )}
                                    <div className="flex-1 min-w-0 space-y-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <label className="text-[11px] font-medium text-[#6e6e73]">
                                          UPI Note (Campaign &amp; Invoice No.)
                                        </label>
                                        {upiNoteEditedManually && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setUpiNoteEditedManually(false);
                                              setUpiNote(
                                                buildDefaultInvoiceUpiNote({
                                                  campaignName: formData.campaignName,
                                                  invoiceNumber: draftInvNumber,
                                                })
                                              );
                                            }}
                                            className="text-[10px] font-medium text-[#1d1d1f] hover:underline cursor-pointer shrink-0"
                                          >
                                            Auto
                                          </button>
                                        )}
                                      </div>
                                      <Input
                                        value={upiNote}
                                        onChange={(e) => {
                                          setUpiNoteEditedManually(true);
                                          setUpiNote(e.target.value);
                                        }}
                                        placeholder={`Invoice ${draftInvNumber}`}
                                        maxLength={50}
                                        className="h-8 rounded-lg border-[var(--apple-hairline)] bg-white text-zinc-900 text-[12px] px-2.5 shadow-none"
                                      />
                                      {previewUpiUrl && (
                                        <p className="text-[11px] font-medium text-[#047857] truncate">
                                          {draftTotal > 0
                                            ? `Prefilled: ₹${draftTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                            : "Add item pricing below to lock ₹ amount"}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          </section>
                        );
                      })()}

                      {/* Section 3: Line Items */}
                      <section>
                        <div className="flex items-center justify-between px-1 mb-2">
                          <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                            Line Items &amp; Pricing
                          </h4>
                          <span className="text-[11px] font-medium text-[#6e6e73] tabular-nums">
                            {lineItems.length} {lineItems.length === 1 ? "item" : "items"}
                          </span>
                        </div>

                        <div className="space-y-3">
                          <AnimatePresence initial={false}>
                            {lineItems.map((item, index) => {
                              const rowSubtotal = (item.price || 0) * (item.quantity || 1);
                              return (
                                <motion.div
                                  key={index}
                                  layout
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.14 } }}
                                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                  className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden"
                                >
                                  <div className="px-4 py-2.5 bg-[#fafafa] flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] tabular-nums">
                                      Item {String(index + 1).padStart(2, "0")}
                                    </span>
                                    <div className="flex items-center gap-3">
                                      <div className="relative">
                                        <select
                                          aria-label="Billing Currency"
                                          value={formData.currency}
                                          onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                                          className="h-6 pl-2 pr-5 rounded-md border border-[#e5e5ea] bg-white text-[12px] font-medium text-[#1d1d1f] outline-none appearance-none hover:border-[#d2d2d7] cursor-pointer"
                                        >
                                          <option value="INR">🇮🇳 INR (₹)</option>
                                          <option value="USD">🇺🇸 USD ($)</option>
                                          <option value="EUR">🇪🇺 EUR (€)</option>
                                          <option value="AED">🇦🇪 AED</option>
                                        </select>
                                        <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 size-3 text-[#86868b] pointer-events-none" />
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => removeLineItem(index)}
                                        aria-label={`Remove item ${index + 1}`}
                                        className="inline-flex items-center gap-1 text-[12px] font-medium text-red-600 hover:text-red-700 cursor-pointer"
                                      >
                                        <Trash2 className="size-3.5" />
                                        Remove
                                      </button>
                                    </div>
                                  </div>

                                  <div className="p-4 space-y-3">
                                    <div className="flex flex-col sm:flex-row gap-2.5">
                                      <div className="relative shrink-0 sm:w-40">
                                        <select
                                          className="w-full h-10 pl-3 pr-8 rounded-xl border border-[#d2d2d7] bg-white text-[13px] font-medium text-[#1d1d1f] outline-none appearance-none focus:border-[#1d1d1f] cursor-pointer"
                                          value={item.type}
                                          onChange={(e) => updateLineItem(index, "type", e.target.value)}
                                        >
                                          {ITEM_TYPES.map((t) => (
                                            <option key={t} value={t}>{t}</option>
                                          ))}
                                        </select>
                                        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-[#86868b] pointer-events-none" />
                                      </div>

                                      <div className="flex-1 min-w-0">
                                        {item.type === "Ad Rights" ? (
                                          <div className="flex items-center gap-1.5 rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] h-10 px-2.5">
                                            <div className="relative">
                                              <select
                                                className="h-7 pl-2 pr-5 rounded-lg bg-white border border-[#e5e5ea] text-[12px] font-semibold text-[#1d1d1f] outline-none appearance-none cursor-pointer w-[62px]"
                                                value={item.adRightsFrom || ""}
                                                onChange={(e) => updateLineItem(index, "adRightsFrom", e.target.value)}
                                              >
                                                <option value="" disabled>From</option>
                                                {MONTHS.map((m) => (
                                                  <option key={m} value={m}>{m}</option>
                                                ))}
                                              </select>
                                              <ChevronDown className="absolute right-1 top-1/2 -translate-y-1/2 size-3 text-[#6e6e73] pointer-events-none" />
                                            </div>
                                            <span className="text-[12px] font-semibold text-[#6e6e73]">–</span>
                                            <div className="relative">
                                              <select
                                                className="h-7 pl-2 pr-5 rounded-lg bg-white border border-[#e5e5ea] text-[12px] font-semibold text-[#1d1d1f] outline-none appearance-none cursor-pointer w-[62px]"
                                                value={item.adRightsTo || ""}
                                                onChange={(e) => updateLineItem(index, "adRightsTo", e.target.value)}
                                              >
                                                <option value="" disabled>To</option>
                                                {MONTHS.map((m) => (
                                                  <option key={m} value={m}>{m}</option>
                                                ))}
                                              </select>
                                              <ChevronDown className="absolute right-1 top-1/2 -translate-y-1/2 size-3 text-[#6e6e73] pointer-events-none" />
                                            </div>
                                            <div className="relative ml-auto">
                                              <select
                                                className="h-7 pl-2 pr-5 rounded-lg bg-white border border-[#e5e5ea] text-[12px] font-semibold text-[#1d1d1f] outline-none appearance-none cursor-pointer w-[64px]"
                                                value={item.adRightsYear || new Date().getFullYear().toString()}
                                                onChange={(e) => updateLineItem(index, "adRightsYear", e.target.value)}
                                              >
                                                {Array.from({ length: 21 }, (_, i) => (new Date().getFullYear() + i).toString()).map((y) => (
                                                  <option key={y} value={y}>{y}</option>
                                                ))}
                                              </select>
                                              <ChevronDown className="absolute right-1 top-1/2 -translate-y-1/2 size-3 text-[#6e6e73] pointer-events-none" />
                                            </div>
                                          </div>
                                        ) : (
                                          <Input
                                            value={item.name}
                                            onChange={(e) => updateLineItem(index, "name", e.target.value)}
                                            disabled={item.type !== "Others"}
                                            placeholder="Custom item description..."
                                            className="h-10 w-full rounded-xl border-[#d2d2d7] text-[13px] bg-white text-[#1d1d1f] placeholder:text-[#86868b] disabled:bg-[#f5f5f7] disabled:text-[#6e6e73] focus-visible:border-[#1d1d1f] focus-visible:ring-[#1d1d1f]/15"
                                          />
                                        )}
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                      <span className="text-[12px] text-[#6e6e73] tabular-nums">
                                        Subtotal: <strong className="text-[#1d1d1f]">{getCurrencySymbol(formData.currency)}{rowSubtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong>
                                      </span>

                                      <div className="flex items-center gap-2 ml-auto">
                                        <div className="flex items-center gap-1.5 rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] px-2.5 h-9">
                                          <span className="text-[11px] font-medium text-[#6e6e73] uppercase">Qty</span>
                                          <div className="relative">
                                            <select
                                              className="h-7 pl-1.5 pr-5 bg-transparent text-[13px] font-semibold text-[#1d1d1f] outline-none appearance-none cursor-pointer tabular-nums"
                                              value={item.quantity || 1}
                                              onChange={(e) => updateLineItem(index, "quantity", parseInt(e.target.value) || 1)}
                                            >
                                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20].map((n) => (
                                                <option key={n} value={n}>{n}</option>
                                              ))}
                                            </select>
                                            <ChevronDown className="absolute right-0.5 top-1/2 -translate-y-1/2 size-3 text-[#86868b] pointer-events-none" />
                                          </div>
                                        </div>

                                        <div className="flex items-center rounded-xl border border-[#d2d2d7] bg-white px-3 h-9 w-32 focus-within:border-[#1d1d1f] focus-within:ring-2 focus-within:ring-[#1d1d1f]/12">
                                          <span className="text-[13px] font-semibold text-[#047857] mr-1">
                                            {getCurrencySymbol(formData.currency)}
                                          </span>
                                          <Input
                                            type="number"
                                            inputMode="decimal"
                                            placeholder="0.00"
                                            value={item.price || ""}
                                            onChange={(e) => updateLineItem(index, "price", parseFloat(e.target.value) || 0)}
                                            className="h-full bg-transparent border-none px-0 text-[14px] font-semibold text-[#1d1d1f] placeholder:text-[#86868b] shadow-none focus-visible:ring-0 [-moz-appearance:_textfield] [&::-webkit-inner-spin-button]:m-0 tabular-nums"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </AnimatePresence>

                          <button
                            type="button"
                            onClick={addLineItem}
                            className="w-full bg-white hover:bg-[#fafafa] rounded-2xl border border-[#d2d2d7] hover:border-[#1d1d1f] h-11 px-4 flex items-center justify-center gap-1.5 text-[14px] font-medium text-[#1d1d1f] transition-colors cursor-pointer"
                          >
                            <Plus className="size-4" />
                            Add Another Line Item
                          </button>
                        </div>
                        <p className="text-[12px] text-[#6e6e73] px-1 mt-2 leading-relaxed">
                          Pick a service type and rate per unit. Choose &ldquo;Ad Rights&rdquo; for usage-month ranges or &ldquo;Others&rdquo; to enter a custom description.
                        </p>
                      </section>

                      {/* Section 4: Invoice Total */}
                      <div className="rounded-2xl bg-[#1d1d1f] text-white p-4 sm:p-5 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/60">
                            Invoice Total
                          </p>
                          <p className="text-[12px] text-white/65 mt-0.5">
                            Sum of all line items before saving
                          </p>
                        </div>
                        <span className="text-[22px] font-semibold tracking-tight tabular-nums">
                          {getCurrencySymbol(formData.currency)}
                          {lineItems
                            .reduce((sum, it) => sum + (it.price || 0) * (it.quantity || 1), 0)
                            .toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <FormSafetyPromise message="Your brand contacts, invoice rates, and payout bank choice stay secured in your private database and are never sold." />
              </div>

              {/* Sticky Apple Settings Modal Footer */}
              <div className="bg-white/95 backdrop-blur-md px-5 sm:px-6 py-4 border-t border-[#e5e5ea] shrink-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  {wizardStep === 1 ? (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setIsWizardOpen(false)}
                        className="rounded-full text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] cursor-pointer h-10 px-4"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={() => {
                          if (!formData.campaignName?.trim()) {
                            setFormErrors((prev) => Array.from(new Set([...prev, "campaignName"])));
                            toast.error("Please enter a Campaign Name.");
                            return;
                          }
                          setWizardStep(2);
                        }}
                        disabled={!formData.brandName || !formData.campaignName?.trim()}
                        className="rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white h-10 px-5 font-medium shadow-none transition-all cursor-pointer disabled:opacity-45"
                      >
                        Next: Pricing &amp; Payout <ArrowRight className="size-4 ml-1.5" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setWizardStep(1)}
                        className="rounded-full text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] cursor-pointer h-10 px-4"
                      >
                        <ArrowLeft className="size-4 mr-1.5" /> Back
                      </Button>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleGenerate}
                          className="rounded-full font-medium h-10 px-4 cursor-pointer border-[#d2d2d7] bg-white text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors shadow-none"
                        >
                          Preview PDF
                        </Button>
                        <Button
                          type="button"
                          onClick={handleSaveInvoice}
                          disabled={isSaving}
                          className="rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white h-10 px-5 font-medium shadow-none transition-all cursor-pointer"
                        >
                          {isSaving ? <Loader2 className="size-4 animate-spin mr-1.5" /> : <Save className="size-4 mr-1.5" />}
                          Save Invoice
                        </Button>
                      </div>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-[#86868b] text-right">
                  {wizardStep === 1
                    ? !formData.brandName
                      ? "Select a brand above to continue."
                      : !formData.campaignName?.trim()
                        ? "Enter a campaign name above to unlock the pricing and payout step."
                        : "Next, choose your PDF template, payout bank, and service rates."
                    : "Preview renders the A4 PDF locally on your device; Save adds it to your history."}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ————— BRAND EDIT MODAL (Apple Settings Style) ————— */}
      <AnimatePresence>
        {isBrandModalOpen && editingBrand && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 pb-20 sm:pb-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="bg-[#f5f5f7] w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#e5e5ea] max-h-[88dvh] flex flex-col overflow-hidden"
            >
              <div className="bg-white/95 backdrop-blur-md px-5 py-4 border-b border-[#e5e5ea] flex items-center justify-between gap-3 shrink-0">
                <div>
                  <h3 className="text-[18px] font-semibold text-[#1d1d1f] tracking-tight">
                    {editingBrand.id ? "Edit Brand" : "Add Brand"}
                  </h3>
                  <p className="text-[12px] text-[#6e6e73]">
                    {editingBrand.id ? "Update saved client billing details" : "Save a brand for faster invoicing"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsBrandModalOpen(false)}
                  aria-label="Close brand modal"
                  className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-5 overflow-y-auto custom-scrollbar">
                <section>
                  <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                    Company Details
                  </h4>
                  <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                    <div className="p-4 space-y-1.5">
                      <label className="text-[13px] font-medium text-[#1d1d1f] block">
                        Brand Name <span className="text-[#dc2626]">*</span>
                      </label>
                      <Input
                        placeholder="e.g. Nike India Pvt Ltd"
                        className="h-10 rounded-xl border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] placeholder:text-[#86868b]"
                        value={editingBrand.name || ""}
                        onChange={(e) => setEditingBrand({ ...editingBrand, name: e.target.value })}
                      />
                      <p className="text-[12px] text-[#6e6e73]">
                        Shown as the recipient name inside the “Bill To” section of your invoice.
                      </p>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <label className="text-[13px] font-medium text-[#1d1d1f] block">
                        Billing Address <span className="text-[#dc2626]">*</span>
                      </label>
                      <Input
                        placeholder="Registered office street, city, PIN"
                        className="h-10 rounded-xl border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] placeholder:text-[#86868b]"
                        value={editingBrand.address || ""}
                        onChange={(e) => setEditingBrand({ ...editingBrand, address: e.target.value })}
                      />
                      <p className="text-[12px] text-[#6e6e73]">
                        Required by finance teams on tax invoices for payment clearance.
                      </p>
                    </div>
                  </div>
                </section>

                <section>
                  <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                    Tax &amp; Contact (Optional)
                  </h4>
                  <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">GSTIN</label>
                        <Input
                          placeholder="27ABCDE1234F1Z5"
                          className="h-10 rounded-xl border-[#d2d2d7] bg-white text-[14px] uppercase font-mono text-[#1d1d1f]"
                          value={editingBrand.gstin || ""}
                          onChange={(e) => setEditingBrand({ ...editingBrand, gstin: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">PAN</label>
                        <Input
                          placeholder="ABCDE1234F"
                          className="h-10 rounded-xl border-[#d2d2d7] bg-white text-[14px] uppercase font-mono text-[#1d1d1f]"
                          value={editingBrand.pan || ""}
                          onChange={(e) => setEditingBrand({ ...editingBrand, pan: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">Contact Number</label>
                        <Input
                          placeholder="+91 ..."
                          className="h-10 rounded-xl border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f]"
                          value={editingBrand.contact || ""}
                          onChange={(e) => setEditingBrand({ ...editingBrand, contact: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">Finance Email</label>
                        <Input
                          type="email"
                          placeholder="ap@brand.com"
                          className="h-10 rounded-xl border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f]"
                          value={editingBrand.email || ""}
                          onChange={(e) => setEditingBrand({ ...editingBrand, email: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                  <p className="text-[12px] text-[#6e6e73] px-1 mt-2">
                    Optional tax IDs and finance contact details included in the PDF client block.
                  </p>
                </section>

                <FormSafetyPromise message="Saved brand details stay private to your account and are never shared with third-party services." />
              </div>

              <div className="bg-white/95 backdrop-blur-md px-5 py-4 border-t border-[#e5e5ea] flex items-center justify-between gap-2 shrink-0">
                {editingBrand.id ? (
                  <Button
                    type="button"
                    disabled={isDeletingBrand || isSavingBrand}
                    variant="ghost"
                    className="rounded-full text-red-600 hover:bg-red-50 hover:text-red-700 cursor-pointer h-10 px-3"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    <Trash2 className="size-4 mr-1.5" /> Delete
                  </Button>
                ) : (
                  <div />
                )}
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    disabled={isDeletingBrand || isSavingBrand}
                    variant="ghost"
                    className="rounded-full text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] cursor-pointer h-10 px-4"
                    onClick={() => setIsBrandModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    disabled={isSavingBrand || isDeletingBrand || !editingBrand.name?.trim()}
                    onClick={handleBrandSave}
                    className="rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white cursor-pointer h-10 px-5 font-medium shadow-none"
                  >
                    {isSavingBrand ? <Loader2 className="size-4 mr-1.5 animate-spin" /> : null}
                    Save Brand
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ————— DELETE CONFIRMATION MODAL ————— */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 border border-[#e5e5ea]"
            >
              <div className="flex items-center gap-3 mb-3 text-red-600">
                <div className="p-2.5 bg-red-50 rounded-2xl">
                  <Trash2 className="size-5" />
                </div>
                <h3 className="font-semibold text-[18px] text-[#1d1d1f]">Delete Brand?</h3>
              </div>
              <p className="text-[14px] text-[#6e6e73] mb-6 leading-relaxed">
                Are you sure you want to permanently remove <strong className="text-[#1d1d1f]">{editingBrand?.name}</strong> from your saved clients? Existing invoices will not be affected.
              </p>
              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  disabled={isDeletingBrand}
                  variant="ghost"
                  className="rounded-full text-[#6e6e73] hover:bg-[#f5f5f7] cursor-pointer h-10 px-4"
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={isDeletingBrand}
                  onClick={handleBrandDelete}
                  className="rounded-full bg-red-600 hover:bg-red-700 text-white cursor-pointer h-10 px-5 shadow-none"
                >
                  {isDeletingBrand ? <Loader2 className="size-4 animate-spin mr-1.5" /> : <Trash2 className="size-4 mr-1.5" />}
                  Delete
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ————— EDIT INVOICE DATE MODAL ————— */}
      <AnimatePresence>
        {editingInvoice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className="bg-[#f5f5f7] w-full max-w-sm rounded-3xl shadow-2xl border border-[#e5e5ea] overflow-hidden"
            >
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
                    className="h-10 rounded-xl border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f]"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                  />
                  <p className="text-[12px] text-[#6e6e73]">
                    Only the issue date can be modified after creation to preserve your invoice record integrity.
                  </p>
                </div>
                <FormSafetyPromise />
              </div>

              <div className="bg-white px-5 py-4 border-t border-[#e5e5ea] flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  className="rounded-full text-[#6e6e73] hover:bg-[#f5f5f7] cursor-pointer h-10 px-4"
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
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ————— PREVIEW MODAL ————— */}
      <AnimatePresence>
        {isPreviewModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[60] backdrop-blur-md flex flex-col p-3 sm:p-6 bg-black/80"
          >
            <div className="flex items-center justify-between mb-3 sm:mb-4 gap-2 max-w-4xl w-full mx-auto">
              <div className="min-w-0">
                <h3 className="text-white font-semibold text-[16px] sm:text-[18px] truncate">
                  Invoice Preview{" "}
                  {selectedInvoiceNumber && (
                    <span className="font-mono font-normal text-white/65 text-[13px] sm:text-[15px]">
                      · {selectedInvoiceNumber}
                    </span>
                  )}
                </h3>
                <p className="text-[12px] text-white/60 hidden sm:block">
                  Rendered locally as A4 layout ready to export as PDF
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewInvoice && (
                  <Button
                    type="button"
                    onClick={() => openEditDate(previewInvoice)}
                    variant="outline"
                    className="rounded-full bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white cursor-pointer h-9 px-3.5 text-[13px]"
                  >
                    <Edit3 className="size-3.5 sm:mr-1.5" />
                    <span className="hidden sm:inline">Edit Date</span>
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={handleDownloadPreview}
                  disabled={isDownloading || (isPreviewLoading && !previewData)}
                  className="rounded-full bg-white hover:bg-[#f5f5f7] text-[#1d1d1f] cursor-pointer h-9 px-4 text-[13px] font-medium shadow-none"
                >
                  {isDownloading ? <Loader2 className="size-3.5 animate-spin sm:mr-1.5" /> : <FileDown className="size-3.5 sm:mr-1.5" />}
                  <span className="hidden sm:inline">Download PDF</span>
                </Button>
                <button
                  type="button"
                  onClick={closePreviewModal}
                  aria-label="Close preview"
                  className="size-9 rounded-full bg-white/12 text-white hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 rounded-2xl overflow-y-auto shadow-2xl custom-scrollbar max-w-4xl w-full mx-auto bg-[#f5f5f7]"
            >
              {previewData ? (
                // Client-side render: always fits the screen width (no PDF zoom issues on mobile)
                <div className="w-full max-w-3xl mx-auto p-2 sm:p-6">
                  <ScaledA4 className="shadow-xl rounded-md">
                    <InvoiceHtmlPreview invoiceData={previewData.invoiceData} lineItems={previewData.lineItems} creatorSettings={creatorSettings} />
                  </ScaledA4>
                </div>
              ) : isPreviewLoading ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-500">
                  <Loader2 className="size-10 animate-spin mb-4" />
                  <p className="font-semibold tracking-tight text-lg">preparing your paperwork…</p>
                </div>
              ) : previewPdfUrl ? (
                <iframe src={`${previewPdfUrl}#view=FitH`} className="w-full h-full border-0" />
              ) : (
                <div className="h-full flex items-center justify-center"><p className="text-zinc-500">Failed to load preview.</p></div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomDock />
    </div>
  );
}
