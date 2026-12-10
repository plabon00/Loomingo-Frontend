export type AutomationStatsDTO = {
  totalDmsSent: number;
  totalFollowersGained: number;
  totalCommentsTriggered: number;
  totalComments: number;
  commentRepliesSent: number;
  finalGoalDmsSent: number;
  linkClicks: number;
  backfillStatus?: string | null;
  backfillEnqueued?: number;
  backfillScanned?: number;
  backfillMatched?: number;
  backfillSkipped?: number;
  previousCommentsDmed?: number;
  previousCommentsReplied?: number;
};

export type AutomationCardDTO = {
  id: string;
  thumbnailUrl: string;
  caption: string;
  username: string;
  triggerKeyword: string[];
  isActive: boolean;
  mediaType?: string;
  followersGained: number;
  dmsSent: number;
  commentsTriggered: number;
  totalComments: number;
  commentRepliesSent: number;
  finalGoalDmsSent: number;
  linkClicks: number;
  backfillStatus?: string | null;
  backfillEnqueued?: number;
  backfillScanned?: number;
  backfillMatched?: number;
  backfillSkipped?: number;
  previousCommentsDmed?: number;
  previousCommentsReplied?: number;
};

export type CarouselElement = {
  id: string;
  imageUrl: string;
  imageFile: File | null;
  title: string;
  subtitle: string;
  buttons: Array<{ type: "web_url" | "postback"; title: string; url: string; payload: string }>;
};

export const COMMENT_REPLY_TEMPLATES: readonly string[] = [
  "Thanks for commenting! Check your DMs 🚀",
  "Just sent it to your inbox — check your DM requests! 📩",
  "Check your DMs, the link is waiting for you there 👇",
  "Sent you a DM with everything you need ✨",
  "Check your messages! Just slid into your DMs 💬",
  "Done — sent straight to your inbox 🙌",
  "Just messaged you the link! Let me know if it opens 🔥",
  "Check your DM folder, I just dropped the details there 💡",
  "Sent! Take a peek at your Instagram DMs 👀",
  "Your link is on its way — check your inbox 🎁",
  "Just sent over the info! Open your DMs to grab it ⚡",
  "Delivered to your DMs! Shout if you don't see it 🙏",
  "On it — just sent that right to your messages 💌",
  "Check your message requests, I just sent it over 🎉",
  "Sent you a quick DM with all the steps 👇✨",
  "Got you! Just dropped the link in your inbox 🎯",
  "Look at your DMs — just sent it across 🚀🙌",
  "Happy to share! It's waiting in your Instagram DMs 📲",
  "Sent privately to keep things clean — check your DMs! 💬",
  "All yours! Head over to your DMs to open it 🌟",
];

export function pickNextCommentTemplate(
  currentValue: string,
  existingReplies: string[]
): string {
  const used = new Set(existingReplies.map((r) => r.trim()));
  const currentIdx = COMMENT_REPLY_TEMPLATES.findIndex(
    (tpl) => tpl.trim() === currentValue.trim()
  );

  // Start searching after current template so clicking refresh rotates cleanly through all 20
  for (let offset = 1; offset <= COMMENT_REPLY_TEMPLATES.length; offset++) {
    const candidate =
      COMMENT_REPLY_TEMPLATES[
        ((currentIdx >= 0 ? currentIdx : -1) + offset) %
          COMMENT_REPLY_TEMPLATES.length
      ];
    if (!used.has(candidate)) {
      return candidate;
    }
  }

  // Fallback if all candidates happen to be used: pick next distinct from currentValue
  const fallbackIdx =
    ((currentIdx >= 0 ? currentIdx : 0) + 1) % COMMENT_REPLY_TEMPLATES.length;
  return COMMENT_REPLY_TEMPLATES[fallbackIdx];
}

export const defaultFormData = {
  mediaId: "",
  triggerKeywords: [] as string[],
  keywordInput: "",

  // Triggerless mode: reply to ANY comment, no keyword required
  isTriggerless: false,

  // Retroactive viral-post backfill (specific-post only; off by default)
  backfillExistingComments: false,

  replyPublicly: true,
  commentReplies: ["Thanks for commenting! Check your DMs 🚀"] as string[],
  
  templateType: "TEXT_BUTTON" as "TEXT_BUTTON" | "BANNER_BUTTON",
  
  // Array of elements for the Generic Template Carousel
  elements: [
    {
      id: "elem_1",
      imageUrl: "",
      imageFile: null,
      title: "",
      subtitle: "",
      buttons: [
        { type: "web_url" as const, title: "Visit Link", url: "", payload: "" },
      ],
    }
  ] as CarouselElement[],

  openingMessage: {
    text: "Hey! Here is the link you asked for 👇",
    button: { text: "Get Access", url: "" },
  },

  requireFollow: false,
  askFollowMessage: {
    text: "Before I send the link, please follow our page! It helps us a lot. 🙏",
    buttons: [{ text: "I Followed!", url: "" }],
  },

  finalGoalMessage: {
    text: "Awesome, thanks for following! Here is your exclusive content.",
    buttons: [{ text: "Download Guide", url: "" }],
  },
};

export type FormData = typeof defaultFormData;
