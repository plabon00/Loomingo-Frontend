import { useRef, useState, useEffect } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Film,
  Trash2,
  Heart,
  MessageCircle,
  ExternalLink,
  Plus,
  Lock,
  CopyPlus,
  Upload,
  Eye,
  Loader2,
  Globe,
  Zap,
  Check,
  History,
  UserPlus,
  RefreshCw,
  Pencil,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormData, COMMENT_REPLY_TEMPLATES, pickNextCommentTemplate } from "../types";
import { FormSafetyPromise } from "@/components/ui/privacy-promise";
import {
  ShopCollectionPickerModal,
  ShopPickerSelection,
} from "./ShopCollectionPickerModal";

type ShopPickerTarget =
  | { mode: "final_append" }
  | { mode: "final_button"; index: number }
  | { mode: "carousel_button"; elemIndex: number; buttonIndex: number }
  | null;

// Apple Settings inputs & controls
const appleInputCls =
  "w-full h-10 px-3.5 text-[14px] bg-white border border-[#d2d2d7] rounded-xl text-[#1d1d1f] placeholder:text-[#86868b] focus-visible:border-[#0066cc] focus-visible:ring-2 focus-visible:ring-[#0066cc]/15 focus-visible:outline-none transition-all shadow-none";

const appleButtonInputCls =
  "w-full h-10 pl-3.5 pr-9 text-[14px] font-medium bg-[#0066cc]/[0.03] border-[1.5px] border-dotted border-[#0066cc]/60 rounded-xl text-[#0066cc] placeholder:text-[#86868b] placeholder:font-normal text-center focus:bg-white focus-visible:border-[#0066cc] focus-visible:ring-2 focus-visible:ring-[#0066cc]/15 focus-visible:outline-none transition-all shadow-none";

const appleTextAreaCls =
  "w-full text-[14px] border border-[#d2d2d7] rounded-xl p-3.5 bg-white text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0066cc] focus:ring-2 focus:ring-[#0066cc]/15 outline-none min-h-[86px] transition-all resize-y";

function getMediaKindLabel(media: any): "Reel" | "Post" | "Universal" {
  if (!media) return "Post";
  const mType = String(media.mediaType || media.media_type || "").toUpperCase();
  const pType = String(media.mediaProductType || media.media_product_type || "").toUpperCase();
  if (mType === "GLOBAL" || String(media.id || "").startsWith("UNIVERSAL_")) {
    return "Universal";
  }
  if (pType === "REELS" || mType === "VIDEO" || mType === "REEL") {
    return "Reel";
  }
  return "Post";
}

function getSafePermalink(media: any): string | null {
  const url = typeof media?.permalink === "string" ? media.permalink.trim() : "";
  if (url.startsWith("https://") || url.startsWith("http://")) {
    return url;
  }
  return null;
}

function IosSwitch({
  checked,
  onToggle,
  ariaLabel,
}: {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onToggle}
      className={`w-[46px] h-[28px] rounded-full transition-colors duration-200 relative shrink-0 cursor-pointer ${
        checked ? "bg-[#34c759]" : "bg-[#e5e5ea]"
      }`}
    >
      <span
        className={`size-[24px] bg-white rounded-full absolute top-[2px] left-[2px] shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-transform duration-200 ${
          checked ? "translate-x-[18px]" : "translate-x-0"
        }`}
      />
    </button>
  );
}

interface CreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  modalStep: number;
  setModalStep: React.Dispatch<React.SetStateAction<number>>;
  isEditing: boolean;
  isSubmitting: boolean;
  availableMedia: any[];
  isLoadingMedia: boolean;
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  handleSelectMedia: (id: string) => void;
  selectedMediaData: any;
  setIsPreviewOpen: (isOpen: boolean) => void;
  handleSubmit: () => void;
}

