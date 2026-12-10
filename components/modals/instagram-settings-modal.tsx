"use client";

import { useState, useEffect, useCallback } from "react";
import {
  X,
  MoreHorizontal,
  Trash2,
  Unplug,
  CheckCircle2,
  Loader2,
  Camera,
  User,
  AlertCircle,
  Zap,
  Plus,
  RefreshCw,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { auth } from "@/lib/firebase";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { FormSafetyPromise } from "@/components/ui/privacy-promise";

interface InstagramAccount {
  id: string;
  name: string;
  username: string;
  profilePictureUrl: string;
  isSubscribed: boolean;
  needsReauth?: boolean;
}

interface InstagramSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AlertState = {
  type: "success" | "error";
  message: string;
} | null;

type ConfirmAction = {
  type: "unsubscribe" | "remove";
  account: InstagramAccount;
} | null;

function IosWebhookSwitch({
  checked,
  disabled,
  onToggle,
  ariaLabel,
}: {
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onToggle}
      className={`w-[46px] h-[28px] rounded-full transition-colors duration-200 relative shrink-0 ${
        disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
      } ${checked ? "bg-[#34c759]" : "bg-[#e5e5ea]"}`}
    >
      <span
        className={`size-[24px] bg-white rounded-full absolute top-[2px] left-[2px] shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-transform duration-200 ${
          checked ? "translate-x-[18px]" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export function InstagramSettingsModal({
  isOpen,
  onClose,
}: InstagramSettingsModalProps) {
  const [accounts, setAccounts] = useState<InstagramAccount[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeAccountId, setActiveAccountId] = useState<string | null>(null);

  // Per-account loading & Apple confirmation dialog state
  const [loadingAccountId, setLoadingAccountId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [isConnectingNew, setIsConnectingNew] = useState(false);

  // Top alert banner
  const [alert, setAlert] = useState<AlertState>(null);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 4000);
    return () => clearTimeout(timer);
  }, [alert]);

  const fetchAccounts = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) return;

      const activeId = localStorage.getItem("activeInstagramId");
      setActiveAccountId(activeId);

      const token = await user.getIdToken();
      const res = await fetch(`/api/v1/me/instagram/accounts`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
      });

      if (res.ok) {
        const data = await res.json();
        setAccounts(data);
      } else {
        console.error("Failed to fetch accounts from server.");
      }
    } catch (error) {
      console.error("Failed to fetch IG accounts", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setAlert(null);
      setConfirmAction(null);
      return;
    }
    fetchAccounts();
  }, [isOpen, fetchAccounts]);

  // Listen for OAuth completion popup so newly connected/reconnected accounts appear immediately
  useEffect(() => {
    if (!isOpen) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "INSTAGRAM_AUTH_SUCCESS") {
        if (event.data.userId) {
          localStorage.setItem("activeInstagramId", event.data.userId);
          setActiveAccountId(event.data.userId);
        }
        setIsConnectingNew(false);
        setAlert({ type: "success", message: "Instagram account connected successfully." });
        fetchAccounts();
      } else if (event.data?.type === "INSTAGRAM_AUTH_ERROR") {
        setIsConnectingNew(false);
        setAlert({ type: "error", message: "Instagram authorization was not completed." });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isOpen, fetchAccounts]);

  const getToken = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");
    return user.getIdToken();
  }, []);

  const handleOpenInstagramOAuth = () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    setIsConnectingNew(true);
    const width = 500;
    const height = 620;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;
    const backendUrl =
      process.env.NEXT_PUBLIC_API_URL || "https://loomingo-backend-1.onrender.com";
    const popup = window.open(
      `${backendUrl}/api/instagram/connect_account?uid=${uid}`,
      "Instagram Auth",
      `width=${width},height=${height},top=${top},left=${left}`
    );
    const checkClosed = setInterval(() => {
      if (!popup || popup.closed) {
        clearInterval(checkClosed);
        setIsConnectingNew(false);
      }
    }, 800);
  };

  const handleSetActiveAccount = (acc: InstagramAccount) => {
    localStorage.setItem("activeInstagramId", acc.id);
    setActiveAccountId(acc.id);
    setAlert({
      type: "success",
      message: `Switched active workspace to @${acc.username}.`,
    });
  };

  const handleSubscribe = async (accountId: string) => {
    setLoadingAccountId(accountId);
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/v1/me/instagram/accounts/${accountId}/webhook`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        }
      );

      if (res.ok) {
        setAccounts((prev) =>
          prev.map((acc) =>
            acc.id === accountId ? { ...acc, isSubscribed: true } : acc
          )
        );
        setAlert({
          type: "success",
          message: "Automation webhook enabled for this account.",
        });
      } else {
        const errText = await res.text().catch(() => "Unknown error");
        setAlert({
          type: "error",
          message: `Failed to subscribe: ${res.status} – ${errText}`,
        });
      }
    } catch (error) {
      console.error("Subscribe error:", error);
      setAlert({
        type: "error",
        message: "Network error — could not enable automation webhook.",
      });
    } finally {
      setLoadingAccountId(null);
    }
  };

  const executeUnsubscribe = async (accountId: string) => {
    setLoadingAccountId(accountId);
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/v1/me/instagram/accounts/${accountId}/webhook`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        }
      );

      if (res.ok) {
        setAccounts((prev) =>
          prev.map((acc) =>
            acc.id === accountId ? { ...acc, isSubscribed: false } : acc
          )
        );
        setConfirmAction(null);
        setAlert({
          type: "success",
          message: "Automation webhook paused for this account.",
        });
      } else {
        const errText = await res.text().catch(() => "Unknown error");
        setAlert({
          type: "error",
          message: `Failed to unsubscribe: ${res.status} – ${errText}`,
        });
      }
    } catch (error) {
      console.error("Unsubscribe error:", error);
      setAlert({
        type: "error",
        message: "Network error — could not unsubscribe account.",
      });
    } finally {
      setLoadingAccountId(null);
    }
  };

  const executeRemove = async (accountId: string) => {
    setLoadingAccountId(accountId);
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/v1/me/instagram/accounts/${accountId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        }
      );

      if (res.ok) {
        setAccounts((prev) => prev.filter((acc) => acc.id !== accountId));
        if (activeAccountId === accountId) {
          localStorage.removeItem("activeInstagramId");
          setActiveAccountId(null);
        }
        setConfirmAction(null);
        setAlert({
          type: "success",
          message: "Instagram account disconnected successfully.",
        });
      } else {
        const errText = await res.text().catch(() => "Unknown error");
        setAlert({
          type: "error",
          message: `Failed to remove: ${res.status} – ${errText}`,
        });
      }
    } catch (error) {
      console.error("Remove error:", error);
      setAlert({
        type: "error",
        message: "Network error — could not remove account.",
      });
    } finally {
      setLoadingAccountId(null);
    }
  };

  const isConfirmBusy = Boolean(
    confirmAction && loadingAccountId === confirmAction.account.id
  );

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open && !confirmAction) onClose();
        }}
      >
        <DialogContent
          showCloseButton={false}
          onPointerDownOutside={(e) => {
            if (confirmAction || (e.target as HTMLElement)?.closest?.('[data-ig-confirm-modal="true"]')) {
              e.preventDefault();
            }
          }}
          onFocusOutside={(e) => {
            if (confirmAction || (e.target as HTMLElement)?.closest?.('[data-ig-confirm-modal="true"]')) {
              e.preventDefault();
            }
          }}
          className="font-apple max-w-xl w-[96%] p-0 overflow-hidden rounded-3xl border border-[#e5e5ea] bg-[#f5f5f7] shadow-2xl max-h-[90dvh] flex flex-col gap-0 [&>button:last-child]:hidden outline-none"
        >
          {/* Sticky Apple Settings Header */}
          <div className="bg-white/95 backdrop-blur-md px-5 sm:px-6 py-4 border-b border-[#e5e5ea] flex items-start justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="size-10 rounded-2xl bg-[#0066cc]/10 text-[#0066cc] flex items-center justify-center shrink-0">
                <Camera className="size-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-[18px] sm:text-[19px] font-semibold tracking-tight text-[#1d1d1f]">
                  Connected Accounts
                </DialogTitle>
                <DialogDescription className="text-[12px] text-[#6e6e73] mt-0.5 truncate">
                  Manage linked Instagram profiles &amp; automation webhooks
                </DialogDescription>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close connected accounts"
              className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Inline Apple Feedback Banner */}
          <div
            className={cn(
              "overflow-hidden transition-all duration-300 ease-in-out shrink-0",
              alert ? "max-h-16 opacity-100" : "max-h-0 opacity-0"
            )}
          >
            {alert && (
              <div
                className={cn(
                  "flex items-center gap-2.5 px-5 py-2.5 text-[13px] font-medium border-b",
                  alert.type === "success"
                    ? "bg-[#34c759]/10 border-[#34c759]/25 text-[#1f9d45]"
                    : "bg-red-50 border-red-200 text-red-600"
                )}
              >
                {alert.type === "success" ? (
                  <CheckCircle2 className="size-4 shrink-0" />
                ) : (
                  <AlertCircle className="size-4 shrink-0" />
                )}
                <span className="flex-1 truncate">{alert.message}</span>
                <button
                  type="button"
                  onClick={() => setAlert(null)}
                  className="p-1 rounded-full hover:bg-black/5 cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Scrollable Apple Settings Body */}
          <div className="flex-1 px-4 sm:px-6 py-5 overflow-y-auto custom-scrollbar space-y-5">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-14 space-y-2.5">
                <Loader2 className="size-7 animate-spin text-[#0066cc]" />
                <p className="text-[13px] text-[#6e6e73]">
                  Loading connected Instagram accounts...
                </p>
              </div>
            ) : accounts.length === 0 ? (
              <section>
                <div className="bg-white rounded-2xl border border-[#e5e5ea] p-8 text-center space-y-3">
                  <div className="size-12 rounded-2xl bg-[#f5f5f7] text-[#0066cc] flex items-center justify-center mx-auto">
                    <Camera className="size-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[16px] font-semibold text-[#1d1d1f]">
                      No Instagram accounts linked
                    </p>
                    <p className="text-[13px] text-[#6e6e73] max-w-sm mx-auto leading-relaxed">
                      Connect a professional Instagram Business or Creator account to enable Auto-DM triggers and analytics.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenInstagramOAuth}
                    disabled={isConnectingNew}
                    className="h-10 px-5 rounded-full bg-[#0066cc] hover:bg-[#0077ed] text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isConnectingNew ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Plus className="size-4" />
                    )}
                    <span>Connect Instagram Account</span>
                  </button>
                </div>
              </section>
            ) : (
              <section>
                <div className="flex items-center justify-between px-1 mb-2">
                  <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                    Linked Accounts ({accounts.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleOpenInstagramOAuth}
                    disabled={isConnectingNew}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0066cc] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="size-3.5" />
                    <span>Connect Account</span>
                  </button>
                </div>

                <div className="space-y-3.5">
                  {accounts.map((acc) => {
                    const isActive = acc.id === activeAccountId;
                    const isBusy = loadingAccountId === acc.id;

                    return (
                      <div
                        key={acc.id}
                        className={cn(
                          "bg-white rounded-2xl border divide-y divide-[#e5e5ea] overflow-hidden transition-all",
                          isActive
                            ? "border-[#0066cc]/45 ring-2 ring-[#0066cc]/10"
                            : "border-[#e5e5ea]",
                          isBusy && "opacity-70"
                        )}
                      >
                        {/* Profile Row */}
                        <div className="p-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative shrink-0">
                              {acc.profilePictureUrl ? (
                                <img
                                  src={acc.profilePictureUrl}
                                  alt={acc.username}
                                  className="size-12 rounded-full object-cover border border-[#e5e5ea]"
                                />
                              ) : (
                                <div className="size-12 rounded-full bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-center text-[#86868b]">
                                  <User className="size-5" />
                                </div>
                              )}
                              {isActive && (
                                <span
                                  title="Active account"
                                  className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full bg-[#34c759] text-white border-2 border-white flex items-center justify-center"
                                >
                                  <Check className="size-2.5 stroke-[3]" />
                                </span>
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[15px] font-semibold text-[#1d1d1f] truncate">
                                  {acc.name || acc.username}
                                </span>
                                {isActive && (
                                  <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#0066cc]/10 text-[#0066cc]">
                                    Active
                                  </span>
                                )}
                              </div>
                              <p className="text-[12px] text-[#6e6e73] truncate">
                                @{acc.username}
                              </p>
                            </div>
                          </div>

                          {/* Apple Action Menu */}
                          <div className="flex items-center gap-2 shrink-0">
                            {isBusy && (
                              <Loader2 className="size-4 animate-spin text-[#0066cc]" />
                            )}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  aria-label={`Options for @${acc.username}`}
                                  className="size-9 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <MoreHorizontal className="size-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="font-apple w-60 rounded-2xl p-1.5 shadow-xl border border-[#e5e5ea] bg-white/95 backdrop-blur-xl"
                              >
                                {!isActive && (
                                  <DropdownMenuItem
                                    onClick={() => handleSetActiveAccount(acc)}
                                    className="rounded-xl py-2.5 px-3 text-[13px] font-medium text-[#1d1d1f] focus:bg-[#f5f5f7] cursor-pointer"
                                  >
                                    <CheckCircle2 className="size-4 mr-2.5 text-[#0066cc]" />
                                    Set as Active Account
                                  </DropdownMenuItem>
                                )}

                                {acc.isSubscribed ? (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      setConfirmAction({
                                        type: "unsubscribe",
                                        account: acc,
                                      })
                                    }
                                    className="rounded-xl py-2.5 px-3 text-[13px] font-medium text-amber-600 focus:bg-amber-50 cursor-pointer"
                                  >
                                    <Unplug className="size-4 mr-2.5" />
                                    Unsubscribe Automation
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem
                                    onClick={() => handleSubscribe(acc.id)}
                                    className="rounded-xl py-2.5 px-3 text-[13px] font-medium text-[#0066cc] focus:bg-[#0066cc]/8 cursor-pointer"
                                  >
                                    <Zap className="size-4 mr-2.5" />
                                    Subscribe Automation
                                  </DropdownMenuItem>
                                )}

                                <DropdownMenuSeparator className="my-1 bg-[#e5e5ea]" />

                                <DropdownMenuItem
                                  onClick={() =>
                                    setConfirmAction({
                                      type: "remove",
                                      account: acc,
                                    })
                                  }
                                  className="rounded-xl py-2.5 px-3 text-[13px] font-medium text-red-600 focus:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="size-4 mr-2.5" />
                                  Remove Account
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        {/* Apple iPhone Settings Webhook Row */}
                        <div className="px-4 py-3 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                              <Zap className="size-3.5 text-[#0066cc] shrink-0" />
                              <span>Live Auto-DM Webhook</span>
                            </p>
                            <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-snug">
                              {acc.isSubscribed
                                ? "Listening for new comments and DM clicks in real time."
                                : "Paused — enable to let Auto-DM reply on this profile."}
                            </p>
                          </div>

                          <IosWebhookSwitch
                            checked={Boolean(acc.isSubscribed)}
                            disabled={isBusy}
                            ariaLabel={`Toggle automation webhook for @${acc.username}`}
                            onToggle={() => {
                              if (acc.isSubscribed) {
                                setConfirmAction({
                                  type: "unsubscribe",
                                  account: acc,
                                });
                              } else {
                                handleSubscribe(acc.id);
                              }
                            }}
                          />
                        </div>

                        {/* Needs Reauth Attention Row */}
                        {acc.needsReauth && (
                          <div className="p-3.5 bg-red-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex items-start gap-2 text-red-700 min-w-0">
                              <AlertCircle className="size-4 shrink-0 mt-0.5" />
                              <div>
                                <p className="text-[13px] font-medium">
                                  Session disconnected
                                </p>
                                <p className="text-[11px] text-red-600/90">
                                  Password or Instagram permissions changed. Reconnect to resume DMs.
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleOpenInstagramOAuth}
                              className="h-8 px-3.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-[12px] font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-center"
                            >
                              <RefreshCw className="size-3" />
                              <span>Reconnect</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p className="text-[12px] text-[#6e6e73] px-1 mt-2.5 leading-relaxed">
                  Toggling Live Auto-DM Webhook updates your Instagram subscription with Meta instantly. Removing an account revokes its saved token from your workspace.
                </p>
              </section>
            )}

            <FormSafetyPromise message="Your Instagram access tokens and analytics stay encrypted in our database, are never sold to third parties, and can be unsubscribed or removed anytime." />
          </div>

          {/* Sticky Footer */}
          <div className="bg-white/95 backdrop-blur-md px-5 sm:px-6 py-3.5 border-t border-[#e5e5ea] flex items-center justify-between gap-3 shrink-0">
            <p className="text-[11px] text-[#86868b] hidden sm:block">
              Changes apply immediately to your linked Instagram accounts.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="ml-auto px-5 h-9 rounded-full bg-[#0066cc] hover:bg-[#0077ed] text-white text-[13px] font-medium transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── APPLE CONFIRMATION POPUP (replaces browser confirm() for Unsubscribe & Remove) ── */}
      <Dialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => {
          if (!open && !isConfirmBusy) setConfirmAction(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          data-ig-confirm-modal="true"
          className="font-apple !z-[130] p-0 w-[94%] sm:max-w-sm rounded-3xl border border-[#e5e5ea] bg-[#f5f5f7] shadow-2xl overflow-hidden gap-0 [&>button:last-child]:hidden outline-none"
        >
          {confirmAction && (
            <>
              {/* Header */}
              <div className="bg-white px-5 pt-5 pb-4 border-b border-[#e5e5ea] flex items-start gap-3">
                <span
                  className={cn(
                    "size-10 rounded-2xl flex items-center justify-center shrink-0",
                    confirmAction.type === "remove"
                      ? "bg-red-500/12 text-red-600"
                      : "bg-amber-500/14 text-amber-600"
                  )}
                >
                  {confirmAction.type === "remove" ? (
                    <Trash2 className="size-5" />
                  ) : (
                    <Unplug className="size-5" />
                  )}
                </span>
                <div className="min-w-0">
                  <DialogTitle className="text-[17px] font-semibold text-[#1d1d1f] leading-snug">
                    {confirmAction.type === "remove"
                      ? `Remove @${confirmAction.account.username}?`
                      : `Pause Webhook for @${confirmAction.account.username}?`}
                  </DialogTitle>
                  <DialogDescription className="text-[12px] text-[#6e6e73] mt-0.5">
                    {confirmAction.type === "remove"
                      ? "Disconnects this profile from Loomingo"
                      : "Unsubscribes real-time Auto-DM triggers"}
                  </DialogDescription>
                </div>
              </div>

              {/* Detail Bullets */}
              <div className="p-4 sm:p-5 space-y-3">
                <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 space-y-2 text-[12px] text-[#4b4b50] leading-relaxed">
                  {confirmAction.type === "remove" ? (
                    <>
                      <p className="flex items-start gap-2">
                        <span className="size-1.5 rounded-full bg-red-600 mt-1.5 shrink-0" />
                        <span>
                          Deletes your connected access token and unlinks{" "}
                          <strong className="text-[#1d1d1f]">
                            @{confirmAction.account.username}
                          </strong>{" "}
                          from Loomingo.
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <span className="size-1.5 rounded-full bg-[#6e6e73] mt-1.5 shrink-0" />
                        <span>
                          You can reconnect anytime via Instagram login, though active automations on this account will stop immediately.
                        </span>
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="flex items-start gap-2">
                        <span className="size-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                        <span>
                          Loomingo will stop receiving comment &amp; DM webhook events for{" "}
                          <strong className="text-[#1d1d1f]">
                            @{confirmAction.account.username}
                          </strong>
                          .
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <span className="size-1.5 rounded-full bg-[#34c759] mt-1.5 shrink-0" />
                        <span>
                          Your saved automation rules and stats remain safe — toggle the webhook switch back on whenever you&apos;re ready.
                        </span>
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="bg-white px-5 py-4 border-t border-[#e5e5ea] flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isConfirmBusy}
                  onClick={() => setConfirmAction(null)}
                  className="px-4 h-10 rounded-full text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isConfirmBusy}
                  onClick={() =>
                    confirmAction.type === "remove"
                      ? executeRemove(confirmAction.account.id)
                      : executeUnsubscribe(confirmAction.account.id)
                  }
                  className={cn(
                    "px-5 h-10 rounded-full text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55",
                    confirmAction.type === "remove"
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-[#1d1d1f] hover:bg-black"
                  )}
                >
                  {isConfirmBusy ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>
                        {confirmAction.type === "remove"
                          ? "Removing..."
                          : "Unsubscribing..."}
                      </span>
                    </>
                  ) : confirmAction.type === "remove" ? (
                    <>
                      <Trash2 className="size-3.5" />
                      <span>Remove Account</span>
                    </>
                  ) : (
                    <>
                      <Unplug className="size-3.5" />
                      <span>Unsubscribe</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
