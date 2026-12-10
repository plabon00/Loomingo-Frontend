"use client";

import { Lock, ShieldCheck } from "lucide-react";

/**
 * Apple iPhone Settings-style bulleted privacy & security callout for bank / payout forms.
 */
export function BankPrivacyCallout({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-2xl bg-white border border-[#e5e5ea] p-4 sm:p-5 space-y-3 ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="size-8 rounded-xl bg-[#0066cc]/10 text-[#0066cc] flex items-center justify-center shrink-0">
          <ShieldCheck className="size-4" />
        </span>
        <div>
          <h3 className="text-[14px] font-semibold text-[#1d1d1f]">
            Bank &amp; Payout Privacy Guarantee
          </h3>
          <p className="text-[12px] text-[#6e6e73]">
            Why we ask for these details and how your account stays protected
          </p>
        </div>
      </div>

      <ul className="space-y-2.5 text-[12px] text-[#4b4b50] leading-relaxed pl-1">
        <li className="flex items-start gap-2.5">
          <span className="size-1.5 rounded-full bg-[#0066cc] mt-1.5 shrink-0" />
          <span>
            <strong className="font-medium text-[#1d1d1f]">
              Never sold or shared:
            </strong>{" "}
            We never sell, rent, or hand over your bank or tax details to third-party platforms, brokers, or advertisers.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <span className="size-1.5 rounded-full bg-[#34c759] mt-1.5 shrink-0" />
          <span>
            <strong className="font-medium text-[#1d1d1f]">
              Receive-only details:
            </strong>{" "}
            Your Bank Name, Account Number, IFSC, and UPI ID can only be used to{" "}
            <strong className="font-medium text-[#1d1d1f]">send money to you</strong>{" "}
            — nobody can ever withdraw or take money from your account using these details.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <span className="size-1.5 rounded-full bg-[#1d1d1f] mt-1.5 shrink-0" />
          <span>
            <strong className="font-medium text-[#1d1d1f]">
              Private &amp; secured database:
            </strong>{" "}
            No external party has access to our database; only your authenticated session can read or manage your payout records.
          </span>
        </li>
      </ul>
    </div>
  );
}

/**
 * Compact Apple-style data protection promise displayed at the bottom of user input forms.
 */
export function FormSafetyPromise({
  message = "Your information is encrypted, never sold to third parties, and used strictly for your Loomingo workspace.",
  className = "",
}: {
  message?: string;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl bg-white/80 border border-[#e5e5ea] px-3.5 py-2.5 flex items-start gap-2.5 ${className}`}
    >
      <Lock className="size-3.5 text-[#34c759] shrink-0 mt-0.5" />
      <p className="text-[11px] sm:text-[12px] text-[#6e6e73] leading-relaxed">
        <strong className="font-medium text-[#1d1d1f]">Privacy Promise:</strong>{" "}
        {message}
      </p>
    </div>
  );
}
