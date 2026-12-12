"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import imageCompression from "browser-image-compression";
import { DesktopSidebar, MobileNavbar, BottomDock } from "@/components/layout/AppNavigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Input } from "@/components/ui/input";
import { Toaster, toast } from "sonner";
import { BankPrivacyCallout, FormSafetyPromise } from "@/components/ui/privacy-promise";
import {
  ArrowLeft,
  Loader2,
  Save,
  UploadCloud,
  Eye,
  EyeOff,
  Edit3,
  Plus,
  Trash2,
  Check,
  Landmark,
  Star,
  QrCode,
} from "lucide-react";
import {
  PaymentMethod,
  UpiPaymentAccount,
  buildPayoutPayload,
  extractPaymentMethods,
  extractUpiAccounts,
  invoiceApiFetch,
  maskAccountNumber,
  readCachedCreatorSettings,
  writeCachedCreatorSettings,
} from "@/lib/invoice-client";
import { isValidUpiId } from "@/lib/upi-qr";

const profileSchema = z.object({
  creatorName: z.string().min(2, "Enter your creator or business name (at least 2 characters)."),
  creatorEmail: z.string().email("Enter a valid email address."),
  contactNumber: z.string().min(5, "Enter a valid phone number."),
  creatorAddress: z.string().min(5, "Enter your billing address."),
  igUserName: z.string().optional(),
  pan: z.string().optional(),
  gstin: z.string().optional(),
  signatureUrl: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const appleInputCls =
  "h-11 rounded-xl border border-[#d2d2d7] bg-white px-3.5 text-[15px] text-[#1d1d1f] placeholder:text-[#86868b] shadow-none focus-visible:ring-2 focus-visible:ring-[#1d1d1f]/12 focus-visible:border-[#1d1d1f] disabled:bg-[#f5f5f7] disabled:text-[#6e6e73] disabled:border-[#e5e5ea] disabled:opacity-100";

const EMPTY_BANK: Omit<PaymentMethod, "id"> = {
  bankName: "",
  holderName: "",
  accountNumber: "",
  ifscCode: "",
  accountType: "Savings",
  upiId: "",
  isDefault: false,
};

const EMPTY_UPI: Omit<UpiPaymentAccount, "id"> = {
  upiId: "",
  payeeName: "",
  note: "",
  isDefault: false,
};

export default function CreatorSettings() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [activeTab, setActiveTab] = useState<"personal" | "payment" | "upi" | "signature">("personal");
  const [isEditingPersonal, setIsEditingPersonal] = useState(false);
  const [isEditingSignature, setIsEditingSignature] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Multiple Bank Accounts state
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [editingBankId, setEditingBankId] = useState<string | null>(null); // "new" or existing bank id
  const [bankDraft, setBankDraft] = useState<Omit<PaymentMethod, "id">>(EMPTY_BANK);
  const [showDraftAccountNum, setShowDraftAccountNum] = useState(false);
  const [revealedBankIds, setRevealedBankIds] = useState<Record<string, boolean>>({});
  const [bankError, setBankError] = useState<string | null>(null);

  // Multiple UPI IDs state
  const [upiAccounts, setUpiAccounts] = useState<UpiPaymentAccount[]>([]);
  const [editingUpiId, setEditingUpiId] = useState<string | null>(null); // "new" or existing upi id
  const [upiDraft, setUpiDraft] = useState<Omit<UpiPaymentAccount, "id">>(EMPTY_UPI);
  const [upiError, setUpiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      creatorName: "",
      creatorEmail: "",
      contactNumber: "",
      creatorAddress: "",
      igUserName: "",
      pan: "",
      gstin: "",
      signatureUrl: "",
    },
  });

  const applySettings = (s: any, currentUser: User) => {
    const payout = s?.payoutDetails || {};
    const methods = extractPaymentMethods(s);
    const upis = extractUpiAccounts(s);
    setPaymentMethods(methods);
    setUpiAccounts(upis);

    reset({
      creatorName: s?.creatorName || currentUser.displayName || "",
      creatorEmail: s?.creatorEmail || currentUser.email || "",
      creatorAddress: s?.creatorAddress || "",
      contactNumber: s?.contactNumber || "",
      igUserName: s?.igUserName || "",
      pan: payout.pan || s?.pan || "",
      gstin: payout.gstin || s?.gstin || "",
      signatureUrl: s?.signatureUrl || payout.signatureUrl || "",
    });

    const sig = s?.signatureUrl || payout.signatureUrl || null;
    setPreviewImage(sig);

    if (s?.creatorName) {
      setIsEditingPersonal(false);
      setIsEditingSignature(false);
    } else {
      setIsEditingPersonal(true);
      setIsEditingSignature(true);
      if (methods.length === 0) {
        setEditingBankId("new");
      }
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        router.push("/");
        setIsLoading(false);
        return;
      }

      const cached = readCachedCreatorSettings(currentUser.uid);
      if (cached) {
        applySettings(cached, currentUser);
        setIsLoading(false);
      }

      try {
        const data = await invoiceApiFetch<{ settings?: any }>(currentUser, "/settings");
        const s = data?.settings;
        if (s && (s.creatorName || s.payoutDetails)) {
          applySettings(s, currentUser);
          writeCachedCreatorSettings(currentUser.uid, s);
        } else if (!cached) {
          setIsEditingPersonal(true);
          setIsEditingSignature(true);
          setEditingBankId("new");
        }
      } catch (err) {
        console.error("Error loading settings", err);
      } finally {
        setIsLoading(false);
      }
    });
    return () => unsub();
  }, [router]);

  const persistSettings = async (
    nextProfile: ProfileFormValues,
    nextMethods: PaymentMethod[],
    successMessage: string,
    nextUpis: UpiPaymentAccount[] = upiAccounts
  ) => {
    if (!user) return false;
    setIsSaving(true);
    try {
      const payoutDetails = buildPayoutPayload(nextMethods, {
        pan: nextProfile.pan,
        gstin: nextProfile.gstin,
        signatureUrl: nextProfile.signatureUrl,
        upiAccounts: nextUpis,
      });

      const payload = {
        userId: user.uid,
        creatorName: nextProfile.creatorName,
        creatorEmail: nextProfile.creatorEmail,
        contactNumber: nextProfile.contactNumber,
        creatorAddress: nextProfile.creatorAddress,
        igUserName: nextProfile.igUserName,
        signatureUrl: nextProfile.signatureUrl,
        payoutDetails,
      };

      const res = await invoiceApiFetch<{ settings?: any }>(user, "/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      const saved = res?.settings || payload;
      writeCachedCreatorSettings(user.uid, saved);
      setPaymentMethods(extractPaymentMethods(saved));
      setUpiAccounts(extractUpiAccounts(saved));
      toast.success(successMessage);
      return true;
    } catch (err: any) {
      toast.error(err?.message || "Failed to save creator details.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be less than 5MB");
      return;
    }
    setIsUploading(true);
    try {
      const compressedFile = await imageCompression(file, {
        maxSizeMB: 0.08,
        maxWidthOrHeight: 1024,
        useWebWorker: true,
      });
      const formData = new FormData();
      formData.append("image", compressedFile);
      const response = await fetch("/api/internal/upload-image", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (data.success) {
        const url = data.data.display_url;
        setPreviewImage(url);
        setValue("signatureUrl", url);
        toast.success("Signature uploaded");
      } else {
        toast.error("Image upload failed.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to compress and upload signature.");
    } finally {
      setIsUploading(false);
    }
  };

  const onSaveProfileOrSignature = async (data: ProfileFormValues) => {
    const ok = await persistSettings(data, paymentMethods, "Creator details saved");
    if (ok) {
      setIsEditingPersonal(false);
      setIsEditingSignature(false);
    }
  };

  const handleSaveSignatureOnly = async () => {
    const vals = getValues();
    if (!vals.creatorName?.trim()) {
      toast.error("Please fill in your Profile Name first in the Profile & Tax tab.");
      setActiveTab("personal");
      setIsEditingPersonal(true);
      return;
    }
    const ok = await persistSettings(vals, paymentMethods, "Signature updated");
    if (ok) setIsEditingSignature(false);
  };

  // --- Bank Account Handlers ---
  const openAddBank = () => {
    const vals = getValues();
    setBankDraft({
      ...EMPTY_BANK,
      holderName: vals.creatorName || "",
      isDefault: paymentMethods.length === 0,
    });
    setShowDraftAccountNum(false);
    setBankError(null);
    setEditingBankId("new");
  };

  const openEditBank = (bank: PaymentMethod) => {
    setBankDraft({
      bankName: bank.bankName,
      holderName: bank.holderName,
      accountNumber: bank.accountNumber,
      ifscCode: bank.ifscCode,
      accountType: bank.accountType,
      upiId: bank.upiId || "",
      isDefault: Boolean(bank.isDefault),
    });
    setShowDraftAccountNum(false);
    setBankError(null);
    setEditingBankId(bank.id);
  };

  const handleSaveBankDraft = async () => {
    if (!bankDraft.bankName.trim() || !bankDraft.holderName.trim() || bankDraft.accountNumber.trim().length < 5 || bankDraft.ifscCode.trim().length < 2) {
      setBankError("Please fill Bank Name, Account Holder Name, Account Number, and IFSC Code.");
      return;
    }
    setBankError(null);

    const isNew = editingBankId === "new";
    const id = isNew ? `bank_${Date.now()}` : (editingBankId as string);
    const makeDefault = bankDraft.isDefault || paymentMethods.length === 0;

    const updatedItem: PaymentMethod = {
      id,
      bankName: bankDraft.bankName.trim(),
      holderName: bankDraft.holderName.trim(),
      accountNumber: bankDraft.accountNumber.trim(),
      ifscCode: bankDraft.ifscCode.trim().toUpperCase(),
      accountType: bankDraft.accountType,
      upiId: (bankDraft.upiId || "").trim(),
      isDefault: makeDefault,
    };

    let nextList: PaymentMethod[];
    if (isNew) {
      nextList = [
        ...(makeDefault ? paymentMethods.map((b) => ({ ...b, isDefault: false })) : paymentMethods),
        updatedItem,
      ];
    } else {
      nextList = paymentMethods.map((b) => {
        if (b.id === id) return updatedItem;
        return makeDefault ? { ...b, isDefault: false } : b;
      });
    }

    const ok = await persistSettings(
      getValues(),
      nextList,
      isNew ? "Bank account added" : "Bank account updated"
    );
    if (ok) {
      setEditingBankId(null);
    }
  };

  const handleSetDefaultBank = async (bankId: string) => {
    const nextList = paymentMethods.map((b) => ({ ...b, isDefault: b.id === bankId }));
    await persistSettings(getValues(), nextList, "Default payout account updated");
  };

  const handleDeleteBank = async (bank: PaymentMethod) => {
    if (!window.confirm(`Remove ${bank.bankName} (${maskAccountNumber(bank.accountNumber)})?`)) return;
    const remaining = paymentMethods.filter((b) => b.id !== bank.id);
    if (remaining.length > 0 && !remaining.some((b) => b.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    await persistSettings(getValues(), remaining, "Bank account removed");
  };

  // --- UPI ID Handlers ---
  const openAddUpi = () => {
    const vals = getValues();
    setUpiDraft({
      ...EMPTY_UPI,
      payeeName: vals.creatorName || "",
      isDefault: upiAccounts.length === 0,
    });
    setUpiError(null);
    setEditingUpiId("new");
  };

  const openEditUpi = (upi: UpiPaymentAccount) => {
    setUpiDraft({
      upiId: upi.upiId,
      payeeName: upi.payeeName,
      note: upi.note || "",
      isDefault: Boolean(upi.isDefault),
    });
    setUpiError(null);
    setEditingUpiId(upi.id);
  };

  const handleSaveUpiDraft = async () => {
    const cleanUpi = upiDraft.upiId.trim();
    const cleanPayee = upiDraft.payeeName.trim();
    if (!isValidUpiId(cleanUpi)) {
      setUpiError("Enter a valid UPI ID (for example: yourname@okicici or creator@ybl).");
      return;
    }
    if (cleanPayee.length < 2) {
      setUpiError("Enter the UPI payee / display name shown in payment apps.");
      return;
    }
    setUpiError(null);

    const isNew = editingUpiId === "new";
    const id = isNew ? `upi_${Date.now()}` : (editingUpiId as string);
    const makeDefault = upiDraft.isDefault || upiAccounts.length === 0;

    const updatedItem: UpiPaymentAccount = {
      id,
      upiId: cleanUpi,
      payeeName: cleanPayee,
      note: upiDraft.note?.trim() || "",
      isDefault: makeDefault,
    };

    const nextList = isNew
      ? [...upiAccounts.map((u) => (makeDefault ? { ...u, isDefault: false } : u)), updatedItem]
      : upiAccounts.map((u) => {
          if (u.id === id) return updatedItem;
          return makeDefault ? { ...u, isDefault: false } : u;
        });

    const ok = await persistSettings(
      getValues(),
      paymentMethods,
      isNew ? "UPI ID added" : "UPI ID updated",
      nextList
    );
    if (ok) {
      setEditingUpiId(null);
    }
  };

  const handleSetDefaultUpi = async (upiIdKey: string) => {
    const nextList = upiAccounts.map((u) => ({ ...u, isDefault: u.id === upiIdKey }));
    await persistSettings(getValues(), paymentMethods, "Default UPI ID updated", nextList);
  };

  const handleDeleteUpi = async (upi: UpiPaymentAccount) => {
    if (!window.confirm(`Remove UPI ID ${upi.upiId}?`)) return;
    const remaining = upiAccounts.filter((u) => u.id !== upi.id);
    if (remaining.length > 0 && !remaining.some((u) => u.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    await persistSettings(getValues(), paymentMethods, "UPI ID removed", remaining);
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#f5f5f7]">
        <Loader2 className="animate-spin text-[#1d1d1f] size-8" />
      </div>
    );
  }

  return (
    <div className="font-apple min-h-[100dvh] bg-[#f5f5f7] text-[#1d1d1f] pb-28 md:pb-16">
      <Toaster richColors position="top-center" />
      <DesktopSidebar />
      <MobileNavbar />

      <main className="pt-[calc(4rem+var(--promo-h,0px))] md:pt-[calc(4.5rem+var(--promo-h,0px))]">
        {/* Full-bleed Pure Canvas Studio Header Band */}
        <section className="bg-white border-b border-[#e5e5ea]">
          <div className="w-full max-w-4xl mx-auto px-5 sm:px-8 pt-6 sm:pt-9 pb-7">
            <div className="mb-6">
              <Link
                href="/apps/invoice-generator"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] transition-colors mb-3"
              >
                <ArrowLeft className="size-3.5" />
                Invoice Studio
              </Link>
              <h1 className="apple-display text-[32px] sm:text-[42px] font-semibold tracking-[-0.03em] text-[#1d1d1f] leading-[1.06]">
                Creator{" "}
                <span className="font-editorial italic font-normal text-[#4b4b50]">
                  settings.
                </span>
              </h1>
              <p className="text-[14px] sm:text-[15px] text-[#6e6e73] mt-2 max-w-2xl leading-relaxed">
                Manage your sender profile, tax IDs (PAN &amp; GSTIN), multiple payout bank accounts, and authorized signature.
              </p>
            </div>

            {/* Apple Segmented Control */}
            <div
              role="tablist"
              aria-label="Creator settings sections"
              className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea]"
            >
              {(
                [
                  { id: "personal", label: "Profile & Tax" },
                  { id: "payment", label: `Banks (${paymentMethods.length})` },
                  { id: "upi", label: `UPI IDs (${upiAccounts.length})` },
                  { id: "signature", label: "Signature" },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-2 rounded-[9px] text-[13px] sm:text-[14px] font-medium transition-all cursor-pointer truncate ${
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
          </div>
        </section>

        {/* Architectural Parchment Body */}
        <div className="w-full max-w-4xl mx-auto px-5 sm:px-8 pt-7 sm:pt-9">

          {/* TAB 1: PROFILE & TAX */}
          {activeTab === "personal" && (
            <form onSubmit={handleSubmit(onSaveProfileOrSignature)} className="space-y-6">
              {/* Group 1: Creator Identity */}
              <section>
                <div className="flex items-center justify-between px-1 mb-2">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                    Sender Profile
                  </h2>
                  {!isEditingPersonal ? (
                    <button
                      type="button"
                      onClick={() => setIsEditingPersonal(true)}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1d1d1f] hover:text-[#4b4b50] hover:underline cursor-pointer"
                    >
                      <Edit3 className="size-3.5" /> Edit
                    </button>
                  ) : (
                    <span className="text-[12px] font-medium text-[#047857]">Editing</span>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-[#e5e5ea] shadow-[0_8px_24px_-16px_rgba(0,0,0,0.08)] divide-y divide-[#e5e5ea] overflow-hidden">
                  <div className="p-4 sm:px-5 space-y-1.5">
                    <label className="text-[13px] font-medium text-[#1d1d1f] block">
                      Creator / Business Name <span className="text-[#dc2626]">*</span>
                    </label>
                    <Input
                      {...register("creatorName")}
                      placeholder="e.g. Plaban Sarkar or Studio Apex"
                      disabled={!isEditingPersonal}
                      className={appleInputCls}
                    />
                    {errors.creatorName ? (
                      <p className="text-[12px] text-[#dc2626]">{errors.creatorName.message}</p>
                    ) : (
                      <p className="text-[12px] text-[#6e6e73]">
                        Appears as the sender heading in the “From” section of every generated invoice.
                      </p>
                    )}
                  </div>

                  <div className="p-4 sm:px-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[13px] font-medium text-[#1d1d1f] block">
                        Email Address <span className="text-[#dc2626]">*</span>
                      </label>
                      <Input
                        type="email"
                        {...register("creatorEmail")}
                        placeholder="you@domain.com"
                        disabled={!isEditingPersonal}
                        className={appleInputCls}
                      />
                      {errors.creatorEmail ? (
                        <p className="text-[12px] text-[#dc2626]">{errors.creatorEmail.message}</p>
                      ) : (
                        <p className="text-[12px] text-[#6e6e73]">
                          Shown so brand finance teams know where to send payment advice.
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[13px] font-medium text-[#1d1d1f] block">
                        Phone Number <span className="text-[#dc2626]">*</span>
                      </label>
                      <Input
                        type="tel"
                        {...register("contactNumber")}
                        placeholder="+91 98765 43210"
                        disabled={!isEditingPersonal}
                        className={appleInputCls}
                      />
                      {errors.contactNumber ? (
                        <p className="text-[12px] text-[#dc2626]">{errors.contactNumber.message}</p>
                      ) : (
                        <p className="text-[12px] text-[#6e6e73]">
                          Printed under your profile contact line for billing inquiries.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-4 sm:px-5 space-y-1.5">
                    <label className="text-[13px] font-medium text-[#1d1d1f] block">
                      Instagram Handle <span className="text-[#86868b] font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868b] text-[15px]">
                        @
                      </span>
                      <Input
                        {...register("igUserName")}
                        placeholder="your_handle"
                        disabled={!isEditingPersonal}
                        className={`${appleInputCls} pl-8`}
                      />
                    </div>
                    <p className="text-[12px] text-[#6e6e73]">
                      Pre-fills your handle inside Campaign Details whenever you start a new invoice.
                    </p>
                  </div>

                  <div className="p-4 sm:px-5 space-y-1.5">
                    <label className="text-[13px] font-medium text-[#1d1d1f] block">
                      Billing Address <span className="text-[#dc2626]">*</span>
                    </label>
                    <textarea
                      {...register("creatorAddress")}
                      rows={3}
                      placeholder="Street, Apartment/Suite, City, State, PIN"
                      disabled={!isEditingPersonal}
                      className="w-full rounded-xl border border-[#d2d2d7] bg-white px-3.5 py-2.5 text-[15px] text-[#1d1d1f] placeholder:text-[#86868b] outline-none focus:ring-2 focus:ring-[#1d1d1f]/12 focus:border-[#1d1d1f] disabled:bg-[#f5f5f7] disabled:text-[#6e6e73] disabled:border-[#e5e5ea]"
                    />
                    {errors.creatorAddress ? (
                      <p className="text-[12px] text-[#dc2626]">{errors.creatorAddress.message}</p>
                    ) : (
                      <p className="text-[12px] text-[#6e6e73]">
                        Included in your invoice header so brand finance teams can process tax-compliant payouts.
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Group 2: Tax Information (PAN / GSTIN) */}
              <section>
                <div className="px-1 mb-2">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                    Tax Information (Optional)
                  </h2>
                </div>

                <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                  <div className="p-4 sm:px-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[13px] font-medium text-[#1d1d1f] block">
                        PAN Number
                      </label>
                      <Input
                        {...register("pan")}
                        placeholder="ABCDE1234F"
                        disabled={!isEditingPersonal}
                        className={`${appleInputCls} uppercase font-mono`}
                      />
                      <p className="text-[12px] text-[#6e6e73]">
                        Brands and agencies in India require your PAN number to deduct TDS under Section 194J/194C.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[13px] font-medium text-[#1d1d1f] block">
                        GSTIN Number
                      </label>
                      <Input
                        {...register("gstin")}
                        placeholder="29ABCDE1234F1Z5"
                        disabled={!isEditingPersonal}
                        className={`${appleInputCls} uppercase font-mono`}
                      />
                      <p className="text-[12px] text-[#6e6e73]">
                        Add your 15-digit GST registration number only if your creator business is GST registered.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {isEditingPersonal && (
                <div className="space-y-2 pt-1">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full h-12 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[15px] font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                    {isSaving ? "Saving Profile..." : "Save Profile & Tax Details"}
                  </button>
                  <p className="text-center text-[12px] text-[#6e6e73] px-4">
                    Saves your profile and PAN/GSTIN to your account so every future invoice fills automatically.
                  </p>
                </div>
              )}

              <FormSafetyPromise message="Your profile, address, PAN, and GSTIN stay encrypted in your private Loomingo workspace and are never sold to third parties." />
            </form>
          )}

          {/* TAB 2: MULTIPLE BANK ACCOUNTS */}
          {activeTab === "payment" && (
            <div className="space-y-6">
              <section>
                <div className="flex items-center justify-between px-1 mb-2">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                    Saved Payout Accounts
                  </h2>
                  {editingBankId === null && (
                    <button
                      type="button"
                      onClick={openAddBank}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1d1d1f] hover:text-[#4b4b50] hover:underline cursor-pointer"
                    >
                      <Plus className="size-3.5" /> Add Bank
                    </button>
                  )}
                </div>

                {paymentMethods.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#e5e5ea] shadow-[0_8px_24px_-16px_rgba(0,0,0,0.08)] p-8 text-center">
                    <Landmark className="size-8 text-[#86868b] mx-auto mb-3" />
                    <p className="text-[16px] font-medium text-[#1d1d1f]">No bank accounts saved yet</p>
                    <p className="text-[13px] text-[#6e6e73] mt-1 max-w-md mx-auto">
                      Add one or more bank accounts so you can simply pick which Bank Name to stamp on each invoice.
                    </p>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-[#e5e5ea] shadow-[0_8px_24px_-16px_rgba(0,0,0,0.08)] divide-y divide-[#e5e5ea] overflow-hidden">
                    {paymentMethods.map((bank) => {
                      const revealed = Boolean(revealedBankIds[bank.id]);
                      return (
                        <div key={bank.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[16px] font-semibold text-[#1d1d1f]">
                                {bank.bankName}
                              </span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#f5f5f7] text-[#4b4b50]">
                                {bank.accountType}
                              </span>
                              {bank.isDefault && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#ecfdf5] text-[#047857] border border-[#047857]/15">
                                  <Check className="size-3" /> Default
                                </span>
                              )}
                            </div>

                            <p className="text-[13px] text-[#4b4b50] truncate">
                              Holder: <span className="font-medium text-[#1d1d1f]">{bank.holderName}</span>
                              {" · "}IFSC: <span className="font-mono text-[#1d1d1f]">{bank.ifscCode}</span>
                            </p>

                            <div className="flex items-center gap-3 text-[13px] text-[#6e6e73]">
                              <span className="font-mono tabular-nums">
                                A/C: {revealed ? bank.accountNumber : maskAccountNumber(bank.accountNumber)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedBankIds((prev) => ({ ...prev, [bank.id]: !prev[bank.id] }))
                                }
                                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1d1d1f] hover:underline cursor-pointer"
                              >
                                {revealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                {revealed ? "Hide" : "Show"}
                              </button>
                              {bank.upiId && (
                                <span className="truncate">UPI: {bank.upiId}</span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            {!bank.isDefault && (
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => handleSetDefaultBank(bank.id)}
                                title="Use this bank by default for new invoices"
                                className="h-8 px-3 rounded-full border border-[#d2d2d7] bg-white text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <Star className="size-3.5 text-[#047857]" />
                                Set Default
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => openEditBank(bank)}
                              className="h-8 px-3 rounded-full border border-[#d2d2d7] bg-white text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Edit3 className="size-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleDeleteBank(bank)}
                              title="Remove bank account"
                              className="size-8 rounded-full border border-[#e5e5ea] bg-white text-[#6e6e73] hover:text-[#dc2626] hover:border-[#fecaca] inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <p className="text-[12px] text-[#6e6e73] px-1 mt-2 leading-relaxed">
                  You can save multiple bank accounts here. When creating a new invoice, choose which{" "}
                  <strong className="font-medium text-[#1d1d1f]">Bank Name</strong> should receive payment for that campaign.
                </p>
              </section>

              {/* Add Bank CTA (when form is closed) */}
              {editingBankId === null && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={openAddBank}
                    className="w-full h-12 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[15px] font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Plus className="size-4" />
                    Add Another Bank Account
                  </button>
                  <p className="text-center text-[12px] text-[#6e6e73]">
                    Opens a clean form to save an additional savings, current, or UPI payout destination.
                  </p>
                </div>
              )}

              {/* Add / Edit Bank Form */}
              {editingBankId !== null && (
                <section className="space-y-3">
                  <div className="px-1">
                    <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                      {editingBankId === "new" ? "New Payout Bank Account" : "Edit Payout Bank Account"}
                    </h2>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                    <div className="p-4 sm:px-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          Bank Name <span className="text-[#dc2626]">*</span>
                        </label>
                        <Input
                          value={bankDraft.bankName}
                          onChange={(e) => setBankDraft({ ...bankDraft, bankName: e.target.value })}
                          placeholder="e.g. HDFC Bank, ICICI Bank"
                          className={appleInputCls}
                        />
                        <p className="text-[12px] text-[#6e6e73]">
                          Shown in the Bank selector when creating invoices so you can identify this account quickly.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          Account Holder Name <span className="text-[#dc2626]">*</span>
                        </label>
                        <Input
                          value={bankDraft.holderName}
                          onChange={(e) => setBankDraft({ ...bankDraft, holderName: e.target.value })}
                          placeholder="Name as per bank passbook"
                          className={appleInputCls}
                        />
                        <p className="text-[12px] text-[#6e6e73]">
                          Beneficiary name required by brand finance teams for NEFT/RTGS/IMPS verification.
                        </p>
                      </div>
                    </div>

                    <div className="p-4 sm:px-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          Account Number <span className="text-[#dc2626]">*</span>
                        </label>
                        <div className="relative">
                          <Input
                            type={showDraftAccountNum ? "text" : "password"}
                            value={bankDraft.accountNumber}
                            onChange={(e) => setBankDraft({ ...bankDraft, accountNumber: e.target.value })}
                            placeholder="000000000000"
                            className={`${appleInputCls} pr-10 font-mono`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowDraftAccountNum((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6e6e73] hover:text-[#1d1d1f]"
                            aria-label="Toggle account number visibility"
                          >
                            {showDraftAccountNum ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                          </button>
                        </div>
                        <p className="text-[12px] text-[#6e6e73]">
                          Printed inside the Payment / Bank Details section of invoices assigned to this bank.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          IFSC / Routing Code <span className="text-[#dc2626]">*</span>
                        </label>
                        <Input
                          value={bankDraft.ifscCode}
                          onChange={(e) => setBankDraft({ ...bankDraft, ifscCode: e.target.value.toUpperCase() })}
                          placeholder="HDFC0001234"
                          className={`${appleInputCls} uppercase font-mono`}
                        />
                        <p className="text-[12px] text-[#6e6e73]">
                          11-character branch code used for domestic bank transfers.
                        </p>
                      </div>
                    </div>

                    <div className="p-4 sm:px-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          Account Type <span className="text-[#dc2626]">*</span>
                        </label>
                        <select
                          value={bankDraft.accountType}
                          onChange={(e) =>
                            setBankDraft({
                              ...bankDraft,
                              accountType: e.target.value === "Current" ? "Current" : "Savings",
                            })
                          }
                          className={`w-full ${appleInputCls}`}
                        >
                          <option value="Savings">Savings</option>
                          <option value="Current">Current</option>
                        </select>
                        <p className="text-[12px] text-[#6e6e73]">
                          Choose Current if receiving funds into a registered business bank account.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          UPI ID <span className="text-[#86868b] font-normal">(Optional)</span>
                        </label>
                        <Input
                          value={bankDraft.upiId || ""}
                          onChange={(e) => setBankDraft({ ...bankDraft, upiId: e.target.value })}
                          placeholder="username@okhdfcbank"
                          className={appleInputCls}
                        />
                        <p className="text-[12px] text-[#6e6e73]">
                          Optional quick-pay UPI handle displayed below your bank details on invoices.
                        </p>
                      </div>
                    </div>

                    <label className="p-4 sm:px-5 flex items-start gap-3 cursor-pointer hover:bg-[#fafafc]">
                      <input
                        type="checkbox"
                        checked={Boolean(bankDraft.isDefault)}
                        onChange={(e) => setBankDraft({ ...bankDraft, isDefault: e.target.checked })}
                        className="mt-1 size-4 accent-[#1d1d1f] rounded"
                      />
                      <div>
                        <span className="text-[14px] font-medium text-[#1d1d1f] block">
                          Set as default payout account
                        </span>
                        <span className="text-[12px] text-[#6e6e73]">
                          Automatically pre-selects this bank whenever you start creating a new invoice.
                        </span>
                      </div>
                    </label>
                  </div>

                  {bankError && (
                    <p className="text-[13px] font-medium text-[#dc2626] px-1">{bankError}</p>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleSaveBankDraft}
                      className="flex-1 h-11 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[14px] font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                      {editingBankId === "new" ? "Save Bank Account" : "Update Bank Account"}
                    </button>
                    {paymentMethods.length > 0 && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => setEditingBankId(null)}
                        className="sm:w-32 h-11 rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] text-[14px] font-medium hover:bg-[#f5f5f7] cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  <p className="text-[12px] text-[#6e6e73] text-center">
                    Saves this bank to your Creator Profile immediately so it appears in the Invoice Wizard bank list.
                  </p>
                </section>
              )}

              <BankPrivacyCallout />
              <FormSafetyPromise message="Only you can access your payout bank records in our database. Brands can only use these details to transfer earnings to you." />
            </div>
          )}

          {/* TAB 2B: MULTIPLE UPI IDS */}
          {activeTab === "upi" && (
            <div className="space-y-6">
              <section>
                <div className="flex items-center justify-between px-1 mb-2">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                    Saved UPI Payment IDs
                  </h2>
                  {editingUpiId === null && (
                    <button
                      type="button"
                      onClick={openAddUpi}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1d1d1f] hover:text-[#4b4b50] hover:underline cursor-pointer"
                    >
                      <Plus className="size-3.5" /> Add UPI ID
                    </button>
                  )}
                </div>

                {upiAccounts.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#e5e5ea] shadow-[0_8px_24px_-16px_rgba(0,0,0,0.08)] p-8 text-center">
                    <QrCode className="size-8 text-[#86868b] mx-auto mb-3" />
                    <p className="text-[16px] font-medium text-[#1d1d1f]">No UPI IDs saved yet</p>
                    <p className="text-[13px] text-[#6e6e73] mt-1 max-w-md mx-auto">
                      Save one or more UPI IDs (e.g. GPay, PhonePe, Paytm, BHIM) so every INR invoice can attach a pre-filled Scan-to-Pay QR scanner.
                    </p>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-[#e5e5ea] shadow-[0_8px_24px_-16px_rgba(0,0,0,0.08)] divide-y divide-[#e5e5ea] overflow-hidden">
                    {upiAccounts.map((upi) => (
                      <div key={upi.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[16px] font-semibold text-[#1d1d1f] font-mono">
                              {upi.upiId}
                            </span>
                            {upi.isDefault && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#ecfdf5] text-[#047857] border border-[#047857]/15">
                                <Check className="size-3" /> Default
                              </span>
                            )}
                          </div>

                          <p className="text-[13px] text-[#4b4b50] truncate">
                            Payee Name: <span className="font-medium text-[#1d1d1f]">{upi.payeeName}</span>
                          </p>
                          {upi.note ? (
                            <p className="text-[12px] text-[#6e6e73] truncate">
                              Default Note: <span className="text-[#1d1d1f]">{upi.note}</span>
                            </p>
                          ) : (
                            <p className="text-[12px] text-[#86868b]">
                              Note auto-fills with Campaign Name &amp; Invoice Number on new invoices.
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          {!upi.isDefault && (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleSetDefaultUpi(upi.id)}
                              title="Use this UPI ID by default on new invoices"
                              className="h-8 px-3 rounded-full border border-[#d2d2d7] bg-white text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Star className="size-3.5 text-[#047857]" />
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => openEditUpi(upi)}
                            className="h-8 px-3 rounded-full border border-[#d2d2d7] bg-white text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Edit3 className="size-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleDeleteUpi(upi)}
                            title="Remove UPI ID"
                            className="size-8 rounded-full border border-[#e5e5ea] bg-white text-[#6e6e73] hover:text-[#dc2626] hover:border-[#fecaca] inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-[12px] text-[#6e6e73] px-1 mt-2 leading-relaxed">
                  You can keep multiple UPI IDs (personal, business, or different bank handles) and switch or customize any of them when creating a new invoice.
                </p>
              </section>

              {editingUpiId === null && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={openAddUpi}
                    className="w-full h-12 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[15px] font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Plus className="size-4" />
                    Add UPI ID
                  </button>
                  <p className="text-center text-[12px] text-[#6e6e73]">
                    Creates an instant NPCI UPI QR scanner pre-filled with the exact INR invoice total.
                  </p>
                </div>
              )}

              {editingUpiId !== null && (
                <section className="space-y-3">
                  <div className="px-1">
                    <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                      {editingUpiId === "new" ? "New UPI Payment ID" : "Edit UPI Payment ID"}
                    </h2>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                    <div className="p-4 sm:px-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          UPI ID (VPA) <span className="text-[#dc2626]">*</span>
                        </label>
                        <Input
                          value={upiDraft.upiId}
                          onChange={(e) => setUpiDraft({ ...upiDraft, upiId: e.target.value.trim() })}
                          placeholder="yourname@okicici"
                          className={`${appleInputCls} font-mono`}
                        />
                        <p className="text-[12px] text-[#6e6e73]">
                          Works with GPay, PhonePe, Paytm, BHIM, CRED, and all UPI bank apps.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          UPI Payee / Account Name <span className="text-[#dc2626]">*</span>
                        </label>
                        <Input
                          value={upiDraft.payeeName}
                          onChange={(e) => setUpiDraft({ ...upiDraft, payeeName: e.target.value })}
                          placeholder="Name shown in UPI app"
                          className={appleInputCls}
                        />
                        <p className="text-[12px] text-[#6e6e73]">
                          Displayed inside the payer&apos;s UPI confirmation screen alongside the invoice amount.
                        </p>
                      </div>
                    </div>

                    <div className="p-4 sm:px-5 space-y-1.5">
                      <label className="text-[13px] font-medium text-[#1d1d1f] block">
                        UPI Remark / Label <span className="text-[#86868b] font-normal">(Optional)</span>
                      </label>
                      <Input
                        value={upiDraft.note || ""}
                        onChange={(e) => setUpiDraft({ ...upiDraft, note: e.target.value })}
                        placeholder="e.g. Primary HDFC UPI"
                        maxLength={60}
                        className={appleInputCls}
                      />
                      <p className="text-[12px] text-[#6e6e73]">
                        Internal label to tell your saved UPI IDs apart. Invoice QR notes always pre-fill with Campaign Name &amp; Invoice Number.
                      </p>
                    </div>

                    <label className="p-4 sm:px-5 flex items-start gap-3 cursor-pointer hover:bg-[#fafafc]">
                      <input
                        type="checkbox"
                        checked={Boolean(upiDraft.isDefault)}
                        onChange={(e) => setUpiDraft({ ...upiDraft, isDefault: e.target.checked })}
                        className="mt-1 size-4 accent-[#1d1d1f] rounded"
                      />
                      <div>
                        <p className="text-[14px] font-medium text-[#1d1d1f]">Set as Default UPI ID</p>
                        <p className="text-[12px] text-[#6e6e73]">
                          Automatically selected to generate the Scan-to-Pay UPI QR on new INR invoices.
                        </p>
                      </div>
                    </label>
                  </div>

                  {upiError && (
                    <div className="rounded-xl bg-[#fef2f2] border border-[#fecaca] px-4 py-3 text-[13px] text-[#dc2626]">
                      {upiError}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleSaveUpiDraft}
                      className="flex-1 h-11 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[14px] font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                      {editingUpiId === "new" ? "Save UPI ID" : "Update UPI ID"}
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => setEditingUpiId(null)}
                      className="sm:w-32 h-11 rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] text-[14px] font-medium hover:bg-[#f5f5f7] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </section>
              )}

              <BankPrivacyCallout />
              <FormSafetyPromise message="Your UPI IDs can only receive payments from scanning brands. Loomingo never stores UPI PINs or initiates debits." />
            </div>
          )}

          {/* TAB 3: DIGITAL SIGNATURE */}
          {activeTab === "signature" && (
            <div className="space-y-6">
              <section>
                <div className="flex items-center justify-between px-1 mb-2">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                    Authorized Signature
                  </h2>
                  {!isEditingSignature && (
                    <button
                      type="button"
                      onClick={() => setIsEditingSignature(true)}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1d1d1f] hover:text-[#4b4b50] hover:underline cursor-pointer"
                    >
                      <Edit3 className="size-3.5" /> Change Signature
                    </button>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-[#e5e5ea] shadow-[0_8px_24px_-16px_rgba(0,0,0,0.08)] p-5 sm:p-6 space-y-4">
                  <div
                    className={`flex items-center justify-center w-full h-44 border-2 border-dashed rounded-xl bg-[#fafafc] transition-colors ${
                      !isEditingSignature
                        ? "border-[#e5e5ea] opacity-80"
                        : "border-[#d2d2d7] hover:border-[#1d1d1f]"
                    }`}
                  >
                    {previewImage ? (
                      <div className="relative w-full h-full p-4 group flex items-center justify-center">
                        <img
                          src={previewImage}
                          alt="Signature Preview"
                          className="max-h-full max-w-full object-contain mix-blend-multiply"
                        />
                        {isEditingSignature && (
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewImage(null);
                              setValue("signatureUrl", "");
                            }}
                            className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#fef2f2] text-[#dc2626] text-[12px] font-medium hover:bg-[#fee2e2] cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ) : (
                      <label
                        className={`flex flex-col items-center justify-center w-full h-full px-4 text-center ${
                          isEditingSignature ? "cursor-pointer" : "cursor-not-allowed"
                        }`}
                      >
                        {isUploading ? (
                          <Loader2 className="size-8 text-[#1d1d1f] animate-spin mb-2" />
                        ) : (
                          <UploadCloud className="size-8 text-[#86868b] mb-2" />
                        )}
                        <p className="text-[14px] font-medium text-[#1d1d1f]">
                          <span className="underline decoration-[#d2d2d7] underline-offset-4">Upload signature image</span>
                        </p>
                        <p className="text-[12px] text-[#6e6e73] mt-1">
                          PNG with transparent background works best (max 5MB).
                        </p>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={handleImageUpload}
                          disabled={!isEditingSignature || isUploading}
                        />
                      </label>
                    )}
                  </div>

                  <p className="text-[12px] text-[#6e6e73] leading-relaxed">
                    Your digital signature is placed automatically above the signature line on every invoice PDF you preview or download.
                  </p>
                </div>
              </section>

              {isEditingSignature && (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={isSaving || isUploading}
                    onClick={handleSaveSignatureOnly}
                    className="w-full h-12 rounded-full bg-[#1d1d1f] hover:bg-[#333336] text-white text-[15px] font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                    {isSaving ? "Saving Signature..." : "Save Signature"}
                  </button>
                  <p className="text-center text-[12px] text-[#6e6e73]">
                    Saves the uploaded signature to your creator profile for future and existing invoice downloads.
                  </p>
                </div>
              )}

              <FormSafetyPromise message="Your signature image is stored securely for your invoices only and is never shared with external platforms." />
            </div>
          )}
        </div>
      </main>

      <BottomDock />
    </div>
  );
}
