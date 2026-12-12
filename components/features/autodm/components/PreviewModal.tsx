import { useRef, useState, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  MessageCircle,
  Heart,
  Send,
  Camera,
  Mic,
  Wifi,
  Phone,
  Video,
  X,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  EyeOff,
  Film,
  Sparkles,
} from "lucide-react";
import { FormData } from "../types";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  formData: FormData;
  selectedMediaData: any;
  accountUsername?: string;
}

export function PreviewModal({
  isOpen,
  onClose,
  formData,
  selectedMediaData,
  accountUsername,
}: PreviewModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeScreen, setActiveScreen] = useState<"comment" | "dm">(
    formData.replyPublicly ? "comment" : "dm"
  );
  const [replyVariantIndex, setReplyVariantIndex] = useState(0);

  // Sync default screen cleanly whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveScreen(formData.replyPublicly ? "comment" : "dm");
      setReplyVariantIndex(0);
    }
  }, [isOpen, formData.replyPublicly]);

  if (!isOpen) return null;

  const handle = accountUsername?.replace(/^@/, "") || "your_account";
  const validReplies = (formData.commentReplies || []).filter((r) => r.trim().length > 0);
  const activeReplyText =
    validReplies.length > 0
      ? validReplies[replyVariantIndex % validReplies.length]
      : "Thanks for commenting! Check your DMs 🚀";

  const triggerWord = formData.isTriggerless
    ? "Love this!"
    : formData.triggerKeywords[0] || "🙌";

  const isReel =
    String(selectedMediaData?.mediaProductType || "").toUpperCase() === "REELS" ||
    String(selectedMediaData?.mediaType || "").toUpperCase() === "REEL" ||
    String(selectedMediaData?.mediaType || "").toUpperCase() === "VIDEO";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        data-preview-modal="true"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="font-apple !fixed !inset-0 !top-0 !left-0 !translate-x-0 !translate-y-0 !z-[70] !max-w-none !w-screen !h-[100dvh] !rounded-none !border-none !bg-black/80 backdrop-blur-md p-3 sm:p-6 flex flex-col items-center justify-center shadow-none outline-none gap-0"
      >
        <DialogTitle className="sr-only">iPhone 16 Automation Preview</DialogTitle>

        {/* Bounded center stage: Close button, view switcher, and iPhone 16 frame */}
        <div className="relative w-full max-w-[380px] flex flex-col items-center justify-center pt-1">
          {/* Close Button — always visible top-right of bounded stage */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="absolute -top-1 right-0 sm:top-0 sm:-right-2 z-50 size-9 rounded-full bg-white/95 hover:bg-white text-[#1d1d1f] shadow-lg border border-black/10 flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
          >
            <X className="size-4" />
          </button>

          {/* Top Apple Segmented Switcher: Comment Reply vs In-Chat DM Preview */}
          <div className="w-full max-w-[290px] sm:max-w-[320px] mb-3 bg-[#1c1c1e]/90 backdrop-blur-md p-1 rounded-full border border-white/15 grid grid-cols-2 gap-1 z-30 shadow-lg mr-8 sm:mr-0">
            <button
              type="button"
              onClick={() => setActiveScreen("comment")}
              className={`py-1.5 px-3 rounded-full text-[12px] font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeScreen === "comment"
                  ? "bg-white text-[#1d1d1f] shadow-sm"
                  : "text-white/80 hover:text-white"
              }`}
            >
              <MessageCircle className="size-3.5" />
              <span>Comment Reply</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen("dm")}
              className={`py-1.5 px-3 rounded-full text-[12px] font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeScreen === "dm"
                  ? "bg-white text-[#1d1d1f] shadow-sm"
                  : "text-white/80 hover:text-white"
              }`}
            >
              <Send className="size-3.5" />
              <span>In-Chat DM</span>
            </button>
          </div>

          {/* Apple iPhone 16 Device Chassis (explicit dimensions bounded by viewport) */}
          <div
            ref={containerRef}
            className="relative w-[300px] sm:w-[330px] h-[610px] sm:h-[670px] max-h-[calc(100dvh-96px)] shrink-0"
          >
            {/* iPhone 16 Left Hardware Side Buttons (Action + Volume) */}
            <div className="absolute -left-[3px] top-[15%] w-[3px] h-5 bg-[#48484c] rounded-l-sm pointer-events-none" />
            <div className="absolute -left-[3px] top-[23%] w-[3px] h-10 bg-[#48484c] rounded-l-sm pointer-events-none" />
            <div className="absolute -left-[3px] top-[32%] w-[3px] h-10 bg-[#48484c] rounded-l-sm pointer-events-none" />
            {/* iPhone 16 Right Hardware Buttons (Side Lock + Camera Control) */}
            <div className="absolute -right-[3px] top-[25%] w-[3px] h-14 bg-[#48484c] rounded-r-sm pointer-events-none" />
            <div className="absolute -right-[3px] top-[56%] w-[3px] h-9 bg-[#5a5a5f] rounded-r-sm pointer-events-none" />

            {/* Titanium Frame Outer Rim */}
            <div className="w-full h-full rounded-[3rem] bg-gradient-to-b from-[#45454a] via-[#242427] to-[#343438] p-[3px] shadow-[0_28px_70px_-12px_rgba(0,0,0,0.72)]">
              {/* Inner Black Display Bezel */}
              <div className="w-full h-full rounded-[2.85rem] bg-black p-[9px] sm:p-[10px]">
                {/* OLED Display Surface */}
                <div className="w-full h-full rounded-[2.25rem] bg-white overflow-hidden flex flex-col relative">
                  {/* iOS 18 Status Bar + iPhone 16 Dynamic Island */}
                  <div className="px-5 pt-2.5 pb-1.5 flex items-center justify-between bg-white shrink-0 relative z-20 select-none">
                    <span className="text-[11px] font-semibold tracking-tight text-[#1d1d1f] w-11">
                      9:41
                    </span>

                    {/* iPhone 16 Dynamic Island */}
                    <div className="w-[88px] h-[24px] bg-black rounded-full flex items-center justify-end px-2 shadow-inner shrink-0">
                      <span className="size-2.5 rounded-full bg-[#171726] ring-1 ring-white/10" />
                    </div>

                    <div className="flex items-center justify-end gap-1 text-[#1d1d1f] w-11">
                      {/* Signal bars */}
                      <div className="flex items-end gap-[1.5px] h-2.5">
                        <span className="w-[2px] h-1 bg-[#1d1d1f] rounded-[1px]" />
                        <span className="w-[2px] h-1.5 bg-[#1d1d1f] rounded-[1px]" />
                        <span className="w-[2px] h-2 bg-[#1d1d1f] rounded-[1px]" />
                        <span className="w-[2px] h-2.5 bg-[#1d1d1f] rounded-[1px]" />
                      </div>
                      <Wifi className="size-3 stroke-[2.2]" />
                      {/* Battery */}
                      <div className="flex items-center">
                        <div className="w-4 h-2.5 rounded-[3px] border border-[#1d1d1f]/60 p-[1px] flex items-center">
                          <div className="w-full h-full bg-[#1d1d1f] rounded-[1px]" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SCREEN 1: INSTAGRAM COMMENT & PUBLIC REPLY PREVIEW */}
                  {activeScreen === "comment" && (
                    <div className="flex-1 flex flex-col overflow-hidden bg-white">
                      {/* Instagram Comments Header */}
                      <div className="px-3.5 py-2.5 border-b border-[#e5e5ea] flex items-center justify-between shrink-0">
                        <button
                          type="button"
                          onClick={onClose}
                          className="p-1 -ml-1 text-[#1d1d1f] hover:opacity-70 cursor-pointer"
                          aria-label="Back"
                        >
                          <ChevronLeft className="size-5" />
                        </button>
                        <div className="text-center">
                          <p className="text-[13px] font-semibold text-[#1d1d1f]">
                            Comments
                          </p>
                          <p className="text-[10px] text-[#6e6e73]">
                            @{handle} · {isReel ? "Reel" : "Post"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveScreen("dm")}
                          className="text-[11px] font-semibold text-[#0066cc] hover:underline cursor-pointer"
                        >
                          DM ›
                        </button>
                      </div>

                      {/* Scrollable Post + Comment Drawer */}
                      <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-[#e5e5ea]">
                        {/* Post Mini Context Card */}
                        <div className="p-3 bg-[#fafafa] flex items-center gap-3 iphone-preview-anim">
                          <div className="size-12 rounded-xl bg-[#e5e5ea] overflow-hidden shrink-0 border border-[#e5e5ea] relative">
                            {selectedMediaData?.url ? (
                              <img
                                src={selectedMediaData.url}
                                alt="Post thumbnail"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                {isReel ? (
                                  <Film className="size-4 text-[#6e6e73]" />
                                ) : (
                                  <ImageIcon className="size-4 text-[#6e6e73]" />
                                )}
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[12px] font-semibold text-[#1d1d1f] truncate">
                                @{handle}
                              </span>
                              <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-[#1d1d1f]/8 text-[#1d1d1f]">
                                {isReel ? "Reel" : "Post"}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#6e6e73] line-clamp-2 mt-0.5 leading-snug">
                              {selectedMediaData?.caption ||
                                "When a viewer leaves a matching comment here, Loomingo replies automatically."}
                            </p>
                          </div>
                        </div>

                        {/* Comment Thread Section */}
                        <div className="p-3.5 space-y-3.5">
                          {/* Viewer's Trigger Comment */}
                          <div className="flex items-start gap-2.5 iphone-preview-anim">
                            <div className="size-8 rounded-full bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] p-[1.5px] shrink-0">
                              <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-[10px] font-bold text-[#1d1d1f]">
                                C
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[12px] font-semibold text-[#1d1d1f]">
                                  customer_alex
                                </span>
                                <span className="text-[10px] text-[#86868b]">2m</span>
                              </div>
                              <p className="text-[13px] text-[#1d1d1f] mt-0.5 leading-snug">
                                {formData.isTriggerless ? (
                                  <>Awesome post! 🔥 Could you share details?</>
                                ) : (
                                  <>
                                    Need this!{" "}
                                    <span className="font-semibold text-[#0066cc]">
                                      {triggerWord}
                                    </span>{" "}
                                    please
                                  </>
                                )}
                              </p>
                              <div className="flex items-center gap-3 mt-1.5 text-[11px] font-medium text-[#86868b]">
                                <span>Reply</span>
                                <span className="inline-flex items-center gap-0.5 text-[#0066cc]">
                                  <Sparkles className="size-2.5" />
                                  {formData.isTriggerless
                                    ? "Triggerless matched"
                                    : "Keyword matched"}
                                </span>
                              </div>
                            </div>
                            <Heart className="size-3.5 text-[#86868b] mt-1 shrink-0" />
                          </div>

                          {/* Public Reply Thread (if Reply Publicly is ON) */}
                          {formData.replyPublicly ? (
                            <div className="ml-6 pl-3 border-l-2 border-[#e5e5ea] space-y-2.5 iphone-preview-anim">
                              <div className="flex items-start gap-2.5">
                                <div className="size-7 rounded-full bg-[#1d1d1f] overflow-hidden shrink-0 border border-[#e5e5ea] flex items-center justify-center text-[10px] font-semibold text-white">
                                  {selectedMediaData?.url ? (
                                    <img
                                      src={selectedMediaData.url}
                                      alt={handle}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    handle.charAt(0).toUpperCase()
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[12px] font-semibold text-[#1d1d1f]">
                                      {handle}
                                    </span>
                                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-[#0066cc]/10 text-[#0066cc]">
                                      Auto-Reply
                                    </span>
                                    <span className="text-[10px] text-[#86868b]">
                                      Just now
                                    </span>
                                  </div>
                                  <p className="text-[13px] text-[#1d1d1f] mt-0.5 leading-snug">
                                    <span className="text-[#0066cc] font-medium mr-1">
                                      @customer_alex
                                    </span>
                                    {activeReplyText}
                                  </p>
                                </div>
                                <Heart className="size-3 text-[#ff3b30] fill-[#ff3b30] mt-1 shrink-0" />
                              </div>

                              {/* Cycle multiple reply variations */}
                              {validReplies.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReplyVariantIndex((i) => i + 1)
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] px-2.5 py-1 text-[11px] font-medium text-[#0066cc] transition-colors cursor-pointer"
                                >
                                  <RefreshCw className="size-3" />
                                  <span>
                                    Variation {(replyVariantIndex % validReplies.length) + 1} of{" "}
                                    {validReplies.length} · Tap to preview next
                                  </span>
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="ml-6 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] p-3 flex items-start gap-2 iphone-preview-anim">
                              <EyeOff className="size-4 text-[#6e6e73] shrink-0 mt-0.5" />
                              <div>
                                <p className="text-[12px] font-medium text-[#1d1d1f]">
                                  Public comment reply is off
                                </p>
                                <p className="text-[11px] text-[#6e6e73] mt-0.5 leading-snug">
                                  Comments will receive your opening DM quietly without posting a public reply.
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Notification Bridge Card to In-Chat Preview */}
                          <button
                            type="button"
                            onClick={() => setActiveScreen("dm")}
                            className="w-full rounded-2xl bg-[#0066cc]/8 hover:bg-[#0066cc]/12 border border-[#0066cc]/20 p-3 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer iphone-preview-anim"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="size-7 rounded-full bg-[#0066cc] text-white flex items-center justify-center shrink-0">
                                <Send className="size-3.5" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-[12px] font-semibold text-[#1d1d1f]">
                                  Preview DM Conversation
                                </p>
                                <p className="text-[11px] text-[#6e6e73] truncate">
                                  See opening message, follow gate &amp; final links
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="size-4 text-[#0066cc] shrink-0" />
                          </button>
                        </div>
                      </div>

                      {/* Instagram Comment Input Visual */}
                      <div className="px-3 py-2 border-t border-[#e5e5ea] bg-white shrink-0">
                        <div className="flex items-center gap-2 rounded-full border border-[#d2d2d7] bg-[#f5f5f7] px-3 h-8 text-[12px] text-[#86868b]">
                          <span>Add a comment for {handle}...</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SCREEN 2: INSTAGRAM IN-CHAT DM FLOW PREVIEW */}
                  {activeScreen === "dm" && (
                    <div className="flex-1 flex flex-col overflow-hidden bg-white">
                      {/* Instagram DM Header */}
                      <div className="px-3.5 py-2 border-b border-[#e5e5ea] flex items-center justify-between bg-white shrink-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => setActiveScreen("comment")}
                            className="p-1 -ml-1 rounded-full hover:bg-[#f5f5f7] transition-colors cursor-pointer"
                            aria-label="View comment preview"
                          >
                            <ChevronLeft className="size-5 text-[#1d1d1f]" />
                          </button>
                          <div className="size-8 rounded-full bg-[#1d1d1f] overflow-hidden shrink-0 border border-[#e5e5ea] flex items-center justify-center text-[11px] font-semibold text-white">
                            {selectedMediaData?.url ? (
                              <img
                                src={selectedMediaData.url}
                                alt={handle}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              handle.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#1d1d1f] truncate leading-tight">
                              @{handle}
                            </p>
                            <p className="text-[10px] text-[#6e6e73] leading-tight">
                              Instagram · Automated DM
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 text-[#1d1d1f] shrink-0">
                          <Phone className="size-4 opacity-75" />
                          <Video className="size-4 opacity-75" />
                        </div>
                      </div>

                      {/* Scrollable Chat Thread */}
                      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-[#f5f5f7] custom-scrollbar">
                        {/* Post Trigger Context Chip */}
                        <div className="flex justify-center iphone-preview-anim">
                          <span className="text-[10px] font-medium text-[#6e6e73] bg-white border border-[#e5e5ea] px-2.5 py-1 rounded-full">
                            Triggered by {formData.isTriggerless ? "any comment" : `"${triggerWord}"`} on{" "}
                            {isReel ? "Reel" : "Post"}
                          </span>
                        </div>

                        {/* Step A: Opening DM Bubble */}
                        <div className="flex justify-start iphone-preview-anim">
                          <div className="bg-white border border-[#e5e5ea] rounded-2xl rounded-tl-sm px-3.5 py-2.5 max-w-[85%] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                            <p className="text-[13px] text-[#1d1d1f] whitespace-pre-wrap leading-relaxed">
                              {formData.openingMessage.text || "Hey! Here is the link you asked for 👇"}
                            </p>
                            <div className="mt-2.5 pt-2 border-t border-[#e5e5ea]">
                              <span className="block text-center text-[12px] font-semibold text-[#0066cc]">
                                {formData.openingMessage.button.text || "Get Access"}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Simulated User Quick Reply Tap */}
                        <div className="flex justify-end iphone-preview-anim">
                          <div className="bg-[#0066cc] text-white px-3.5 py-2 rounded-2xl rounded-tr-sm text-[13px] font-medium max-w-[75%] shadow-xs">
                            {formData.openingMessage.button.text || "Get Access"}
                          </div>
                        </div>

                        {/* Step B: Optional Follow Gate */}
                        {formData.requireFollow && (
                          <>
                            <div className="flex justify-start iphone-preview-anim">
                              <div className="bg-white border border-[#e5e5ea] rounded-2xl rounded-tl-sm px-3.5 py-2.5 max-w-[85%] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                                <p className="text-[13px] text-[#1d1d1f] whitespace-pre-wrap leading-relaxed">
                                  {formData.askFollowMessage.text ||
                                    "Before I send the link, please follow our page!"}
                                </p>
                                <div className="mt-2.5 pt-2 border-t border-[#e5e5ea] space-y-2">
                                  <span className="block text-center text-[12px] font-semibold text-[#0066cc]">
                                    {formData.askFollowMessage.buttons[0]?.text || "I Followed!"}
                                  </span>
                                  <div className="border-t border-[#e5e5ea] pt-2">
                                    <span className="block text-center text-[12px] font-medium text-[#6e6e73]">
                                      Visit Profile
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex justify-end iphone-preview-anim">
                              <div className="bg-[#0066cc] text-white px-3.5 py-2 rounded-2xl rounded-tr-sm text-[13px] font-medium max-w-[75%] shadow-xs inline-flex items-center gap-1.5">
                                <CheckCircle2 className="size-3.5" />
                                <span>
                                  {formData.askFollowMessage.buttons[0]?.text || "I Followed!"}
                                </span>
                              </div>
                            </div>
                          </>
                        )}

                        {/* Step C: Final Delivery Message or Carousel */}
                        {formData.templateType === "TEXT_BUTTON" ? (
                          <div className="flex justify-start iphone-preview-anim">
                            <div className="bg-white border border-[#e5e5ea] rounded-2xl rounded-tl-sm px-3.5 py-2.5 max-w-[85%] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                              <p className="text-[13px] text-[#1d1d1f] whitespace-pre-wrap leading-relaxed">
                                {formData.finalGoalMessage.text ||
                                  "Here is your exclusive content!"}
                              </p>
                              {formData.finalGoalMessage.buttons
                                .filter((b) => (b.url || "").trim().length > 0)
                                .map((b, i) => (
                                <div
                                  key={i}
                                  className="mt-2.5 pt-2 border-t border-[#e5e5ea] flex items-center justify-center gap-1 text-[#0066cc]"
                                >
                                  <span className="text-[12px] font-semibold">
                                    {b.text || `Link ${i + 1}`}
                                  </span>
                                  <ExternalLink className="size-3" />
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar snap-x snap-mandatory iphone-preview-anim">
                            {formData.elements.map((el) => (
                              <div
                                key={el.id}
                                className="min-w-[205px] max-w-[205px] bg-white border border-[#e5e5ea] rounded-2xl overflow-hidden shadow-xs shrink-0 snap-center"
                              >
                                {el.imageUrl ? (
                                  <img
                                    src={el.imageUrl}
                                    alt={el.title || "Card preview"}
                                    className="w-full h-24 object-cover border-b border-[#e5e5ea]"
                                  />
                                ) : (
                                  <div className="w-full h-24 bg-[#f5f5f7] flex items-center justify-center border-b border-[#e5e5ea]">
                                    <ImageIcon className="size-5 text-[#86868b]" />
                                  </div>
                                )}
                                <div className="p-2.5 text-center">
                                  <p className="font-semibold text-[12px] text-[#1d1d1f] truncate">
                                    {el.title || "Card Title"}
                                  </p>
                                  <p className="text-[11px] text-[#6e6e73] truncate mt-0.5">
                                    {el.subtitle || "Card Subtitle"}
                                  </p>
                                </div>
                                {el.buttons.some((b) => b.type !== "web_url" || (b.url || "").trim().length > 0) && (
                                  <div className="divide-y divide-[#e5e5ea] border-t border-[#e5e5ea]">
                                    {el.buttons
                                      .filter((b) => b.type !== "web_url" || (b.url || "").trim().length > 0)
                                      .map((b, bi) => (
                                      <div key={bi} className="py-2">
                                        <span className="text-[12px] font-semibold block text-center text-[#0066cc]">
                                          {b.title || "Button"}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Instagram DM Composer Bar */}
                      <div className="bg-white px-3 py-2 border-t border-[#e5e5ea] shrink-0">
                        <div className="bg-[#f5f5f7] border border-[#e5e5ea] rounded-full h-9 flex items-center justify-between px-2.5">
                          <div className="flex items-center gap-2">
                            <span className="size-6 rounded-full bg-[#0066cc] text-white flex items-center justify-center">
                              <Camera className="size-3.5" />
                            </span>
                            <span className="text-[12px] text-[#86868b]">
                              Message...
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[#6e6e73] pr-1">
                            <Mic className="size-3.5" />
                            <ImageIcon className="size-3.5" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* iPhone 16 Home Indicator Bar */}
                  <div className="py-1.5 bg-white flex justify-center shrink-0">
                    <div className="w-[106px] h-[4px] bg-[#1d1d1f]/80 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
