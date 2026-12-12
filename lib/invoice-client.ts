"use client";

import type { User } from "firebase/auth";

const STORAGE_VERSION = "v1";

function storageKey(kind: "invoices" | "brands" | "creator_settings", userId: string): string {
  return `loomingo_${kind}_${STORAGE_VERSION}_${userId}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function readCachedInvoices(userId: string): any[] {
  return readJson<any[]>(storageKey("invoices", userId), []);
}

export function writeCachedInvoices(userId: string, invoices: any[]): void {
  writeJson(storageKey("invoices", userId), invoices);
}

export function readCachedBrands(userId: string): any[] {
  return readJson<any[]>(storageKey("brands", userId), []);
}

export function writeCachedBrands(userId: string, brands: any[]): void {
  writeJson(storageKey("brands", userId), brands);
}

export function readCachedCreatorSettings(userId: string): any | null {
  return readJson<any | null>(storageKey("creator_settings", userId), null);
}

export function writeCachedCreatorSettings(userId: string, settings: any): void {
  writeJson(storageKey("creator_settings", userId), settings);
}

export type PaymentMethod = {
  id: string;
  bankName: string;
  holderName: string;
  accountNumber: string;
  ifscCode: string;
  accountType: "Savings" | "Current";
  upiId?: string;
  isDefault?: boolean;
};

export type UpiPaymentAccount = {
  id: string;
  upiId: string;
  payeeName: string;
  note?: string;
  isDefault?: boolean;
};

export function extractPaymentMethods(creatorSettings: any): PaymentMethod[] {
  const payout = creatorSettings?.payoutDetails || {};
  const list = Array.isArray(payout.paymentMethods) ? payout.paymentMethods : [];
  if (list.length > 0) {
    return list.map((m: any, idx: number) => ({
      id: String(m?.id || `bank_${idx}`),
      bankName: String(m?.bankName || ""),
      holderName: String(m?.holderName || creatorSettings?.creatorName || ""),
      accountNumber: String(m?.accountNumber || ""),
      ifscCode: String(m?.ifscCode || ""),
      accountType: m?.accountType === "Current" ? "Current" : "Savings",
      upiId: String(m?.upiId || ""),
      isDefault: Boolean(m?.isDefault),
    }));
  }

  if (payout.bankName || payout.accountNumber || payout.ifscCode) {
    return [
      {
        id: "primary_bank",
        bankName: String(payout.bankName || ""),
        holderName: String(payout.holderName || creatorSettings?.creatorName || ""),
        accountNumber: String(payout.accountNumber || ""),
        ifscCode: String(payout.ifscCode || ""),
        accountType: payout.accountType === "Current" ? "Current" : "Savings",
        upiId: String(payout.upiId || ""),
        isDefault: true,
      },
    ];
  }
  return [];
}

export function extractUpiAccounts(creatorSettings: any): UpiPaymentAccount[] {
  const payout = creatorSettings?.payoutDetails || {};
  const fallbackName = String(
    creatorSettings?.creatorName || payout?.holderName || ""
  ).trim();
  const list = Array.isArray(payout.upiAccounts) ? payout.upiAccounts : [];
  if (list.length > 0) {
    return list
      .filter((u: any) => String(u?.upiId || "").trim().length > 0)
      .map((u: any, idx: number) => ({
        id: String(u?.id || `upi_${idx}`),
        upiId: String(u?.upiId || "").trim(),
        payeeName: String(u?.payeeName || fallbackName).trim(),
        note: String(u?.note || "").trim(),
        isDefault: Boolean(u?.isDefault),
      }));
  }

  // Legacy migration fallback: lift distinct UPI IDs from saved bank accounts / root payout
  const seen = new Set<string>();
  const legacy: UpiPaymentAccount[] = [];
  const methods = extractPaymentMethods(creatorSettings);
  for (const m of methods) {
    const idStr = String(m?.upiId || "").trim();
    if (idStr && !seen.has(idStr.toLowerCase())) {
      seen.add(idStr.toLowerCase());
      legacy.push({
        id: `legacy_upi_${legacy.length}`,
        upiId: idStr,
        payeeName: String(m?.holderName || fallbackName).trim(),
        note: "",
        isDefault: legacy.length === 0,
      });
    }
  }
  const topUpi = String(payout?.upiId || creatorSettings?.upiId || "").trim();
  if (topUpi && !seen.has(topUpi.toLowerCase())) {
    legacy.push({
      id: "legacy_upi_top",
      upiId: topUpi,
      payeeName: fallbackName,
      note: "",
      isDefault: legacy.length === 0,
    });
  }
  return legacy;
}

export function getDefaultPaymentMethod(creatorSettings: any): PaymentMethod | null {
  const methods = extractPaymentMethods(creatorSettings);
  return methods.find((m) => m.isDefault) || methods[0] || null;
}

export function getDefaultUpiAccount(creatorSettings: any): UpiPaymentAccount | null {
  const upis = extractUpiAccounts(creatorSettings);
  return upis.find((u) => u.isDefault) || upis[0] || null;
}

export function buildPayoutPayload(
  methods: PaymentMethod[],
  taxAndMeta: {
    pan?: string;
    gstin?: string;
    signatureUrl?: string;
    upiAccounts?: UpiPaymentAccount[];
  }
) {
  const normalized = methods.map((m, idx) => ({
    ...m,
    isDefault: methods.some((x) => x.isDefault) ? Boolean(m.isDefault) : idx === 0,
  }));
  const primary = normalized.find((m) => m.isDefault) || normalized[0];

  const rawUpis = Array.isArray(taxAndMeta.upiAccounts) ? taxAndMeta.upiAccounts : [];
  const normalizedUpis = rawUpis
    .filter((u) => String(u?.upiId || "").trim().length > 0)
    .map((u, idx, arr) => ({
      ...u,
      upiId: String(u.upiId).trim(),
      payeeName: String(u.payeeName || "").trim(),
      note: String(u.note || "").trim(),
      isDefault: arr.some((x) => x.isDefault) ? Boolean(u.isDefault) : idx === 0,
    }));
  const primaryUpi = normalizedUpis.find((u) => u.isDefault) || normalizedUpis[0];

  return {
    bankName: primary?.bankName || "",
    holderName: primary?.holderName || "",
    accountNumber: primary?.accountNumber || "",
    ifscCode: primary?.ifscCode || "",
    accountType: primary?.accountType || "Savings",
    upiId: primaryUpi?.upiId || primary?.upiId || "",
    pan: (taxAndMeta.pan || "").trim().toUpperCase(),
    gstin: (taxAndMeta.gstin || "").trim().toUpperCase(),
    signatureUrl: taxAndMeta.signatureUrl || "",
    paymentMethods: normalized,
    upiAccounts: normalizedUpis,
  };
}

export function maskAccountNumber(accountNumber?: string): string {
  const clean = String(accountNumber || "").trim();
  if (!clean) return "—";
  if (clean.length <= 4) return clean;
  return `•••• ${clean.slice(-4)}`;
}

export function buildNextInvoiceNumber(existingInvoices: any[], _igUserName?: string): string {
  let maxSeq = 0;
  for (const inv of existingInvoices) {
    const num = String(inv?.invoiceNumber || "");
    const match = num.match(/-(\d+)$/);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (!isNaN(parsed) && parsed > maxSeq) maxSeq = parsed;
    }
  }
  const nextSeq = Math.max(maxSeq + 1, existingInvoices.length + 1);
  return `LMNGO-${String(nextSeq).padStart(4, "0")}`;
}

export function compareInvoicesNewestFirst(a: any, b: any): number {
  const timeA = new Date(a?.createdAt || 0).getTime() || 0;
  const timeB = new Date(b?.createdAt || 0).getTime() || 0;
  if (timeB !== timeA) return timeB - timeA;
  return String(b?.invoiceNumber || "").localeCompare(String(a?.invoiceNumber || ""), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export function createLocalInvoiceRecord(
  userId: string,
  payload: any,
  existingInvoices: any[]
): any {
  const invoiceNumber = payload.invoiceNumber || buildNextInvoiceNumber(existingInvoices, payload.igUserName);
  const createdAt = new Date().toISOString();
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `local_${crypto.randomUUID()}`
      : `local_${Date.now()}`;

  return {
    id,
    userId,
    invoiceNumber,
    brandName: payload.brandName,
    campaignName: payload.campaignName || "",
    createdAt,
    templateId: payload.templateId,
    lineItems: payload.lineItems,
    upiPaymentUrl: payload.upiPaymentUrl || null,
    invoiceData: { ...payload, invoiceNumber },
    localOnly: true,
  };
}

export function mergeInvoicesLocalAndRemote(localList: any[], remoteList: any[]): any[] {
  const remoteNumbers = new Set(remoteList.map((r) => r?.invoiceNumber).filter(Boolean));
  const remoteIds = new Set(remoteList.map((r) => String(r?.id || "")).filter(Boolean));

  const unsyncedLocal = localList.filter((l) => {
    const isLocal = String(l?.id || "").startsWith("local_") || l?.localOnly;
    if (!isLocal) return false;
    return !remoteIds.has(String(l.id)) && !remoteNumbers.has(l.invoiceNumber);
  });

  return [...unsyncedLocal, ...remoteList].sort(compareInvoicesNewestFirst);
}

export async function invoiceApiFetch<T = any>(
  user: User,
  path: string,
  options: RequestInit = {},
  timeoutMs: number = 10000
): Promise<T> {
  const token = await user.getIdToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  headers.set("ngrok-skip-browser-warning", "true");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const res = await fetch(`/api/v1/invoice-app${path}`, {
      ...options,
      cache: "no-store",
      headers,
      signal: controller.signal,
    });
    if (!res.ok) {
      let message = `Request failed (${res.status})`;
      try {
        const errBody = await res.json();
        message = errBody.message || errBody.error || message;
      } catch {
        // Ignore non-JSON error body
      }
      throw new Error(message);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
