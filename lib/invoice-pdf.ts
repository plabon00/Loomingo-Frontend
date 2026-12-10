"use client";

import React from "react";
import { createRoot } from "react-dom/client";
import { A4_HEIGHT, A4_WIDTH } from "@/components/invoice/ScaledInvoicePreview";
import { InvoiceHtmlPreview } from "@/components/invoice/InvoiceHtmlPreview";

export type BrowserPdfInput = {
  invoiceData: any;
  lineItems: any[];
  creatorSettings: any;
  fileName?: string;
};

async function inlineExternalImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll("img"));
  await Promise.all(
    images.map(async (img) => {
      const src = img.getAttribute("src");
      if (!src || src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("/")) {
        return;
      }
      try {
        const res = await fetch(src, { mode: "cors" });
        if (!res.ok) throw new Error("Failed image fetch");
        const blob = await res.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ""));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        if (dataUrl) {
          img.setAttribute("src", dataUrl);
        }
      } catch {
        // Prevent canvas tainting if an external image host blocks CORS.
        img.removeAttribute("src");
        img.style.visibility = "hidden";
      }
    })
  );
}

async function waitForLayoutSettled(container: HTMLElement): Promise<void> {
  if (typeof document !== "undefined" && "fonts" in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font-loading errors; fallback system fonts render immediately.
    }
  }
  const images = Array.from(container.querySelectorAll("img")).filter((i) => i.getAttribute("src"));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) return resolve();
          const done = () => resolve();
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
          setTimeout(done, 1500);
        })
    )
  );
  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Generates an A4 PDF completely inside the user's browser from the HTML template,
 * eliminating server-side Chromium cold starts.
 */
export async function generateInvoicePdfBlob({
  invoiceData,
  lineItems,
  creatorSettings,
}: BrowserPdfInput): Promise<Blob> {
  const [{ toJpeg }, { jsPDF }] = await Promise.all([
    import("html-to-image"),
    import("jspdf"),
  ]);

  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-100000px";
  host.style.top = "0";
  host.style.width = `${A4_WIDTH}px`;
  host.style.height = `${A4_HEIGHT}px`;
  host.style.overflow = "hidden";
  host.style.background = "#ffffff";
  host.style.pointerEvents = "none";
  host.style.zIndex = "-1";
  document.body.appendChild(host);

  const root = createRoot(host);

  try {
    root.render(
      React.createElement(
        "div",
        { style: { width: A4_WIDTH, height: A4_HEIGHT, backgroundColor: "#ffffff" } },
        React.createElement(InvoiceHtmlPreview, {
          invoiceData,
          lineItems,
          creatorSettings,
        })
      )
    );

    await new Promise<void>((resolve) => setTimeout(resolve, 40));
    await inlineExternalImages(host);
    await waitForLayoutSettled(host);

    const target = (host.firstElementChild as HTMLElement) || host;
    const dataUrl = await toJpeg(target, {
      width: A4_WIDTH,
      height: A4_HEIGHT,
      pixelRatio: 2.2,
      quality: 0.96,
      backgroundColor: "#ffffff",
      cacheBust: true,
    });

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });
    pdf.addImage(dataUrl, "JPEG", 0, 0, 210, 297, undefined, "FAST");
    return pdf.output("blob");
  } finally {
    root.unmount();
    host.remove();
  }
}

export async function downloadInvoicePdfInBrowser(input: BrowserPdfInput): Promise<void> {
  const blob = await generateInvoicePdfBlob(input);
  const safeName = (input.fileName || input.invoiceData?.invoiceNumber || `Invoice_${Date.now()}`)
    .replace(/[^a-zA-Z0-9._-]+/g, "_");
  triggerBlobDownload(blob, `${safeName}.pdf`);
}