export function CreationModal({
  isOpen,
  onClose,
  modalStep,
  setModalStep,
  isEditing,
  isSubmitting,
  availableMedia,
  isLoadingMedia,
  formData,
  setFormData,
  handleSelectMedia,
  selectedMediaData,
  setIsPreviewOpen,
  handleSubmit,
}: CreationModalProps) {
  const repliesContainerRef = useRef<HTMLDivElement>(null);
  const [mediaFilter, setMediaFilter] = useState<"all" | "POST" | "REEL">("all");
  const [shopPickerTarget, setShopPickerTarget] = useState<ShopPickerTarget>(null);

  useEffect(() => {
    if (isOpen && modalStep === 0) {
      setMediaFilter("all");
    }
    if (!isOpen) {
      setShopPickerTarget(null);
    }
  }, [isOpen, modalStep]);

  const handleShopSelection = (selection: ShopPickerSelection) => {
    if (!shopPickerTarget) return;

    if (shopPickerTarget.mode === "final_append") {
      setFormData((prev) => {
        if (prev.finalGoalMessage.buttons.length >= 3) return prev;
        return {
          ...prev,
          finalGoalMessage: {
            ...prev.finalGoalMessage,
            buttons: [
              ...prev.finalGoalMessage.buttons,
              { text: selection.label, url: selection.url },
            ],
          },
        };
      });
      return;
    }

    if (shopPickerTarget.mode === "final_button") {
      const idx = shopPickerTarget.index;
      setFormData((prev) => {
        const updated = [...prev.finalGoalMessage.buttons];
        const current = updated[idx];
        if (!current) return prev;
        const currentLabel = (current.text || "").trim();
        const shouldAutoTitle =
          !currentLabel ||
          currentLabel === "Download Guide" ||
          currentLabel === "Open Link" ||
          currentLabel === "New Link";
        updated[idx] = {
          ...current,
          url: selection.url,
          text: shouldAutoTitle ? selection.label : current.text,
        };
        return {
          ...prev,
          finalGoalMessage: { ...prev.finalGoalMessage, buttons: updated },
        };
      });
      return;
    }

    if (shopPickerTarget.mode === "carousel_button") {
      const { elemIndex, buttonIndex } = shopPickerTarget;
      setFormData((prev) => ({
        ...prev,
        elements: prev.elements.map((el, ei) => {
          if (ei !== elemIndex) return el;
          return {
            ...el,
            buttons: el.buttons.map((b, bi) => {
              if (bi !== buttonIndex) return b;
              const currentLabel = (b.title || "").trim();
              const shouldAutoTitle =
                !currentLabel ||
                currentLabel === "Visit Link" ||
                currentLabel === "Button";
              return {
                ...b,
                url: selection.url,
                title: shouldAutoTitle ? selection.label : b.title,
              };
            }),
          };
        }),
      }));
    }
  };

  useGSAP(() => {
    if (formData.replyPublicly && repliesContainerRef.current) {
      gsap.fromTo(
        ".gsap-reply-item",
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.28, stagger: 0.06, ease: "power2.out" }
      );
    }
  }, [formData.replyPublicly, formData.commentReplies.length]);

  if (!isOpen) return null;

  const commitKeywordInput = () => {
    const newKeyword = formData.keywordInput.trim().toLowerCase();
    if (!newKeyword) return false;
    if (!formData.triggerKeywords.includes(newKeyword)) {
      setFormData((prev) => ({
        ...prev,
        triggerKeywords: [...prev.triggerKeywords, newKeyword],
        keywordInput: "",
      }));
    } else {
      setFormData((prev) => ({ ...prev, keywordInput: "" }));
    }
    return true;
  };

  const handleAddKeyword = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitKeywordInput();
    }
  };

  const isStep1MissingKeywords =
    modalStep === 1 &&
    !formData.isTriggerless &&
    formData.triggerKeywords.length === 0 &&
    formData.keywordInput.trim().length === 0;

  const removeKeyword = (kwToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      triggerKeywords: prev.triggerKeywords.filter((kw) => kw !== kwToRemove),
    }));
  };

  const handleImageSelect =
    (elemId: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        alert("Image must be less than 5MB.");
        return;
      }
      setFormData((prev) => ({
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === elemId
            ? { ...el, imageFile: file, imageUrl: URL.createObjectURL(file) }
            : el
        ),
      }));
    };

  const addFinalButton = () => {
    if (formData.finalGoalMessage.buttons.length < 3) {
      setFormData((prev) => ({
        ...prev,
        finalGoalMessage: {
          ...prev.finalGoalMessage,
          buttons: [
            ...prev.finalGoalMessage.buttons,
            { text: "New Link", url: "" },
          ],
        },
      }));
    }
  };

  const updateFinalButton = (
    index: number,
    field: "text" | "url",
    value: string
  ) => {
    setFormData((prev) => {
      const newButtons = [...prev.finalGoalMessage.buttons];
      newButtons[index] = { ...newButtons[index], [field]: value };
      return {
        ...prev,
        finalGoalMessage: { ...prev.finalGoalMessage, buttons: newButtons },
      };
    });
  };

  const removeFinalButton = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      finalGoalMessage: {
        ...prev.finalGoalMessage,
        buttons: prev.finalGoalMessage.buttons.filter((_, i) => i !== index),
      },
    }));
  };

  const selectedMediaKind = getMediaKindLabel(selectedMediaData);
  const selectedMediaPermalink = getSafePermalink(selectedMediaData);
  const isUniversalSelected =
    formData.mediaId === "GLOBAL" ||
    String(formData.mediaId || "").startsWith("UNIVERSAL_") ||
    selectedMediaKind === "Universal";

  return (
    <>
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        onPointerDownOutside={(e) => {
          if ((e.target as HTMLElement)?.closest?.('[data-preview-modal="true"]')) {
            e.preventDefault();
          }
        }}
        onFocusOutside={(e) => {
          if ((e.target as HTMLElement)?.closest?.('[data-preview-modal="true"]')) {
            e.preventDefault();
          }
        }}
        className="font-apple w-[96%] max-w-[520px] p-0 border border-[#e5e5ea] bg-[#f5f5f7] rounded-3xl overflow-hidden flex flex-col h-[90dvh] md:h-auto md:max-h-[88vh] shadow-2xl [&>button:last-child]:hidden outline-none gap-0"
      >
        <DialogTitle className="sr-only">Automation Setup</DialogTitle>

        {/* Sticky Apple Settings Header */}
        <div className="bg-white/95 backdrop-blur-md px-5 pt-4 pb-3.5 border-b border-[#e5e5ea] shrink-0">
          <div className="flex items-center justify-between gap-2">
            {modalStep > 0 && !isEditing ? (
              <button
                type="button"
                onClick={() => setModalStep((s) => s - 1)}
                className="inline-flex items-center gap-0.5 text-[14px] font-medium text-[#0066cc] hover:underline cursor-pointer shrink-0 -ml-1 px-1 py-1"
                disabled={isSubmitting}
              >
                <ChevronLeft className="size-4" />
                <span>{modalStep === 1 ? "Posts" : "Back"}</span>
              </button>
            ) : (
              <div className="w-12" />
            )}

            <div className="text-center min-w-0">
              <h3 className="font-semibold text-[17px] text-[#1d1d1f] tracking-tight truncate">
                {modalStep === 0
                  ? "Select Post or Reel"
                  : isEditing
                    ? "Edit Automation"
                    : "New Automation"}
              </h3>
              <p className="text-[12px] text-[#6e6e73] mt-0.5">
                {modalStep === 0
                  ? "Pick which Instagram content triggers DMs"
                  : `Step ${modalStep} of 3 · ${
                      modalStep === 1
                        ? "Triggers & Reply"
                        : modalStep === 2
                          ? "Opening DM & Follow"
                          : "Final Delivery"
                    }`}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close automation modal"
              className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              disabled={isSubmitting}
            >
              <X className="size-4" />
            </button>
          </div>

          {/* iOS Segmented Control for Steps 1–3 */}
          {modalStep > 0 && (
            <div className="mt-3.5 bg-[#e5e5ea]/85 p-1 rounded-xl grid grid-cols-3 gap-1">
              {(
                [
                  { step: 1, label: "1. Triggers" },
                  { step: 2, label: "2. Opening" },
                  { step: 3, label: "3. Delivery" },
                ] as const
              ).map(({ step, label }) => {
                const active = modalStep === step;
                const canJump =
                  isEditing ||
                  step <= modalStep ||
                  (modalStep === 1 && !isStep1MissingKeywords && step === 2);
                return (
                  <button
                    key={step}
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      if (modalStep === 1 && step > 1 && formData.keywordInput.trim()) {
                        commitKeywordInput();
                      }
                      if (canJump) setModalStep(step);
                    }}
                    className={`py-1.5 px-2 rounded-[9px] text-[12px] font-medium transition-all truncate ${
                      active
                        ? "bg-white text-[#1d1d1f] shadow-[0_1px_2px_rgba(0,0,0,0.08)] cursor-pointer"
                        : canJump
                          ? "text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
                          : "text-[#8e8e93] cursor-not-allowed"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Apple Settings Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-5 space-y-5 bg-[#f5f5f7] custom-scrollbar">
          {/* SCREEN 0: Select Post / Reel (Apple Design Language) */}
          {modalStep === 0 && (() => {
            const postsCount = availableMedia.filter((m) => getMediaKindLabel(m) === "Post").length;
            const reelsCount = availableMedia.filter((m) => getMediaKindLabel(m) === "Reel").length;
            const visibleMedia = availableMedia.filter((m) => {
              if (mediaFilter === "all") return true;
              const kind = getMediaKindLabel(m);
              return mediaFilter === "REEL" ? kind === "Reel" : kind === "Post";
            });

            return (
              <div className="space-y-5">
                {/* Section 1: Universal Rule — Visual Card Explaining Account-Wide Coverage */}
                <section>
                  <div className="flex items-center justify-between px-1 mb-2">
                    <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                      Account-Wide Fallback
                    </h4>
                    <span className="text-[11px] font-medium text-[#0066cc]">
                      All Posts &amp; Reels
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectMedia("GLOBAL")}
                    className={`w-full text-left bg-white rounded-2xl border p-3.5 sm:p-4 transition-all cursor-pointer group ${
                      formData.mediaId === "GLOBAL"
                        ? "border-[#0066cc] ring-2 ring-[#0066cc]/20 shadow-sm"
                        : "border-[#e5e5ea] hover:border-[#0066cc]/50"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      {/* Visual Mini-Diagram: 3 Posts/Reels covered by 1 Universal Rule */}
                      <div className="w-[88px] h-[68px] rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] p-1.5 flex flex-col justify-between shrink-0">
                        <div className="grid grid-cols-3 gap-1 flex-1">
                          <div className="rounded-[5px] bg-white border border-[#e5e5ea] flex items-center justify-center">
                            <ImageIcon className="size-2.5 text-[#86868b]" />
                          </div>
                          <div className="rounded-[5px] bg-white border border-[#e5e5ea] flex items-center justify-center">
                            <Film className="size-2.5 text-[#0066cc]" />
                          </div>
                          <div className="rounded-[5px] bg-white border border-[#e5e5ea] flex items-center justify-center">
                            <ImageIcon className="size-2.5 text-[#86868b]" />
                          </div>
                        </div>
                        <div className="mt-1 h-4 rounded-md bg-[#0066cc]/12 flex items-center justify-center gap-1 px-1">
                          <Globe className="size-2.5 text-[#0066cc]" />
                          <span className="text-[9px] font-semibold text-[#0066cc] truncate">
                            1 Rule → All
                          </span>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <p className="text-[14px] sm:text-[15px] font-semibold text-[#1d1d1f] truncate">
                            Universal Rule
                          </p>
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#0066cc]/10 text-[#0066cc] shrink-0">
                            Any Post
                          </span>
                        </div>
                        <p className="text-[12px] text-[#6e6e73] leading-snug">
                          Automatically replies when viewers comment on any post or reel that doesn&rsquo;t have a specific rule.
                        </p>
                      </div>

                      <ChevronRight className="size-4 text-[#c7c7cc] group-hover:text-[#0066cc] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                  </button>
                  <p className="text-[11px] text-[#6e6e73] px-1 mt-1.5">
                    Max 1 active Universal Rule per account. Specific post rules always take priority.
                  </p>
                </section>

                {/* Section 2: Specific Instagram Posts & Reels */}
                <section>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1 mb-2.5">
                    <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                      Or Choose a Specific Post / Reel
                    </h4>

                    {/* iOS Mini Segmented Filter */}
                    <div className="bg-[#e5e5ea]/80 p-0.5 rounded-xl grid grid-cols-3 gap-0.5 w-full sm:w-auto sm:min-w-[210px]">
                      {(
                        [
                          { id: "all", label: `All (${availableMedia.length})` },
                          { id: "POST", label: `Posts (${postsCount})` },
                          { id: "REEL", label: `Reels (${reelsCount})` },
                        ] as const
                      ).map((tab) => {
                        const active = mediaFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setMediaFilter(tab.id)}
                            className={`py-1 px-2 rounded-[9px] text-[11px] font-medium transition-all cursor-pointer truncate ${
                              active
                                ? "bg-white text-[#1d1d1f] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                                : "text-[#6e6e73] hover:text-[#1d1d1f]"
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {isLoadingMedia ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 animate-pulse">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div
                          key={i}
                          className="rounded-2xl bg-white border border-[#e5e5ea] overflow-hidden"
                        >
                          <div className="aspect-square bg-[#e5e5ea]/50" />
                          <div className="p-2.5 space-y-1.5">
                            <div className="h-3 w-3/4 rounded-full bg-[#e5e5ea]" />
                            <div className="h-2.5 w-1/2 rounded-full bg-[#f5f5f7]" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : visibleMedia.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-[#e5e5ea] p-7 text-center space-y-2">
                      <ImageIcon className="size-7 text-[#86868b] mx-auto" />
                      <p className="text-[14px] font-semibold text-[#1d1d1f]">
                        {availableMedia.length === 0
                          ? "No Instagram posts loaded yet"
                          : `No ${mediaFilter === "REEL" ? "Reels" : "Posts"} found`}
                      </p>
                      <p className="text-[12px] text-[#6e6e73] max-w-xs mx-auto">
                        {mediaFilter !== "all"
                          ? "Try switching back to All to see your other uploaded content."
                          : "Use Universal Rule above or publish a post on Instagram first."}
                      </p>
                      {mediaFilter !== "all" && (
                        <button
                          type="button"
                          onClick={() => setMediaFilter("all")}
                          className="text-[12px] font-medium text-[#0066cc] hover:underline cursor-pointer"
                        >
                          Show All Content
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {visibleMedia.map((media) => {
                        const kind = getMediaKindLabel(media);
                        const isReel = kind === "Reel";
                        const isSelected = formData.mediaId === media.id;
                        const isBusyRule = Boolean(media.hasActiveAutomation);
                        return (
                          <button
                            type="button"
                            key={media.id}
                            disabled={isBusyRule}
                            onClick={() => !isBusyRule && handleSelectMedia(media.id)}
                            className={`rounded-2xl bg-white border overflow-hidden text-left transition-all flex flex-col group ${
                              isBusyRule
                                ? "cursor-not-allowed border-[#e5e5ea] opacity-80"
                                : isSelected
                                  ? "cursor-pointer border-[#0066cc] ring-2 ring-[#0066cc]/25 shadow-sm"
                                  : "cursor-pointer border-[#e5e5ea] hover:border-[#0066cc]/55 hover:shadow-md"
                            }`}
                          >
                            {/* Media Thumbnail Stage */}
                            <div className="relative w-full aspect-square bg-[#f5f5f7] overflow-hidden">
                              {/* Top Side Pill: Post or Reel */}
                              <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/75 backdrop-blur-md text-white text-[10px] font-semibold tracking-tight shadow-sm">
                                {isReel ? (
                                  <Film className="size-2.5 shrink-0" />
                                ) : (
                                  <ImageIcon className="size-2.5 shrink-0" />
                                )}
                                <span>{isReel ? "Reel" : "Post"}</span>
                              </span>

                              {isSelected && !isBusyRule && (
                                <span className="absolute top-2 right-2 z-10 size-5 rounded-full bg-[#0066cc] text-white flex items-center justify-center shadow-sm">
                                  <Check className="size-3" />
                                </span>
                              )}

                              {media.url ? (
                                <img
                                  src={media.url}
                                  alt={media.caption || `Instagram ${kind}`}
                                  className={`w-full h-full object-cover transition-transform duration-300 ${
                                    isBusyRule
                                      ? "opacity-40 grayscale"
                                      : "group-hover:scale-[1.04]"
                                  }`}
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[#86868b]">
                                  {isReel ? (
                                    <Film className="size-6 opacity-50" />
                                  ) : (
                                    <ImageIcon className="size-6 opacity-50" />
                                  )}
                                </div>
                              )}

                              {isBusyRule && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/35 backdrop-blur-[1px] z-20 p-2">
                                  <span className="bg-black/85 text-white text-[10px] font-semibold px-2.5 py-1 rounded-full">
                                    Active Rule
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Clean Apple Caption & Metrics Strip */}
                            <div className="p-2.5 border-t border-[#e5e5ea] bg-white space-y-1 flex-1 flex flex-col justify-between">
                              <p className="text-[12px] font-medium text-[#1d1d1f] truncate">
                                {media.caption?.trim() || "No caption"}
                              </p>
                              <div className="flex items-center justify-between text-[11px] text-[#6e6e73] tabular-nums">
                                <div className="flex items-center gap-2">
                                  <span className="inline-flex items-center gap-0.5">
                                    <Heart className="size-3 text-[#86868b]" />
                                    {media.likeCount ?? 0}
                                  </span>
                                  <span className="inline-flex items-center gap-0.5">
                                    <MessageCircle className="size-3 text-[#86868b]" />
                                    {media.commentsCount ?? 0}
                                  </span>
                                </div>
                                {!isBusyRule && (
                                  <span className="text-[10px] font-medium text-[#0066cc] opacity-0 group-hover:opacity-100 transition-opacity">
                                    Select ›
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <p className="text-[12px] text-[#6e6e73] px-1 mt-2.5 leading-relaxed">
                    Tap any available Post or Reel to configure trigger keywords and DMs. Cards marked Active already have a running automation.
                  </p>
                </section>
              </div>
            );
          })()}

          {/* SCREEN 1: Triggers & Public Comment Reply */}
          {modalStep === 1 && (
            <div className="space-y-5">
              {/* Selected Post Summary Card */}
              {selectedMediaData && (
                <section>
                  <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                    Selected Content
                  </h4>
                  <div className="bg-white rounded-2xl border border-[#e5e5ea] p-3.5 flex gap-3.5">
                    <div className="w-20 h-20 shrink-0 rounded-xl overflow-hidden bg-[#f5f5f7] border border-[#e5e5ea] relative">
                      <span className="absolute top-1 left-1 z-10 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/75 backdrop-blur-md text-white text-[9px] font-semibold">
                        {selectedMediaKind === "Reel" ? (
                          <Film className="size-2.5" />
                        ) : selectedMediaKind === "Universal" ? (
                          <Globe className="size-2.5" />
                        ) : (
                          <ImageIcon className="size-2.5" />
                        )}
                        <span>{selectedMediaKind === "Universal" ? "All" : selectedMediaKind}</span>
                      </span>
                      {selectedMediaData.url ? (
                        <img
                          src={selectedMediaData.url}
                          alt="Selected Instagram content"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          {isUniversalSelected ? (
                            <Globe className="size-6 text-[#0066cc]" />
                          ) : (
                            <ImageIcon className="size-5 text-[#86868b]" />
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p
                          className="text-[13px] font-medium text-[#1d1d1f] line-clamp-2 leading-snug"
                          title={selectedMediaData.caption}
                        >
                          {selectedMediaData.caption ||
                            (isUniversalSelected
                              ? "Universal Rule — applies to any post without a specific rule"
                              : "No caption on this post")}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2">
                        <div className="flex items-center gap-3 text-[12px] font-medium text-[#6e6e73] tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Heart className="size-3.5 text-[#86868b]" />
                            {selectedMediaData.likeCount ?? 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageCircle className="size-3.5 text-[#86868b]" />
                            {selectedMediaData.commentsCount ?? 0}
                          </span>
                        </div>

                        {selectedMediaPermalink ? (
                          <a
                            href={selectedMediaPermalink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-[#0066cc]/10 hover:bg-[#0066cc]/15 text-[#0066cc] text-[12px] font-medium px-3 py-1 transition-colors shrink-0"
                          >
                            <span>View on IG</span>
                            <ExternalLink className="size-3" />
                          </a>
                        ) : (
                          <span className="text-[11px] font-medium text-[#86868b]">
                            {isUniversalSelected ? "All IG Posts" : "IG Link N/A"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Trigger Rules Section */}
              <section>
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                  Comment Trigger
                </h4>

                <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                  {/* Reply to ANY comment row */}
                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                        <Zap className="size-4 text-[#0066cc] shrink-0" />
                        <span>Reply to ANY comment</span>
                      </p>
                      <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-relaxed">
                        Send the DM automatically on every comment without waiting for specific words.
                      </p>
                    </div>
                    <IosSwitch
                      checked={Boolean(formData.isTriggerless)}
                      ariaLabel="Reply to any comment"
                      onToggle={() =>
                        setFormData({
                          ...formData,
                          isTriggerless: !formData.isTriggerless,
                        })
                      }
                    />
                  </div>

                  {/* Trigger Keywords input row */}
                  {!formData.isTriggerless && (
                    <div className="p-4 space-y-3">
                      <div>
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          Trigger Keywords
                        </label>
                        <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-relaxed">
                          Add words or emojis viewers should comment. Matching works anywhere inside their comment text.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <span
                          title="Built-in default trigger — always active regardless of your selected keywords"
                          className="bg-[#1d1d1f] text-white px-2.5 py-1 rounded-full text-[12px] inline-flex items-center gap-1 font-medium"
                        >
                          <span>🙌</span>
                          <span className="text-[10px] text-white/70">Default</span>
                        </span>
                        {formData.triggerKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="bg-[#0066cc]/10 text-[#0066cc] border border-[#0066cc]/20 px-2.5 py-1 rounded-full text-[12px] inline-flex items-center gap-1.5 font-medium"
                          >
                            <span>{kw}</span>
                            <button
                              type="button"
                              onClick={() => removeKeyword(kw)}
                              aria-label={`Remove ${kw}`}
                              className="hover:text-[#1d1d1f] cursor-pointer"
                            >
                              <X className="size-3" />
                            </button>
                          </span>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        <Input
                          value={formData.keywordInput}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              keywordInput: e.target.value,
                            })
                          }
                          onKeyDown={handleAddKeyword}
                          placeholder="Type keyword or emoji (e.g. Link, 🎁)"
                          className={`${appleInputCls} flex-1`}
                        />
                        <Button
                          type="button"
                          onClick={commitKeywordInput}
                          disabled={!formData.keywordInput.trim()}
                          className="h-10 rounded-xl bg-[#0066cc] hover:bg-[#0077ed] text-white px-4 text-[13px] font-medium shadow-none shrink-0 cursor-pointer disabled:opacity-45"
                        >
                          Add
                        </Button>
                      </div>

                      {formData.triggerKeywords.length === 0 && (
                        <p className="text-[12px] font-medium text-amber-600">
                          Add at least one trigger keyword above, or turn on &ldquo;Reply to ANY comment&rdquo;.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Retroactive backfill toggle */}
                  {!isUniversalSelected && (
                    <div className="p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                          <History className="size-4 text-[#0066cc] shrink-0" />
                          <span>Include previous commenters</span>
                        </p>
                        <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-relaxed">
                          Gradually DM people who commented over the last 7 days before turning this rule on (1 DM per person).
                        </p>
                      </div>
                      <IosSwitch
                        checked={Boolean(formData.backfillExistingComments)}
                        ariaLabel="Include previous commenters from last 7 days"
                        onToggle={() =>
                          setFormData({
                            ...formData,
                            backfillExistingComments: !formData.backfillExistingComments,
                          })
                        }
                      />
                    </div>
                  )}
                </div>
              </section>

              {/* Public Comment Reply Section */}
              <section>
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                  Public Comment Reply
                </h4>
                <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#1d1d1f]">
                        Reply publicly on the post
                      </p>
                      <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-relaxed">
                        Posts a visible reply beneath their comment to boost engagement and notify them to check DMs.
                      </p>
                    </div>
                    <IosSwitch
                      checked={Boolean(formData.replyPublicly)}
                      ariaLabel="Reply publicly to comments"
                      onToggle={() =>
                        setFormData({
                          ...formData,
                          replyPublicly: !formData.replyPublicly,
                        })
                      }
                    />
                  </div>

                  {formData.replyPublicly && (
                    <div className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-[13px] font-medium text-[#1d1d1f]">
                          Comment Reply Variations
                        </label>
                        <span className="text-[11px] font-medium text-[#6e6e73] tabular-nums">
                          {formData.commentReplies.length}/5
                        </span>
                      </div>

                      <div className="space-y-2.5" ref={repliesContainerRef}>
                        {formData.commentReplies.map((reply, idx) => (
                          <div key={idx} className="gsap-reply-item relative">
                            <textarea
                              className={`${appleTextAreaCls} min-h-[68px] ${
                                formData.commentReplies.length > 1 ? "pr-20" : "pr-11"
                              }`}
                              value={reply}
                              onChange={(e) => {
                                const newReplies = [...formData.commentReplies];
                                newReplies[idx] = e.target.value;
                                setFormData({
                                  ...formData,
                                  commentReplies: newReplies,
                                });
                              }}
                              placeholder={`Reply variation ${idx + 1}...`}
                            />
                            <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextTemplate = pickNextCommentTemplate(
                                    reply,
                                    formData.commentReplies
                                  );
                                  const newReplies = [...formData.commentReplies];
                                  newReplies[idx] = nextTemplate;
                                  setFormData({
                                    ...formData,
                                    commentReplies: newReplies,
                                  });
                                }}
                                title="Switch to another reply template"
                                aria-label={`Replace reply ${idx + 1} with another template`}
                                className="size-7 rounded-lg bg-[#f5f5f7] hover:bg-[#0066cc]/12 text-[#0066cc] flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <RefreshCw className="size-3.5" />
                              </button>
                              {formData.commentReplies.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFormData({
                                      ...formData,
                                      commentReplies:
                                        formData.commentReplies.filter(
                                          (_, i) => i !== idx
                                        ),
                                    });
                                  }}
                                  aria-label={`Delete reply ${idx + 1}`}
                                  className="size-7 rounded-lg bg-[#f5f5f7] hover:bg-red-50 text-[#6e6e73] hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {formData.commentReplies.length < 5 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextPrefilled = pickNextCommentTemplate(
                              formData.commentReplies[
                                formData.commentReplies.length - 1
                              ] || COMMENT_REPLY_TEMPLATES[0],
                              formData.commentReplies
                            );
                            setFormData({
                              ...formData,
                              commentReplies: [
                                ...formData.commentReplies,
                                nextPrefilled,
                              ],
                            });
                          }}
                          className="w-full h-10 rounded-xl bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[13px] font-medium text-[#0066cc] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Plus className="size-4" />
                          <span>Add Another Variation</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-[12px] text-[#6e6e73] px-1 mt-2 leading-relaxed">
                  Adding up to 5 variations lets us rotate replies randomly so Instagram doesn&rsquo;t flag repetitive comments as spam.
                </p>
              </section>
            </div>
          )}

          {/* SCREEN 2: Opening DM & Follow Gate */}
          {modalStep === 2 && (
            <div className="space-y-5">
              {/* Opening DM Group */}
              <section>
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                  Opening Direct Message
                </h4>
                <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                  <div className="p-4 space-y-1.5">
                    <label className="text-[13px] font-medium text-[#1d1d1f] block">
                      First DM Text
                    </label>
                    <textarea
                      className={appleTextAreaCls}
                      value={formData.openingMessage.text}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          openingMessage: {
                            ...formData.openingMessage,
                            text: e.target.value,
                          },
                        })
                      }
                      placeholder="Hey! Here is the link you asked for..."
                    />
                    <p className="text-[12px] text-[#6e6e73] leading-relaxed">
                      Sent immediately when someone comments a matching keyword on your post or reel.
                    </p>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <label className="text-[13px] font-medium text-[#1d1d1f] block">
                      Quick Reply Button Label
                    </label>
                    <div className="relative flex items-center">
                      <Input
                        className={appleButtonInputCls}
                        value={formData.openingMessage.button.text}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            openingMessage: {
                              ...formData.openingMessage,
                              button: {
                                ...formData.openingMessage.button,
                                text: e.target.value,
                              },
                            },
                          })
                        }
                        placeholder="Get Access"
                      />
                      <Pencil className="size-3.5 text-[#0066cc]/80 absolute right-3 pointer-events-none" />
                    </div>
                    <p className="text-[12px] text-[#6e6e73] leading-relaxed">
                      Viewers tap this button inside Instagram DMs to confirm they want your link or next step.
                    </p>
                  </div>
                </div>
              </section>

              {/* Follow Gate Group */}
              <section>
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                  Follower Gate
                </h4>
                <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                        <UserPlus className="size-4 text-[#0066cc] shrink-0" />
                        <span>Require Follow Before Sending Link</span>
                      </p>
                      <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-relaxed">
                        Ask non-followers to follow your Instagram account before unlocking your final link.
                      </p>
                    </div>
                    <IosSwitch
                      checked={Boolean(formData.requireFollow)}
                      ariaLabel="Require follow before sending final link"
                      onToggle={() =>
                        setFormData({
                          ...formData,
                          requireFollow: !formData.requireFollow,
                        })
                      }
                    />
                  </div>

                  {formData.requireFollow && (
                    <>
                      <div className="p-4 space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          Follow Request Message
                        </label>
                        <textarea
                          className={appleTextAreaCls}
                          value={formData.askFollowMessage.text}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              askFollowMessage: {
                                ...formData.askFollowMessage,
                                text: e.target.value,
                              },
                            })
                          }
                          placeholder="Before I send the link, please follow our page!"
                        />
                        <p className="text-[12px] text-[#6e6e73] leading-relaxed">
                          Shown only if the commenter isn&rsquo;t already following your account.
                        </p>
                      </div>

                      <div className="p-4 space-y-3">
                        <div className="space-y-1.5">
                          <label className="text-[13px] font-medium text-[#1d1d1f] block">
                            Confirmation Button
                          </label>
                          <div className="relative flex items-center">
                            <Input
                              value={formData.askFollowMessage.buttons[0]?.text || ""}
                              onChange={(e) => {
                                const newBtns = [...formData.askFollowMessage.buttons];
                                if (!newBtns[0]) newBtns[0] = { text: "", url: "" };
                                newBtns[0].text = e.target.value;
                                setFormData({
                                  ...formData,
                                  askFollowMessage: {
                                    ...formData.askFollowMessage,
                                    buttons: newBtns,
                                  },
                                });
                              }}
                              className={appleButtonInputCls}
                              placeholder="I Followed!"
                            />
                            <Pencil className="size-3.5 text-[#0066cc]/80 absolute right-3 pointer-events-none" />
                          </div>
                        </div>

                        <div className="h-10 px-3.5 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] flex items-center justify-center gap-1.5 text-[13px] font-medium text-[#6e6e73] select-none cursor-not-allowed">
                          <Lock className="size-3.5" />
                          <span>Visit Profile (Auto-Linked)</span>
                        </div>
                        <p className="text-[12px] text-[#6e6e73] leading-relaxed">
                          The &ldquo;Visit Profile&rdquo; button automatically opens your Instagram page so users can follow in one tap and return to tap &ldquo;I Followed!&rdquo;.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* SCREEN 3: Final Delivery & Links / Carousel */}
          {modalStep === 3 && (
            <div className="space-y-5">
              {/* Template Type Selector with Visual Skeleton Wireframes */}
              <section>
                <div className="flex items-center justify-between px-1 mb-2">
                  <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                    Delivery Format
                  </h4>
                  <span className="text-[11px] text-[#86868b]">Choose DM layout</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {/* Option 1: Text + Link Buttons */}
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        templateType: "TEXT_BUTTON",
                      })
                    }
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                      formData.templateType === "TEXT_BUTTON"
                        ? "bg-white border-[#0066cc] ring-2 ring-[#0066cc]/20"
                        : "bg-white border-[#e5e5ea] hover:border-[#d2d2d7]"
                    }`}
                  >
                    {/* Visual Skeleton Wireframe: Text Bubble + Stacked Buttons */}
                    <div className="w-full h-[96px] rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] p-2 flex flex-col justify-center">
                      <div className="bg-white rounded-xl rounded-tl-sm border border-[#e5e5ea] p-2 space-y-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                        <div className="space-y-1">
                          <div className="h-1.5 w-[88%] rounded-full bg-[#c7c7cc]" />
                          <div className="h-1.5 w-[64%] rounded-full bg-[#e5e5ea]" />
                        </div>
                        <div className="pt-1 border-t border-[#e5e5ea] space-y-1">
                          <div className="h-4 rounded-md bg-[#0066cc]/12 flex items-center justify-center gap-1 px-1.5">
                            <span className="h-1.5 w-10 rounded-full bg-[#0066cc]/70" />
                            <ExternalLink className="size-2 text-[#0066cc]" />
                          </div>
                          <div className="h-4 rounded-md bg-[#0066cc]/8 flex items-center justify-center gap-1 px-1.5">
                            <span className="h-1.5 w-8 rounded-full bg-[#0066cc]/45" />
                            <ExternalLink className="size-2 text-[#0066cc]/70" />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[13px] sm:text-[14px] font-semibold text-[#1d1d1f] leading-tight">
                          Text + Links
                        </span>
                        <span
                          className={`size-4.5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                            formData.templateType === "TEXT_BUTTON"
                              ? "bg-[#0066cc] border-[#0066cc] text-white"
                              : "border-[#d2d2d7] bg-white"
                          }`}
                        >
                          {formData.templateType === "TEXT_BUTTON" && (
                            <Check className="size-2.5" />
                          )}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6e6e73] leading-snug">
                        One message bubble with up to 3 stacked URL buttons.
                      </p>
                      <span className="inline-block text-[10px] font-medium text-[#0066cc]">
                        Best for direct links
                      </span>
                    </div>
                  </button>

                  {/* Option 2: Card Carousel */}
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        templateType: "BANNER_BUTTON",
                      })
                    }
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                      formData.templateType === "BANNER_BUTTON"
                        ? "bg-white border-[#0066cc] ring-2 ring-[#0066cc]/20"
                        : "bg-white border-[#e5e5ea] hover:border-[#d2d2d7]"
                    }`}
                  >
                    {/* Visual Skeleton Wireframe: Swipeable Image Cards */}
                    <div className="w-full h-[96px] rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] p-2 flex items-center gap-1.5 overflow-hidden">
                      {/* Primary visible card */}
                      <div className="w-[72%] h-full bg-white rounded-xl border border-[#e5e5ea] overflow-hidden shrink-0 flex flex-col shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                        <div className="h-8 bg-gradient-to-br from-[#0066cc]/20 to-[#0066cc]/5 border-b border-[#e5e5ea] flex items-center justify-center">
                          <ImageIcon className="size-3.5 text-[#0066cc]/65" />
                        </div>
                        <div className="p-1.5 space-y-1 flex-1">
                          <div className="h-1.5 w-[80%] rounded-full bg-[#c7c7cc]" />
                          <div className="h-1.5 w-[55%] rounded-full bg-[#e5e5ea]" />
                        </div>
                        <div className="h-4.5 border-t border-[#e5e5ea] flex items-center justify-center">
                          <span className="h-1.5 w-9 rounded-full bg-[#0066cc]/70" />
                        </div>
                      </div>

                      {/* Peeking second card showing horizontal swipe */}
                      <div className="w-[42%] h-full bg-white/80 rounded-xl border border-[#e5e5ea] overflow-hidden shrink-0 flex flex-col opacity-75">
                        <div className="h-8 bg-[#e5e5ea]/70 border-b border-[#e5e5ea]" />
                        <div className="p-1.5 space-y-1 flex-1">
                          <div className="h-1.5 w-3/4 rounded-full bg-[#d2d2d7]" />
                          <div className="h-1.5 w-1/2 rounded-full bg-[#e5e5ea]" />
                        </div>
                        <div className="h-4.5 border-t border-[#e5e5ea] flex items-center justify-center">
                          <span className="h-1.5 w-5 rounded-full bg-[#0066cc]/45" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[13px] sm:text-[14px] font-semibold text-[#1d1d1f] leading-tight">
                          Card Carousel
                        </span>
                        <span
                          className={`size-4.5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                            formData.templateType === "BANNER_BUTTON"
                              ? "bg-[#0066cc] border-[#0066cc] text-white"
                              : "border-[#d2d2d7] bg-white"
                          }`}
                        >
                          {formData.templateType === "BANNER_BUTTON" && (
                            <Check className="size-2.5" />
                          )}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6e6e73] leading-snug">
                        Swipeable photo cards with titles and action buttons.
                      </p>
                      <span className="inline-block text-[10px] font-medium text-[#0066cc]">
                        Best for offers &amp; products
                      </span>
                    </div>
                  </button>
                </div>

                <p className="text-[12px] text-[#6e6e73] px-1 mt-2 leading-relaxed">
                  Pick how your final DM renders in Instagram chat — use Text + Links for simple URLs, or Card Carousel to showcase multiple visual cards.
                </p>
              </section>

              {/* TEXT_BUTTON Builder */}
              {formData.templateType === "TEXT_BUTTON" && (
                <section>
                  <div className="flex items-center justify-between px-1 mb-2">
                    <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                      Final Message &amp; Links
                    </h4>
                    <span className="text-[11px] font-medium text-[#6e6e73] tabular-nums">
                      {formData.finalGoalMessage.buttons.length}/3 links
                    </span>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                    <div className="p-4 space-y-1.5">
                      <label className="text-[13px] font-medium text-[#1d1d1f] block">
                        Delivery Message
                      </label>
                      <textarea
                        className={appleTextAreaCls}
                        value={formData.finalGoalMessage.text}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            finalGoalMessage: {
                              ...formData.finalGoalMessage,
                              text: e.target.value,
                            },
                          })
                        }
                        placeholder="Here is your exclusive link!"
                      />
                      <p className="text-[12px] text-[#6e6e73] leading-relaxed">
                        Delivered right after the user clicks your Quick Reply (or completes the Follow check).
                      </p>
                    </div>

                    <div className="p-4 space-y-3">
                      {formData.finalGoalMessage.buttons.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#d2d2d7] bg-[#fafafc] px-4 py-3 text-center space-y-1">
                          <p className="text-[13px] font-medium text-[#1d1d1f]">
                            No link buttons added
                          </p>
                          <p className="text-[11px] text-[#6e6e73]">
                            Your final message will be sent as plain text, or add a link below from your Shop / Collection or any custom URL.
                          </p>
                        </div>
                      ) : (
                        formData.finalGoalMessage.buttons.map((btn, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                                Link Button {idx + 1}
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShopPickerTarget({
                                      mode: "final_button",
                                      index: idx,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-full bg-white border border-[#d2d2d7] hover:bg-[#1d1d1f] hover:text-white hover:border-[#1d1d1f] text-[#1d1d1f] px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer"
                                >
                                  <ShoppingBag className="size-3" />
                                  <span>Pick from Store</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeFinalButton(idx)}
                                  aria-label={`Remove link ${idx + 1}`}
                                  className="text-[12px] font-medium text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="size-3.5" />
                                  Remove
                                </button>
                              </div>
                            </div>

                            <div className="relative flex items-center">
                              <Input
                                className={appleButtonInputCls}
                                placeholder="Button Label (e.g. Download Guide)"
                                value={btn.text}
                                onChange={(e) =>
                                  updateFinalButton(idx, "text", e.target.value)
                                }
                              />
                              <Pencil className="size-3.5 text-[#0066cc]/80 absolute right-3 pointer-events-none" />
                            </div>
                            <div className="space-y-1">
                              <Input
                                className={appleInputCls}
                                placeholder="Other URL (https://...) or leave empty"
                                value={btn.url}
                                onChange={(e) =>
                                  updateFinalButton(idx, "url", e.target.value)
                                }
                              />
                              <p className="text-[11px] text-[#6e6e73] px-0.5">
                                Choose from Store above, enter another URL, or leave blank to skip this button when sending.
                              </p>
                            </div>
                          </div>
                        ))
                      )}

                      {formData.finalGoalMessage.buttons.length < 3 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setShopPickerTarget({ mode: "final_append" })
                            }
                            className="w-full h-10 rounded-xl bg-[#1d1d1f] hover:bg-[#333336] text-[13px] font-medium text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <ShoppingBag className="size-3.5" />
                            <span>Pick from Store</span>
                          </button>
                          <button
                            type="button"
                            onClick={addFinalButton}
                            className="w-full h-10 rounded-xl bg-[#f5f5f7] hover:bg-[#e5e5ea] border border-[#e5e5ea] text-[13px] font-medium text-[#1d1d1f] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Plus className="size-4" />
                            <span>Add Other Link</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {/* BANNER_BUTTON Carousel Builder */}
              {formData.templateType === "BANNER_BUTTON" && (
                <section>
                  <div className="flex items-center justify-between px-1 mb-2">
                    <h4 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                      Carousel Cards
                    </h4>
                    <span className="text-[11px] font-medium text-[#6e6e73] tabular-nums">
                      {formData.elements.length}/10 cards
                    </span>
                  </div>

                  <div className="flex gap-3 overflow-x-auto pb-3 custom-scrollbar snap-x snap-mandatory">
                    {formData.elements.map((elem, eIdx) => (
                      <div
                        key={elem.id}
                        className="min-w-[290px] max-w-[300px] shrink-0 border border-[#e5e5ea] bg-white rounded-2xl overflow-hidden divide-y divide-[#e5e5ea] snap-center"
                      >
                        <div className="px-4 py-2.5 bg-[#fafafa] flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                            Card {eIdx + 1}
                          </span>
                          {formData.elements.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  elements: prev.elements.filter(
                                    (_, i) => i !== eIdx
                                  ),
                                }))
                              }
                              className="text-[12px] font-medium text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="size-3.5" />
                              Remove
                            </button>
                          )}
                        </div>

                        <div className="p-4 space-y-3">
                          {elem.imageUrl ? (
                            <div className="relative rounded-xl overflow-hidden border border-[#e5e5ea]">
                              <img
                                src={elem.imageUrl}
                                alt="Carousel banner"
                                className="w-full h-32 object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    elements: prev.elements.map((el, i) =>
                                      i === eIdx
                                        ? { ...el, imageUrl: "", imageFile: null }
                                        : el
                                    ),
                                  }))
                                }
                                className="absolute top-2 right-2 size-7 bg-black/65 rounded-full text-white hover:bg-black/85 flex items-center justify-center cursor-pointer"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          ) : (
                            <label className="flex flex-col items-center justify-center w-full h-28 border border-dashed border-[#d2d2d7] bg-[#f5f5f7] rounded-xl cursor-pointer hover:border-[#0066cc] transition-colors">
                              <Upload className="size-5 text-[#0066cc] mb-1.5" />
                              <span className="text-[13px] font-medium text-[#1d1d1f]">
                                Upload Card Image
                              </span>
                              <span className="text-[11px] text-[#6e6e73]">
                                PNG, JPG or WebP (max 5MB)
                              </span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/jpg,image/webp"
                                className="hidden"
                                onChange={handleImageSelect(elem.id)}
                              />
                            </label>
                          )}

                          <Input
                            className={appleInputCls}
                            value={elem.title}
                            onChange={(e) => {
                              if (e.target.value.length <= 80)
                                setFormData((prev) => ({
                                  ...prev,
                                  elements: prev.elements.map((el, i) =>
                                    i === eIdx
                                      ? { ...el, title: e.target.value }
                                      : el
                                  ),
                                }));
                            }}
                            placeholder="Card Title (max 80 chars)"
                            maxLength={80}
                          />

                          <Input
                            className={appleInputCls}
                            value={elem.subtitle}
                            onChange={(e) => {
                              if (e.target.value.length <= 80)
                                setFormData((prev) => ({
                                  ...prev,
                                  elements: prev.elements.map((el, i) =>
                                    i === eIdx
                                      ? { ...el, subtitle: e.target.value }
                                      : el
                                  ),
                                }));
                            }}
                            placeholder="Subtitle (max 80 chars)"
                            maxLength={80}
                          />
                        </div>

                        <div className="p-4 space-y-2.5 bg-[#fafafa]">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                              Card Buttons
                            </span>
                            <span className="text-[11px] text-[#6e6e73] tabular-nums">
                              {elem.buttons.length}/2
                            </span>
                          </div>

                          {elem.buttons.map((btn, bIdx) => (
                            <div key={bIdx} className="space-y-2">
                              <div className="flex items-center gap-2">
                                <select
                                  value={btn.type}
                                  onChange={(e) => {
                                    const newType = e.target.value as
                                      | "web_url"
                                      | "postback";
                                    setFormData((prev) => ({
                                      ...prev,
                                      elements: prev.elements.map((el, i) =>
                                        i === eIdx
                                          ? {
                                              ...el,
                                              buttons: el.buttons.map((b, bi) =>
                                                bi === bIdx
                                                  ? { ...b, type: newType }
                                                  : b
                                              ),
                                            }
                                          : el
                                      ),
                                    }));
                                  }}
                                  className="h-10 text-[12px] font-medium text-[#1d1d1f] bg-white border border-[#d2d2d7] rounded-xl px-2.5 cursor-pointer outline-none"
                                >
                                  <option value="web_url">Link</option>
                                  <option value="postback">Action</option>
                                </select>

                                <div className="relative flex-1 flex items-center">
                                  <Input
                                    className={appleButtonInputCls}
                                    placeholder="Button Label"
                                    value={btn.title}
                                    onChange={(e) => {
                                      setFormData((prev) => ({
                                        ...prev,
                                        elements: prev.elements.map((el, i) =>
                                          i === eIdx
                                            ? {
                                                ...el,
                                                buttons: el.buttons.map((b, bi) =>
                                                  bi === bIdx
                                                    ? { ...b, title: e.target.value }
                                                    : b
                                                ),
                                              }
                                            : el
                                        ),
                                      }));
                                    }}
                                  />
                                  <Pencil className="size-3.5 text-[#0066cc]/80 absolute right-3 pointer-events-none" />
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setFormData((prev) => ({
                                      ...prev,
                                      elements: prev.elements.map((el, i) =>
                                        i === eIdx
                                          ? {
                                              ...el,
                                              buttons: el.buttons.filter(
                                                (_, bi) => bi !== bIdx
                                              ),
                                            }
                                          : el
                                      ),
                                    }));
                                  }}
                                  aria-label={`Remove card button ${bIdx + 1}`}
                                  className="size-9 rounded-xl bg-white border border-[#e5e5ea] text-[#6e6e73] hover:text-red-600 flex items-center justify-center shrink-0 cursor-pointer"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>

                              {btn.type === "web_url" && (
                                <div className="space-y-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShopPickerTarget({
                                        mode: "carousel_button",
                                        elemIndex: eIdx,
                                        buttonIndex: bIdx,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-full bg-white border border-[#d2d2d7] hover:bg-[#1d1d1f] hover:text-white hover:border-[#1d1d1f] text-[#1d1d1f] px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer"
                                  >
                                    <ShoppingBag className="size-3" />
                                    <span>Pick from Store</span>
                                  </button>
                                  <Input
                                    className={appleInputCls}
                                    placeholder="Other URL (https://...) or leave empty"
                                    value={btn.url}
                                    onChange={(e) => {
                                      setFormData((prev) => ({
                                        ...prev,
                                        elements: prev.elements.map((el, i) =>
                                          i === eIdx
                                            ? {
                                                ...el,
                                                buttons: el.buttons.map((b, bi) =>
                                                  bi === bIdx
                                                    ? { ...b, url: e.target.value }
                                                    : b
                                                ),
                                              }
                                            : el
                                        ),
                                      }));
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          ))}

                          {elem.buttons.length < 2 && (
                            <button
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({
                                  ...prev,
                                  elements: prev.elements.map((el, i) =>
                                    i === eIdx
                                      ? {
                                          ...el,
                                          buttons: [
                                            ...el.buttons,
                                            {
                                              type: "postback",
                                              title: "Action",
                                              url: "",
                                              payload: "",
                                            },
                                          ],
                                        }
                                      : el
                                  ),
                                }));
                              }}
                              className="w-full h-9 rounded-xl bg-white border border-[#e5e5ea] text-[12px] font-medium text-[#0066cc] hover:bg-[#f5f5f7] transition-colors cursor-pointer"
                            >
                              + Add Button
                            </button>
                          )}
                        </div>
                      </div>
                    ))}

                    {formData.elements.length < 10 && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({
                            ...prev,
                            elements: [
                              ...prev.elements,
                              {
                                id: `elem_${Date.now()}`,
                                imageUrl: "",
                                imageFile: null,
                                title: "",
                                subtitle: "",
                                buttons: [
                                  {
                                    type: "postback",
                                    title: "Button",
                                    url: "",
                                    payload: "",
                                  },
                                ],
                              },
                            ],
                          }));
                        }}
                        className="min-w-[100px] shrink-0 border border-dashed border-[#d2d2d7] bg-white rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-[#0066cc] text-[#0066cc] p-4 gap-2 transition-colors"
                      >
                        <CopyPlus className="size-5" />
                        <span className="text-[12px] font-medium">Add Card</span>
                      </button>
                    )}
                  </div>

                  <p className="text-[12px] text-[#6e6e73] px-1 mt-1 leading-relaxed">
                    Swipeable image cards sent inside Instagram DMs. Add up to 10 cards with links or quick-reply buttons.
                  </p>
                </section>
              )}

              <FormSafetyPromise message="Your triggers, reply templates, and DM links remain encrypted inside your Loomingo workspace and are never shared." />
            </div>
          )}
        </div>

        {/* Sticky Apple Settings Modal Footer */}
        {modalStep > 0 && (
          <div className="bg-white/95 backdrop-blur-md px-5 py-3.5 border-t border-[#e5e5ea] shrink-0 space-y-1.5">
            <div className="flex items-center gap-2">
              {(!isEditing || modalStep > 1) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setModalStep((s) => s - 1)}
                  className="rounded-full text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] h-10 px-4 text-[14px] font-medium cursor-pointer"
                  disabled={isSubmitting}
                >
                  Back
                </Button>
              )}

              {modalStep === 3 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsPreviewOpen(true)}
                  className="rounded-full h-10 px-4 text-[14px] font-medium border-[#d2d2d7] bg-white text-[#1d1d1f] hover:bg-[#f5f5f7] shadow-none cursor-pointer"
                  disabled={isSubmitting}
                >
                  <Eye className="mr-1.5 size-4 text-[#0066cc]" /> Preview
                </Button>
              )}

              <Button
                type="button"
                onClick={() => {
                  if (modalStep === 1 && !formData.isTriggerless) {
                    if (formData.keywordInput.trim()) {
                      commitKeywordInput();
                    } else if (formData.triggerKeywords.length === 0) {
                      return;
                    }
                  }
                  if (modalStep === 3) {
                    handleSubmit();
                  } else {
                    setModalStep((s) => s + 1);
                  }
                }}
                className="flex-1 h-10 rounded-full text-[14px] font-medium flex items-center justify-center bg-[#0066cc] hover:bg-[#0077ed] text-white shadow-none transition-colors disabled:opacity-45 cursor-pointer"
                disabled={isSubmitting || isStep1MissingKeywords}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" /> Saving...
                  </>
                ) : modalStep === 3 ? (
                  isEditing ? (
                    "Update Auto-DM"
                  ) : (
                    "Start Auto-DM"
                  )
                ) : (
                  "Next Step"
                )}
              </Button>
            </div>

            {isStep1MissingKeywords && (
              <p className="text-[11px] text-[#86868b] text-right">
                Enter a keyword or enable &ldquo;Reply to ANY comment&rdquo; to continue.
              </p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>

    <ShopCollectionPickerModal
      isOpen={shopPickerTarget !== null}
      onClose={() => setShopPickerTarget(null)}
      onSelect={handleShopSelection}
    />
    </>
  );
}
