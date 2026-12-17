"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Loader2,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  FileText,
  Lock,
  Bell,
} from "lucide-react";
import { toast } from "sonner";
import { GoogleAuthProvider, signInWithPopup, signOut, User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { FormSafetyPromise } from "@/components/ui/privacy-promise";

function IosToggle({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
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

interface SignupFormProps extends React.ComponentProps<"div"> {
  redirectTo?: string;
}

export function SignupForm({ className, redirectTo = "/home-page", ...props }: SignupFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmittingTerms, setIsSubmittingTerms] = useState(false);

  // First-time signup Apple T&C popup state
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [pendingUser, setPendingUser] = useState<{
    user: User;
    idToken: string;
  } | null>(null);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [optInUpdates, setOptInUpdates] = useState(true);

  const router = useRouter();

  const callSyncApi = async (
    user: User,
    idToken: string,
    termsAccepted: boolean,
    notifyEmail: boolean
  ) => {
    return fetch("/api/users/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify({
        email: user.email,
        name: user.displayName,
        profilePicture: user.photoURL,
        termsAccepted,
        notifyEmail,
      }),
    });
  };

  const handleGoogleSignUp = async () => {
    setIsLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      const { user } = await signInWithPopup(auth, provider);
      const idToken = await user.getIdToken();

      const syncRes = await callSyncApi(user, idToken, false, false);

      if (syncRes.status === 403) {
        const errData = await syncRes.json().catch(() => ({}));
        await signOut(auth);
        toast.error(errData.message || "Your account is not permitted to sign in.");
        return;
      }

      if (!syncRes.ok) {
        throw new Error("Failed to verify account");
      }

      const syncData = await syncRes.json().catch(() => ({}));
      if (syncData?.requiresTerms) {
        setPendingUser({ user, idToken });
        setAgreeTerms(false);
        setAgreePrivacy(false);
        setOptInUpdates(true);
        setShowTermsModal(true);
        return;
      }

      toast.success("Welcome back to Loomingo!");
      router.push(redirectTo);
    } catch (error) {
      console.error("Auth error:", error);
      toast.error("Could not verify your account. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAgreeAndContinue = async () => {
    if (!pendingUser || !agreeTerms || !agreePrivacy) return;
    setIsSubmittingTerms(true);
    try {
      const freshToken = await pendingUser.user.getIdToken();
      const syncRes = await callSyncApi(
        pendingUser.user,
        freshToken,
        true,
        optInUpdates
      );

      if (syncRes.status === 403) {
        const errData = await syncRes.json().catch(() => ({}));
        await signOut(auth);
        setShowTermsModal(false);
        setPendingUser(null);
        toast.error(errData.message || "Your account is not permitted to sign in.");
        return;
      }

      if (!syncRes.ok) {
        throw new Error("Could not complete signup");
      }

      setShowTermsModal(false);
      setPendingUser(null);
      toast.success("Welcome to Loomingo!");
      router.push(redirectTo);
    } catch (error) {
      console.error("Terms confirmation failed:", error);
      toast.error("Could not complete registration. Please try again.");
    } finally {
      setIsSubmittingTerms(false);
    }
  };

  const handleDeclineTerms = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore signout error cleanly
    }
    setShowTermsModal(false);
    setPendingUser(null);
    toast.info("Signup cancelled. Accept the Terms & Privacy Policy when ready.");
  };

  return (
    <>
      <div
        className={cn(
          "relative w-full max-w-[400px] mx-auto overflow-hidden bg-white/70 backdrop-blur-3xl rounded-[32px] border border-white/40 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] p-8 sm:p-10",
          className
        )}
        {...props}
      >
        {/* Decorative gradient blur in background */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-red-400/20 rounded-full blur-[40px] pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-orange-400/20 rounded-full blur-[40px] pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center">
          {/* Logo with slight animation */}
          <div className="relative mb-6 group cursor-default">
            <div className="absolute inset-0 bg-red-500/20 rounded-3xl blur-xl group-hover:bg-red-500/30 transition-all duration-500" />
            <div className="relative flex size-20 items-center justify-center bg-white rounded-3xl shadow-sm border border-zinc-100 group-hover:-translate-y-1 group-hover:scale-105 transition-all duration-500">
              <img
                src="/icon.png"
                alt="Loomingo Logo"
                className="size-12 object-contain"
              />
            </div>
          </div>

          {/* Text */}
          <div className="text-center mb-8">
            <h1 className="text-[28px] font-bold text-zinc-900 tracking-tight leading-tight flex items-center justify-center gap-2">
              Welcome back <Sparkles className="size-5 text-red-500 animate-pulse" />
            </h1>
            <p className="text-sm font-medium text-zinc-500 mt-2">
              Log in or sign up in seconds.
            </p>
          </div>

          {/* Fancy Google Button */}
          <button
            onClick={handleGoogleSignUp}
            disabled={isLoading}
            className="group relative w-full h-14 bg-zinc-900 hover:bg-zinc-800 text-white rounded-2xl font-semibold transition-all duration-300 active:scale-[0.98] overflow-hidden flex items-center justify-center shadow-lg hover:shadow-xl disabled:opacity-80 disabled:pointer-events-none cursor-pointer"
          >
            {/* Button inner shine effect */}
            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent group-hover:animate-[shimmer_1.5s_infinite]" />

            {isLoading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <div className="flex items-center gap-3">
                <div className="bg-white p-1 rounded-full">
                  <svg className="size-4" viewBox="0 0 24 24" fill="#000">
                    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
                  </svg>
                </div>
                <span className="tracking-wide">Continue with Google</span>
                <ArrowRight className="size-4 ml-1 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
              </div>
            )}
          </button>

          {/* Footer */}
          <p className="mt-8 text-xs font-medium text-zinc-400 text-center leading-relaxed">
            By continuing, you agree to Loomingo&apos;s <br />
            <a
              href="/terms"
              className="text-zinc-600 hover:text-zinc-900 underline underline-offset-2 transition-colors"
            >
              Terms of Service
            </a>{" "}
            and{" "}
            <a
              href="/privacy-policy"
              className="text-zinc-600 hover:text-zinc-900 underline underline-offset-2 transition-colors"
            >
              Privacy Policy
            </a>
            .
          </p>
        </div>
      </div>

      {/* First-Time Signup Apple iPhone Settings Terms & Conditions Popup */}
      {showTermsModal && (
        <div className="font-apple fixed inset-0 z-[250] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm sm:p-4">
          <div className="bg-[#f5f5f7] text-[#1d1d1f] sm:border sm:border-[#e5e5ea] shadow-2xl w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col max-h-[90dvh] animate-in slide-in-from-bottom-4 sm:zoom-in-95 fade-in duration-200">
            {/* Apple Header */}
            <div className="bg-white/95 backdrop-blur-md px-5 pt-5 pb-4 border-b border-[#e5e5ea] shrink-0">
              <div className="flex items-center gap-3">
                <span className="size-10 rounded-2xl bg-[#0066cc]/10 text-[#0066cc] flex items-center justify-center shrink-0">
                  <ShieldCheck className="size-5" />
                </span>
                <div>
                  <h2 className="text-[19px] font-semibold tracking-tight text-[#1d1d1f]">
                    Welcome to Loomingo
                  </h2>
                  <p className="text-[12px] text-[#6e6e73] mt-0.5">
                    Review &amp; accept our Terms before creating your account
                  </p>
                </div>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-5 space-y-5 custom-scrollbar">
              {/* What Loomingo Promises */}
              <section>
                <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                  How We Protect Your Account
                </h3>
                <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 space-y-2.5 text-[12px] text-[#4b4b50] leading-relaxed">
                  <p className="flex items-start gap-2.5">
                    <span className="size-1.5 rounded-full bg-[#34c759] mt-1.5 shrink-0" />
                    <span>
                      <strong className="font-medium text-[#1d1d1f]">
                        Zero data selling:
                      </strong>{" "}
                      Your personal info, Instagram insights, and bank details are never sold to third parties.
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <span className="size-1.5 rounded-full bg-[#0066cc] mt-1.5 shrink-0" />
                    <span>
                      <strong className="font-medium text-[#1d1d1f]">
                        Encrypted database:
                      </strong>{" "}
                      Strict Firebase authentication ensures only you can access your workspace records.
                    </span>
                  </p>
                </div>
              </section>

              {/* Required Apple Settings Toggles */}
              <section>
                <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                  Required Agreements
                </h3>
                <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                        <FileText className="size-3.5 text-[#0066cc] shrink-0" />
                        <span>Terms of Service</span>
                        <span className="text-[#dc2626]">*</span>
                      </p>
                      <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-relaxed">
                        I agree to Loomingo&apos;s platform rules and acceptable automation usage.{" "}
                        <a
                          href="/terms"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0066cc] font-medium hover:underline"
                        >
                          Read Terms
                        </a>
                      </p>
                    </div>
                    <IosToggle
                      checked={agreeTerms}
                      onChange={setAgreeTerms}
                      ariaLabel="Agree to Terms of Service"
                    />
                  </div>

                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                        <Lock className="size-3.5 text-[#0066cc] shrink-0" />
                        <span>Privacy Policy</span>
                        <span className="text-[#dc2626]">*</span>
                      </p>
                      <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-relaxed">
                        I consent to Loomingo processing my account data strictly to run my tools.{" "}
                        <a
                          href="/privacy-policy"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0066cc] font-medium hover:underline"
                        >
                          Read Policy
                        </a>
                      </p>
                    </div>
                    <IosToggle
                      checked={agreePrivacy}
                      onChange={setAgreePrivacy}
                      ariaLabel="Accept Privacy Policy"
                    />
                  </div>
                </div>
              </section>

              {/* Optional Updates Toggle */}
              <section>
                <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                  Preferences (Optional)
                </h3>
                <div className="bg-white rounded-2xl border border-[#e5e5ea] overflow-hidden">
                  <div className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                        <Bell className="size-3.5 text-[#0066cc] shrink-0" />
                        <span>Creator Tips &amp; Releases</span>
                      </p>
                      <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-relaxed">
                        Receive occasional feature announcements and workflow guides.
                      </p>
                    </div>
                    <IosToggle
                      checked={optInUpdates}
                      onChange={setOptInUpdates}
                      ariaLabel="Receive product updates"
                    />
                  </div>
                </div>
              </section>

              <FormSafetyPromise />
            </div>

            {/* Footer Actions */}
            <div className="bg-white/95 backdrop-blur-md px-5 py-4 border-t border-[#e5e5ea] space-y-2 shrink-0">
              <button
                type="button"
                onClick={handleAgreeAndContinue}
                disabled={!agreeTerms || !agreePrivacy || isSubmittingTerms}
                className="w-full h-11 rounded-full bg-[#0066cc] hover:bg-[#0077ed] text-white text-[14px] font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-45 cursor-pointer"
              >
                {isSubmittingTerms ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Creating Your Account...</span>
                  </>
                ) : (
                  <>
                    <span>Agree &amp; Continue</span>
                    <ArrowRight className="size-4" />
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDeclineTerms}
                disabled={isSubmittingTerms}
                className="w-full h-9 rounded-full text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors cursor-pointer"
              >
                Decline &amp; Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
