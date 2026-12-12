"use client";

import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/firebase";
import { InstagramSettingsModal } from "@/components/modals/instagram-settings-modal";
import InstagramIcon from "@/components/ui/icon/instagram-icon";

import { AutomationHeader } from "./components/AutomationHeader";
import { AutomationGrid } from "./components/AutomationGrid";
import { CreationModal } from "./components/CreationModal";
import { PreviewModal } from "./components/PreviewModal";
import { defaultFormData, AutomationStatsDTO, AutomationCardDTO, CarouselElement } from "./types";
import type { FormData } from "./types";

export default function AutoDMManager() {
  const [stats, setStats] = useState<AutomationStatsDTO>({
    totalDmsSent: 0,
    totalFollowersGained: 0,
    totalCommentsTriggered: 0,
    totalComments: 0,
    commentRepliesSent: 0,
    finalGoalDmsSent: 0,
    linkClicks: 0,
  });

  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [automations, setAutomations] = useState<AutomationCardDTO[]>([]);
  const [isLoadingAutomations, setIsLoadingAutomations] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState(0);
  const [availableMedia, setAvailableMedia] = useState<any[]>([]);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false); // Added Preview State

  const [isEditing, setIsEditing] = useState(false);

  const [filterTab, setFilterTab] = useState<"all" | "active" | "inactive">("all");
  const [formData, setFormData] = useState(defaultFormData);

  const [isConnected, setIsConnected] = useState(true); // Default true to avoid flicker
  const [isConnecting, setIsConnecting] = useState(false);

  const loadAutomations = async (userToken: string, businessId: string) => {
    setIsLoadingAutomations(true);
    try {
      const response = await fetch(
        `/api/auto-dm/automations/dashboard/${businessId}`,
        {
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${userToken}`,
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
          },
        },
      );
      if (response.ok) {
        const data = await response.json();
        const automationList = data.automations || [];

        setAutomations(automationList);

        const activeCount = automationList.filter(
          (automation: AutomationCardDTO) => automation.isActive,
        ).length;

        setStats({
          totalDmsSent: data.stats?.totalDmsSent || 0,
          totalFollowersGained: data.stats?.totalFollowersGained || 0,
          totalCommentsTriggered: data.stats?.totalCommentsTriggered || 0,
          totalComments: data.stats?.totalComments || 0,
          commentRepliesSent: data.stats?.commentRepliesSent || 0,
          finalGoalDmsSent: data.stats?.finalGoalDmsSent || 0,
          linkClicks: data.stats?.linkClicks || 0,
        });
      }
    } catch (error) {
      console.error("Network error fetching automations:", error);
    } finally {
      setIsLoadingAutomations(false);
    }
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const token = await user.getIdToken();
        const activeInstagramId = localStorage.getItem("activeInstagramId");

        if (activeInstagramId) {
          setIsConnected(true);
          loadAutomations(token, activeInstagramId);
        } else {
          // Check 15-min cache for negative connection state to prevent spamming backend
          const cachedConnStatus = localStorage.getItem("instagram_connection_status");
          const cachedConnTs = localStorage.getItem("instagram_connection_status_ts");
          if (cachedConnStatus === "false" && cachedConnTs) {
            const age = Date.now() - Number(cachedConnTs);
            if (age < 15 * 60 * 1000) { // 15 mins
              setIsConnected(false);
              setIsLoadingAutomations(false);
              return;
            }
          }

          // Fallback: check backend if Instagram is actually connected
          try {
            const res = await fetch(`/api/v1/me/me`, {
              headers: {
                Authorization: `Bearer ${token}`,
                "ngrok-skip-browser-warning": "true",
              },
            });
            if (res.ok) {
              const data = await res.json();
              if (data.instagramConnected || data.isInstagramConnected) {
                localStorage.setItem("instagram_connection_status", "true");
                localStorage.setItem("instagram_connection_status_ts", String(Date.now()));
                
                // Instagram is connected but localStorage is missing the ID — fetch portfolio to recover it
                const portfolioRes = await fetch(`/api/v1/me/instagram/portfolio`, {
                  headers: {
                    Authorization: `Bearer ${token}`,
                    "ngrok-skip-browser-warning": "true",
                  },
                });
                if (portfolioRes.ok && portfolioRes.status !== 204) {
                  const portfolioData = await portfolioRes.json();
                  if (portfolioData?.businessAccountId) {
                    localStorage.setItem("activeInstagramId", portfolioData.businessAccountId);
                    setIsConnected(true);
                    loadAutomations(token, portfolioData.businessAccountId);
                    return;
                  }
                }
                // Portfolio didn't return an ID but backend confirms connected
                setIsConnected(true);
                setIsLoadingAutomations(false);
                return;
              } else {
                localStorage.setItem("instagram_connection_status", "false");
                localStorage.setItem("instagram_connection_status_ts", String(Date.now()));
              }
            }
          } catch (e) {
            console.error("Failed to check Instagram connection status:", e);
          }
          setIsConnected(false);
          setIsLoadingAutomations(false);
        }
      } else {
        setIsConnected(false);
        setIsLoadingAutomations(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data) {
        if (event.data.type === "INSTAGRAM_AUTH_SUCCESS") {
          const { userId } = event.data;
          localStorage.setItem("activeInstagramId", userId); 
          setIsConnecting(false);
          setIsConnected(true);
          
          if (auth.currentUser) {
            auth.currentUser.getIdToken().then(token => loadAutomations(token, userId));
          }
        } 
        else if (event.data.type === "INSTAGRAM_AUTH_ERROR") {
          setIsConnecting(false);
        }
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const handleConnect = () => {
    if (!auth.currentUser) {
      alert("Please sign in first to connect your Instagram account.");
      return; 
    }
    setIsConnecting(true);
    const firebaseUid = auth.currentUser.uid;
    const width = 500, height = 600;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || "https://loomingo-backend-1.onrender.com";
    const authUrl = `${backendUrl}/api/instagram/connect_account?uid=${firebaseUid}`;
    const popup = window.open(authUrl, "Instagram Auth", `width=${width},height=${height},top=${top},left=${left}`);
    const checkPopupClosed = setInterval(() => {
      if (!popup || popup.closed || popup.closed === undefined) {
        clearInterval(checkPopupClosed);
        setIsConnecting(false);
      }
    }, 1000);
  };

  const selectedMediaData = availableMedia.find(
    (m) => m.id === formData.mediaId,
  );

  const filteredAutomations = automations.filter((auto) => {
    if (filterTab === "active") return auto.isActive === true;
    if (filterTab === "inactive") return auto.isActive === false;
    return true;
  });

  const uniformButtonInputClass =
    "w-full h-11 px-4 text-sm bg-zinc-100/80 border border-zinc-200 rounded-[20px] font-semibold !text-black transition-all focus-visible:ring-1 focus-visible:ring-zinc-300 shadow-sm !placeholder-zinc-500 placeholder:font-normal text-center hover:bg-zinc-200/50 cursor-pointer focus:bg-white";

  const uniformTextAreaClass = 
    "w-full text-sm border border-zinc-200 rounded-2xl p-4 bg-white focus:ring-1 focus:ring-zinc-300 outline-none min-h-[90px] !text-black !placeholder-zinc-500 shadow-sm transition-all";

  // --- HANDLERS ---
  const uploadToImgbb = async (file: File): Promise<string> => {
    try {
      const apiKey = "180243595d24120bf44f95066ee4384a";
      const body = new FormData();
      body.append("image", file);
      const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
        method: "POST",
        body,
      });
      if (!res.ok) throw new Error("Image upload failed");
      const data = await res.json();
      return data.data.url;
    } catch (error) {
      console.error("Image upload error:", error);
      throw new Error("Image upload failed");
    }
  };

  const handleImageSelect = (elemId: string) => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be less than 5MB.");
      return;
    }
    
    setFormData(prev => ({
        ...prev,
        elements: prev.elements.map(el => el.id === elemId ? { ...el, imageFile: file, imageUrl: URL.createObjectURL(file) } : el)
    }));
  };

  const handleOpenModal = async () => {
    setIsModalOpen(true);
    setModalStep(0);
    setIsEditing(false);
    setFormData(defaultFormData);
    setIsLoadingMedia(true);

    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();
      const activeInstagramId = localStorage.getItem("activeInstagramId");
      if (!activeInstagramId) return;

      const response = await fetch(
        `/api/v1/getAll/my_media/${activeInstagramId}`,
        {
          method: "GET",
          headers: { 
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true"
          },
        },
      );

      if (response.ok) {
        const data = await response.json();
        let rawMediaArray: any[] = Array.isArray(data)
          ? data
          : (Object.values(data).find((val) => Array.isArray(val)) as any[]) ||
            [];

        const mappedMedia = rawMediaArray.map((item: any, index: number) => {
          const fallbackImage = Object.values(item).find(
            (val) =>
              typeof val === "string" &&
              (val.startsWith("http://") || val.startsWith("https://")) &&
              !val.includes("instagram.com/p/") &&
              !val.includes("instagram.com/reel/"),
          );
          const rawMediaType = String(item.mediaType || item.media_type || "IMAGE").toUpperCase();
          const rawProductType = String(item.mediaProductType || item.media_product_type || "").toUpperCase();
          const isReel = rawProductType === "REELS" || rawMediaType === "VIDEO" || rawMediaType === "REEL";
          return {
            id: item.id || item.mediaId || item.igId || `fallback-id-${index}`,
            url:
              item.imgUrl ||
              item.thumbnailUrl ||
              item.mediaUrl ||
              item.imageUrl ||
              item.url ||
              fallbackImage ||
              null,
            permalink: typeof item.permalink === "string" && item.permalink.startsWith("http") ? item.permalink : "",
            caption: item.caption || "",
            likeCount: item.likeCount ?? item.like_count ?? 0,
            commentsCount: item.commentsCount ?? item.comments_count ?? 0,
            mediaType: isReel ? "REEL" : "POST",
            rawMediaType,
            mediaProductType: rawProductType,
            hasActiveAutomation: Boolean(item.hasActiveAutomation),
          };
        });
        setAvailableMedia(mappedMedia);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoadingMedia(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setIsPreviewOpen(false);
    setFormData(defaultFormData);
    setModalStep(0);
    setIsEditing(false);
  };

  const handleSelectMedia = (id: string) => {
    setFormData((prev) => ({ ...prev, mediaId: id }));
    setModalStep(1);
  };

  const handleEdit = async (automation: any) => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();

      const response = await fetch(
        `/api/v1/automation/rule/${automation.id || automation.mediaId}`,
        {
          headers: { 
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true"
          },
        },
      );

      if (response.ok) {
        const ruleData = await response.json();
        const mediaIdToEdit = automation.id || automation.mediaId;
        const activeInstagramId = localStorage.getItem("activeInstagramId");

        let resolvedPermalink = ruleData.media?.permalink || "";
        let resolvedType = ruleData.media?.mediaType || "";
        let resolvedLikes = 0;
        let resolvedComments = 0;

        // If older saved rule doesn't have permalink/mediaType yet, look up from IG media endpoint
        const cachedMatch = availableMedia.find((m) => m.id === mediaIdToEdit);
        if (cachedMatch) {
          resolvedPermalink = resolvedPermalink || cachedMatch.permalink || "";
          resolvedType = resolvedType || cachedMatch.mediaType || "";
          resolvedLikes = cachedMatch.likeCount || 0;
          resolvedComments = cachedMatch.commentsCount || 0;
        } else if (activeInstagramId && !String(mediaIdToEdit).startsWith("UNIVERSAL_")) {
          try {
            const mediaRes = await fetch(`/api/v1/getAll/my_media/${activeInstagramId}`, {
              headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" },
            });
            if (mediaRes.ok) {
              const mediaJson = await mediaRes.json();
              const arr: any[] = Array.isArray(mediaJson)
                ? mediaJson
                : (Object.values(mediaJson).find((v) => Array.isArray(v)) as any[]) || [];
              const found = arr.find((item: any) => item.id === mediaIdToEdit || item.mediaId === mediaIdToEdit);
              if (found) {
                resolvedPermalink = resolvedPermalink || found.permalink || "";
                const rawType = String(found.mediaType || found.media_type || "").toUpperCase();
                const rawProd = String(found.mediaProductType || found.media_product_type || "").toUpperCase();
                resolvedType = resolvedType || (rawProd === "REELS" || rawType === "VIDEO" || rawType === "REEL" ? "REEL" : "POST");
                resolvedLikes = found.likeCount ?? found.like_count ?? 0;
                resolvedComments = found.commentsCount ?? found.comments_count ?? 0;
              }
            }
          } catch {
            // Non-blocking fallback
          }
        }

        const isUniversalEdit = String(mediaIdToEdit).startsWith("UNIVERSAL_") || resolvedType === "GLOBAL";
        const normalizedEditType = isUniversalEdit
          ? "GLOBAL"
          : String(resolvedType).toUpperCase().includes("REEL") || String(resolvedType).toUpperCase() === "VIDEO"
            ? "REEL"
            : "POST";

        setAvailableMedia([
          {
            id: mediaIdToEdit,
            url: automation.thumbnailUrl,
            caption: automation.caption,
            mediaType: normalizedEditType,
            permalink: resolvedPermalink,
            likeCount: resolvedLikes,
            commentsCount: resolvedComments,
          },
        ]);

        const hasBanner = ruleData.finalGoalMessage?.templateType === "BANNER_BUTTON";
        let loadedElements: CarouselElement[] = [];
        
        if (hasBanner && ruleData.finalGoalMessage?.elements?.length > 0) {
           loadedElements = ruleData.finalGoalMessage.elements.map((e: any, idx: number) => ({
              id: `elem_${idx}`,
              imageUrl: e.imageUrl || "",
              imageFile: null,
              title: e.title || "",
              subtitle: e.subtitle || "",
              buttons: e.buttons?.map((b: any) => ({
                 type: b.type || "postback",
                 title: b.title || "",
                 url: b.url || "",
                 payload: ""
              })) || []
           }));
        } else {
           loadedElements = defaultFormData.elements;
        }

        setFormData({
          mediaId: automation.id || automation.mediaId,
          triggerKeywords: ruleData.triggerKeywords || [],
          keywordInput: "",
          isTriggerless: ruleData.isTriggerless || ruleData.triggerless || false,
          backfillExistingComments: Boolean(ruleData.backfillExistingComments),
          
          replyPublicly: ruleData.commentReplies?.length > 0 ? true : (ruleData.commentText ? true : false),
          commentReplies: ruleData.commentReplies?.length > 0 ? ruleData.commentReplies : (ruleData.commentText ? [ruleData.commentText] : ["Thanks for commenting! Check your DMs 🚀"]),
          
          requireFollow: ruleData.requireFollow || false,
          
          templateType: hasBanner ? "BANNER_BUTTON" : "TEXT_BUTTON",
          elements: loadedElements,

          openingMessage: {
            text: ruleData.openingMessage?.text || "Hey there! Ready to get started?",
            button: {
              text: ruleData.openingMessage?.buttons?.[0]?.title || ruleData.openingMessage?.button?.title || "Start Chatting",
              url: "",
            },
          },
          askFollowMessage: {
            text: ruleData.askFollowMessage?.text || "",
            buttons:
              ruleData.askFollowMessage?.buttons?.length > 0
                ? [
                    {
                      text:
                        ruleData.askFollowMessage.buttons[0].title ||
                        "I Followed!",
                      url: "",
                    },
                  ]
                : [{ text: "I Followed!", url: "" }],
          },
          finalGoalMessage: {
            text: ruleData.finalGoalMessage?.text || "",
            buttons:
              ruleData.finalGoalMessage?.buttons?.map((b: any) => ({
                text: b.title || "",
                url: b.url || "",
              })) || [],
          },
        });

        setIsEditing(true);
        setModalStep(1);
        setIsModalOpen(true);
      } else {
        alert("Failed to load automation details for editing.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (mediaId: string) => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();

      const response = await fetch(
        `/api/v1/automation/delete/rule/${mediaId}`,
        {
          method: "DELETE",
          headers: { 
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true"
          },
        },
      );

      if (response.ok) {
        const activeInstagramId = localStorage.getItem("activeInstagramId");
        if (activeInstagramId) loadAutomations(token, activeInstagramId);
      } else {
        alert("Failed to delete automation.");
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleToggle = async (mediaId: string, currentStatus: boolean) => {
    setAutomations((prev) =>
      prev.map((auto) => {
        const autoId = auto.id;
        if (autoId === mediaId) {
          return { ...auto, isActive: !currentStatus };
        }
        return auto;
      }),
    );

    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();

      const response = await fetch(
        `/api/v1/automation/toggle/rule/${mediaId}`,
        {
          method: "PATCH",
          headers: { 
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true"
          },
        },
      );

      if (!response.ok) {
        throw new Error("Backend failed to toggle");
      }
    } catch (error) {
      console.error("Toggle failed", error);
      setAutomations((prev) =>
        prev.map((auto) => {
          const autoId = auto.id;

          if (autoId === mediaId) {
            return { ...auto, isActive: currentStatus };
          }

          return auto;
        }),
      );
      alert("Failed to toggle automation status. Please try again.");
    }
  };

  const handleSubmit = async () => {
    const isGlobal =
      formData.mediaId === "GLOBAL" ||
      String(formData.mediaId || "").startsWith("UNIVERSAL_") ||
      String(selectedMediaData?.mediaType || "").toUpperCase() === "GLOBAL";

    // Keywords are only required when triggerless mode is OFF
    if (!formData.isTriggerless && formData.triggerKeywords.length === 0) {
      alert("Please add at least one trigger keyword, or enable 'Reply to ANY comment'.");
      return;
    }

    // Global Automations have no media selected — skip the media check for them
    if (!isGlobal && (!selectedMediaData || !selectedMediaData.id)) {
      alert("Error: No media selected. Please go back and select a post.");
      return;
    }

    setIsSubmitting(true);

    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();

      const activeInstagramId = localStorage.getItem("activeInstagramId") || "";
      const safeMediaId = isGlobal ? "" : String(selectedMediaData?.id || "");

      const rawCaption = isGlobal ? "" : (selectedMediaData?.caption || "");
      const truncatedCaption = rawCaption.split(/\s+/).slice(0, 30).join(" ");

      let finalElements: any[] = [];
      if (formData.templateType === "BANNER_BUTTON") {
         for (const el of formData.elements) {
            let url = el.imageUrl;
            if (el.imageFile && url.startsWith("blob:")) {
               try {
                  url = await uploadToImgbb(el.imageFile);
               } catch (error) {
                  console.error(error);
                  alert("Failed to upload image. Please check your internet connection and try again.");
                  setIsSubmitting(false);
                  return;
               }
            }
            finalElements.push({
               imageUrl: url,
               title: el.title,
               subtitle: el.subtitle,
               buttons: el.buttons.map(b => ({
                  type: b.type,
                  title: b.title,
                  url: b.type === "web_url" ? b.url : "",
                  payload: b.type === "postback" ? `${safeMediaId}_FINAL_${Date.now()}_${Math.random()}` : ""
               }))
            });
         }
      }

      const openingMessagePayload = {
          text: formData.openingMessage.text || "",
          buttons: [
            {
               type: "postback",
               title: formData.openingMessage.button.text || "",
               payload: `${safeMediaId}_OPENING_${Date.now()}`
            }
          ]
      };

      const finalGoalMessagePayload = formData.templateType === "BANNER_BUTTON" 
        ? {
            templateType: "BANNER_BUTTON",
            text: formData.finalGoalMessage.text || "",
            elements: finalElements
          }
        : {
            templateType: "TEXT_BUTTON",
            text: formData.finalGoalMessage.text || "",
            buttons: formData.finalGoalMessage.buttons.map((b) => ({
              type: "URL",
              title: b.text || "",
              url: b.url || "",
            })),
          };

      const payload = {
        targetMediaId: isGlobal ? null : safeMediaId,
        media: {
          mediaId: isGlobal ? null : safeMediaId,
          isActive: true,
          caption: truncatedCaption,
          thumbnailUrl: isGlobal ? "" : (selectedMediaData?.url || ""),
          mediaType: isGlobal ? "GLOBAL" : (selectedMediaData?.mediaType || "POST"),
          permalink: isGlobal ? "" : (selectedMediaData?.permalink || ""),
          businessIgUserId: activeInstagramId,
        },
        triggerKeywords: formData.isTriggerless ? [] : formData.triggerKeywords,
        isTriggerless: Boolean(formData.isTriggerless),
        backfillExistingComments: isGlobal ? false : Boolean(formData.backfillExistingComments),
        commentReplies: formData.replyPublicly ? formData.commentReplies : [],
        requireFollow: Boolean(formData.requireFollow),

        openingMessage: openingMessagePayload,
        askFollowMessage: {
          text: formData.askFollowMessage.text || "",
          buttons: [
            {
              type: "QUICK_REPLY",
              title:
                formData.askFollowMessage.buttons[0]?.text || "I Followed!",
              url: "",
            },
            {
              type: "URL",
              title: "Visit Profile",
              url: "auto-generated",
            },
          ],
        },
        finalGoalMessage: finalGoalMessagePayload,
      };

      const editTargetMediaId = encodeURIComponent(
        String(formData.mediaId || selectedMediaData?.id || "")
      );
      const url = isEditing
        ? `/api/v1/automation/update/rule/${editTargetMediaId}`
        : `/api/v1/automation/new/rule`;

      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        handleCloseModal();
        loadAutomations(token, activeInstagramId);
      } else {
        const errorText = await response.text();
        alert(`Failed to save automation: ${errorText}`);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  
  return (
    <div className="font-apple min-h-screen relative pb-20 md:pb-0 z-10 flex flex-col bg-white">

      {/* LOCKED STATE OVERLAY — Apple Settings / Atelier Card */}
      {!isConnected && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#f5f5f7]/85 backdrop-blur-md p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="w-full max-w-md bg-white rounded-3xl border border-[#e5e5ea] shadow-2xl p-7 sm:p-8 flex flex-col items-center text-center"
          >
            <div className="relative mb-5">
              <div className="size-16 rounded-[18px] bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-center">
                <InstagramIcon className="size-8 text-[#1d1d1f]" />
              </div>
              <div className="absolute -top-1.5 -right-2 bg-[#1d1d1f] rounded-[8px] p-1.5 shadow-sm">
                <Lock className="size-3 text-white" />
              </div>
            </div>

            <h3 className="apple-display text-[28px] md:text-[34px] mb-2 text-center text-[#1d1d1f]">
              Connect{" "}
              <span className="font-editorial italic font-normal text-[#4b4b50]">
                Instagram.
              </span>
            </h3>

            <p className="text-[14px] sm:text-[15px] leading-relaxed text-[#6e6e73] mb-7 text-center max-w-xs">
              Link your professional Instagram account to start comment-to-DM automations and grow your followers.
            </p>

            <Button
              type="button"
              onClick={handleConnect}
              disabled={isConnecting}
              className="w-full bg-[#1d1d1f] hover:bg-[#333336] text-white border-0 rounded-full h-12 text-[15px] font-medium transition-colors shadow-none cursor-pointer active:scale-[0.98]"
            >
              <InstagramIcon className="size-4 mr-2.5" />
              {isConnecting ? "Connecting..." : "Connect Instagram"}
            </Button>
          </motion.div>
        </div>
      )}

      <div className={!isConnected ? "blur-[12px] opacity-20 pointer-events-none select-none transition-all duration-700 flex-1" : "transition-all duration-700 flex-1"}>
        <AutomationHeader 
          stats={stats}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          onOpenCreationModal={handleOpenModal}
        />
        <AutomationGrid 
          automations={automations}
          filteredAutomations={filteredAutomations}
          isLoading={isLoadingAutomations}
          filterTab={filterTab}
          setFilterTab={setFilterTab}
          onOpenCreationModal={handleOpenModal}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onToggleStatus={handleToggle}
        />
        <CreationModal 
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          modalStep={modalStep}
          setModalStep={setModalStep}
          isEditing={isEditing}
          isSubmitting={isSubmitting}
          availableMedia={availableMedia}
          isLoadingMedia={isLoadingMedia}
          formData={formData}
          setFormData={setFormData}
          handleSelectMedia={handleSelectMedia}
          selectedMediaData={selectedMediaData}
          setIsPreviewOpen={setIsPreviewOpen}
          handleSubmit={handleSubmit}
        />
        <PreviewModal 
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          formData={formData}
          selectedMediaData={selectedMediaData}
          accountUsername={automations[0]?.username}
        />
        <InstagramSettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
        />
      </div>
    </div>
  );
}
