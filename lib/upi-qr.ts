"use client";

import QRCode from "qrcode";

const UPI_VPA_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/;
const qrDataUrlCache = new Map<string, string>();
const qrSvgMatrixCache = new Map<string, { size: number; path: string }>();

export function isValidUpiId(upiId?: string): boolean {
  const trimmed = String(upiId || "").trim();
  return UPI_VPA_REGEX.test(trimmed);
}

/**
 * Synchronously generates an SVG path + viewBox dimension for an NPCI UPI QR matrix.
 * Synchronous generation prevents blank QR frames in offscreen html-to-image PDF exports.
 */
export function getUpiQrSvgMatrix(
  upiUri: string
): { size: number; path: string } | null {
  const clean = String(upiUri || "").trim();
  if (!clean) return null;
  const cached = qrSvgMatrixCache.get(clean);
  if (cached) return cached;

  try {
    const qr = QRCode.create(clean, { errorCorrectionLevel: "M" });
    const moduleCount = qr.modules.size;
    const margin = 2;
    const size = moduleCount + margin * 2;
    const cmds: string[] = [];

    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (qr.modules.get(row, col)) {
          cmds.push(`M${col + margin} ${row + margin}h1v1h-1z`);
        }
      }
    }

    const result = { size, path: cmds.join("") };
    qrSvgMatrixCache.set(clean, result);
    return result;
  } catch {
    return null;
  }
}

/**
 * Builds the default UPI payment note (`tn`) pre-filled strictly with
 * Campaign Name and Invoice Number so payers & bank statements reconcile cleanly.
 */
export function buildDefaultInvoiceUpiNote(input: {
  campaignName?: string;
  invoiceNumber?: string;
  savedRemark?: string;
}): string {
  const campaign = String(input.campaignName || "").trim();
  const invNo = String(input.invoiceNumber || "").trim();

  if (campaign && invNo) {
    if (campaign.toLowerCase().includes(invNo.toLowerCase())) {
      return campaign.slice(0, 50);
    }
    const maxCampaignLen = Math.max(12, 50 - invNo.length - 3);
    const shortCampaign =
      campaign.length > maxCampaignLen
        ? `${campaign.slice(0, maxCampaignLen - 1).trim()}...`
        : campaign;
    return `${shortCampaign} - ${invNo}`.slice(0, 50);
  }

  if (campaign) return campaign.slice(0, 50);
  if (invNo) return `Invoice ${invNo}`.slice(0, 50);
  return "Invoice Payment";
}

/**
 * Constructs an NPCI-compliant `upi://pay?...` deep-link URI.
 * Uses encodeURIComponent (%20 spaces) so all UPI apps parse pn & tn reliably.
 */
export function buildUpiPaymentUri(input: {
  upiId?: string;
  payeeName?: string;
  amount?: number | string | null;
  currency?: string;
  note?: string;
  invoiceNumber?: string;
}): string | null {
  const pa = String(input.upiId || "").trim();
  if (!pa || !pa.includes("@")) return null;

  const pn = String(input.payeeName || "").trim() || "Creator";
  const currency = String(input.currency || "INR").toUpperCase();
  const numericAmount = Number(input.amount);
  const hasAmount =
    currency === "INR" && Number.isFinite(numericAmount) && numericAmount > 0;
  const am = hasAmount ? numericAmount.toFixed(2) : null;

  const note = String(input.note || "").trim();
  const invNo = String(input.invoiceNumber || "").trim();
  const tr = invNo.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 35);

  const queryParts: string[] = [
    `pa=${encodeURIComponent(pa)}`,
    `pn=${encodeURIComponent(pn)}`,
  ];
  if (am) {
    queryParts.push(`am=${encodeURIComponent(am)}`);
  }
  queryParts.push("cu=INR");
  if (note) {
    queryParts.push(`tn=${encodeURIComponent(note.slice(0, 80))}`);
  }
  if (tr) {
    queryParts.push(`tr=${encodeURIComponent(tr)}`);
  }

  return `upi://pay?${queryParts.join("&")}`;
}

export async function generateUpiQrDataUrl(upiUri: string): Promise<string> {
  const clean = String(upiUri || "").trim();
  if (!clean) return "";
  const cached = qrDataUrlCache.get(clean);
  if (cached) return cached;

  const dataUrl = await QRCode.toDataURL(clean, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 240,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
  });
  qrDataUrlCache.set(clean, dataUrl);
  return dataUrl;
}

export function resolveInvoiceUpiDetails(
  invoiceData: any,
  lineItems: any[],
  creatorSettings: any
): {
  upiId: string;
  payeeName: string;
  note: string;
  upiPaymentUrl: string | null;
} {
  const pd = invoiceData?.paymentDetails || {};
  const csPayout = creatorSettings?.payoutDetails || {};

  // Respect explicit opt-out on saved invoice
  if (pd.includeUpiQr === false) {
    return { upiId: "", payeeName: "", note: "", upiPaymentUrl: null };
  }

  const storedUrl = String(
    invoiceData?.upiPaymentUrl || pd?.upiPaymentUrl || ""
  ).trim();
  const csDefaultUpi = Array.isArray(csPayout?.upiAccounts)
    ? csPayout.upiAccounts.find((u: any) => u?.isDefault) || csPayout.upiAccounts[0]
    : null;
  const upiId = String(
    pd?.upiId || csDefaultUpi?.upiId || csPayout?.upiId || ""
  ).trim();
  const payeeName = String(
    pd?.upiPayeeName ||
      csDefaultUpi?.payeeName ||
      pd?.holderName ||
      creatorSettings?.creatorName ||
      csPayout?.holderName ||
      ""
  ).trim();
  const note = String(pd?.upiNote || "").trim();

  if (storedUrl && storedUrl.toLowerCase().startsWith("upi://pay?")) {
    let resolvedUpiId = upiId;
    let resolvedPayee = payeeName;
    let resolvedNote = note;
    try {
      const qs = storedUrl.slice(storedUrl.indexOf("?") + 1);
      const params = new URLSearchParams(qs);
      if (!resolvedUpiId) resolvedUpiId = params.get("pa") || "";
      if (!resolvedPayee) resolvedPayee = params.get("pn") || "";
      if (!resolvedNote) resolvedNote = params.get("tn") || "";
    } catch {
      // ignore malformed URL fallback
    }
    return {
      upiId: resolvedUpiId,
      payeeName: resolvedPayee,
      note: resolvedNote,
      upiPaymentUrl: storedUrl,
    };
  }

  if (upiId && upiId.includes("@")) {
    const total = Array.isArray(lineItems)
      ? lineItems.reduce(
          (sum, item) => sum + Number(item?.price || 0) * Number(item?.quantity || 1),
          0
        )
      : 0;
    const computedNote =
      note ||
      buildDefaultInvoiceUpiNote({
        campaignName: invoiceData?.campaignName,
        invoiceNumber: invoiceData?.invoiceNumber,
      });
    const uri = buildUpiPaymentUri({
      upiId,
      payeeName,
      amount: total,
      currency: invoiceData?.currency || "INR",
      note: computedNote,
      invoiceNumber: invoiceData?.invoiceNumber,
    });
    return { upiId, payeeName, note: computedNote, upiPaymentUrl: uri };
  }

  return { upiId: "", payeeName: "", note: "", upiPaymentUrl: null };
}
