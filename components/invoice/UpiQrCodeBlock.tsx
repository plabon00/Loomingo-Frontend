"use client";

import React from "react";
import { getUpiQrSvgMatrix } from "@/lib/upi-qr";

interface UpiQrCodeBlockProps {
  upiPaymentUrl?: string | null;
  upiId?: string;
  size?: number;
  className?: string;
}

/**
 * Generates and renders a crisp monochrome black-and-white NPCI UPI QR code
 * locally in the browser (zero server load) with "Scan to pay on UPI" underneath.
 */
export function UpiQrCodeBlock({
  upiPaymentUrl,
  upiId,
  size = 108,
  className = "",
}: UpiQrCodeBlockProps) {
  if (!upiPaymentUrl) return null;
  const matrix = getUpiQrSvgMatrix(upiPaymentUrl);
  if (!matrix) return null;

  return (
    <div
      className={`inline-flex flex-col items-center text-center ${className}`}
      style={{
        padding: "8px 10px",
        borderRadius: "10px",
        backgroundColor: "#ffffff",
        border: "1px solid #d4d4d8",
      }}
    >
      <div
        className="bg-white p-1"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width={size - 8}
          height={size - 8}
          viewBox={`0 0 ${matrix.size} ${matrix.size}`}
          shapeRendering="crispEdges"
          aria-label="Scan to pay on UPI QR code"
        >
          <rect width={matrix.size} height={matrix.size} fill="#ffffff" />
          <path d={matrix.path} fill="#000000" />
        </svg>
      </div>
      <div
        className="mt-1.5 font-semibold tracking-tight leading-tight"
        style={{
          fontSize: "10.5px",
          color: "#000000",
        }}
      >
        Scan to pay on UPI
      </div>
      {upiId ? (
        <div
          className="mt-0.5 leading-tight truncate"
          style={{
            fontSize: "8.5px",
            maxWidth: `${Math.max(size + 22, 118)}px`,
            color: "#52525b",
          }}
        >
          {upiId}
        </div>
      ) : null}
    </div>
  );
}
