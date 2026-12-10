"use client";

import { useState, useEffect } from "react";
import { X, Lightbulb, Loader2, Send } from "lucide-react";
import { auth } from "@/lib/firebase";
import { FormSafetyPromise } from "@/components/ui/privacy-promise";

const appleInputCls =
  "w-full h-10 px-3.5 rounded-xl border border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0066cc] focus:ring-2 focus:ring-[#0066cc]/15 transition-all";

export function SuggestUsModal({
  isOpen,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [featureName, setFeatureName] = useState("");
  const [featureDescription, setFeatureDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto-fill user data when the modal opens
  useEffect(() => {
    if (isOpen && auth.currentUser) {
      setName(auth.currentUser.displayName || "Creator");
      setEmail(auth.currentUser.email || "");
    } else if (!isOpen) {
      setContactNumber("");
      setFeatureName("");
      setFeatureDescription("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const GAS_URL =
        "https://script.google.com/macros/s/AKfycbzS-D4-rNh-tpzfaIJ9qcNhq03iU-CTfd2BrCsRnpUb63WeX1w-EjVlIN-1XFUtfCNl/exec";

      await fetch(GAS_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify({
          name,
          contactNumber,
          email,
          featureName,
          featureDescription,
        }),
      });

      onSuccess("Suggestion sent successfully! Thank you. ✨");
      onClose();
    } catch (error) {
      console.error("Submission failed", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="font-apple fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
      onClick={handleBackdropClick}
    >
      <div
        className="bg-[#f5f5f7] text-[#1d1d1f] sm:border sm:border-[#e5e5ea] shadow-2xl rounded-t-3xl sm:rounded-3xl relative w-full sm:max-w-lg flex flex-col max-h-[90dvh] overflow-hidden animate-in slide-in-from-bottom-4 sm:zoom-in-95 fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Apple Modal Header */}
        <div className="bg-white/95 backdrop-blur-md px-5 py-4 border-b border-[#e5e5ea] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="size-9 rounded-xl bg-amber-500/12 text-amber-600 flex items-center justify-center shrink-0">
              <Lightbulb className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[18px] font-semibold tracking-tight text-[#1d1d1f] truncate">
                Suggest a Feature
              </h2>
              <p className="text-[12px] text-[#6e6e73] truncate">
                Share an idea or improvement you want in Loomingo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close suggestion form"
            className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Grouped Apple Settings Form */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto custom-scrollbar flex flex-col"
        >
          <div className="p-4 sm:p-5 space-y-5 flex-1">
            {/* Group 1: Contact Information */}
            <section>
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                Your Details
              </h3>
              <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-medium text-[#1d1d1f] block">
                      Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      readOnly
                      className="w-full h-10 px-3.5 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] text-[14px] text-[#6e6e73] outline-none cursor-not-allowed"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-medium text-[#1d1d1f] block">
                      Phone <span className="text-[#86868b] font-normal">(Optional)</span>
                    </label>
                    <input
                      type="tel"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="+91 98765 43210"
                      className={appleInputCls}
                    />
                  </div>
                </div>

                <div className="p-4 space-y-1.5">
                  <label className="text-[13px] font-medium text-[#1d1d1f] block">
                    Email Address <span className="text-[#dc2626]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={appleInputCls}
                  />
                  <p className="text-[12px] text-[#6e6e73]">
                    Used only if our product team wants to follow up or let you know when this launches.
                  </p>
                </div>
              </div>
            </section>

            {/* Group 2: Feature Idea */}
            <section>
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                Feature Idea
              </h3>
              <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                <div className="p-4 space-y-1.5">
                  <label className="text-[13px] font-medium text-[#1d1d1f] block">
                    Feature Title <span className="text-[#dc2626]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={featureName}
                    onChange={(e) => setFeatureName(e.target.value)}
                    placeholder="e.g., Auto-reply to Story Mentions"
                    className={appleInputCls}
                  />
                  <p className="text-[12px] text-[#6e6e73]">
                    Give your suggestion a clear, short name.
                  </p>
                </div>

                <div className="p-4 space-y-1.5">
                  <label className="text-[13px] font-medium text-[#1d1d1f] block">
                    How Should It Work? <span className="text-[#dc2626]">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={featureDescription}
                    onChange={(e) => setFeatureDescription(e.target.value)}
                    placeholder="Describe the workflow or problem this feature would solve for you..."
                    className="w-full rounded-xl border border-[#d2d2d7] bg-white p-3.5 text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0066cc] focus:ring-2 focus:ring-[#0066cc]/15 transition-all resize-y min-h-[100px]"
                  />
                  <p className="text-[12px] text-[#6e6e73]">
                    Tell us the exact steps or pain point so we can build it right.
                  </p>
                </div>
              </div>
            </section>

            <FormSafetyPromise message="Your contact details and feedback are kept strictly confidential and never sold or shared with third parties." />
          </div>

          {/* Sticky Footer */}
          <div className="bg-white/95 backdrop-blur-md px-5 py-4 border-t border-[#e5e5ea] flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-10 rounded-full text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 h-10 rounded-full bg-[#0066cc] hover:bg-[#0077ed] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-55 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="size-3.5" />
                  <span>Send Suggestion</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
