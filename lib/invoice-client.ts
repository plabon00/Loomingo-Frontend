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

export function createLocalInvoiceRecord(
  userId: string,
  payload: any,
  existingInvoices: any[]
): any {
  const invoiceNumber = payload.invoiceNumber || buildNextInvoiceNumber(existingInvoices, payload.igUserName);
  const createdAt = payload.liveDate
    ? new Date(payload.liveDate).toISOString()
    : new Date().toISOString();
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

  return [...unsyncedLocal, ...remoteList];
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
