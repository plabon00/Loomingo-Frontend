"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { SuggestUsModal } from "@/components/modals/suggest-us-modal";
import Link from "next/link";
import { TransitionLink } from "@/components/ui/transition-link";
import { usePathname, useRouter } from "next/navigation";
import { ManageProfileModal } from "@/components/modals/manage-profile-modal";

import {
  Home,
  MessageSquare,
  ShoppingBag,
  UserCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  LifeBuoy,
  Settings,
  Lightbulb,
  X,
  AlertCircle,
  CheckCircle2,
  LayoutGrid,
  FileText,
} from "lucide-react";

import { cn } from "@/lib/utils";

// Firebase
import { auth } from "@/lib/firebase";
import { signOut, onAuthStateChanged, User } from "firebase/auth";

// Signup Form
import { SignupForm } from "@/components/forms/signup-form";

import {
  Alert,
  AlertTitle,
  AlertDescription,
  AlertAction,
} from "@/components/ui/alert";

/* =========================================================
   SHARED OVERLAYS
========================================================= */

// 1. Auth Modal
export function AuthModal({
  isOpen,
  onClose,
  message,
  showForm = true,
}: {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
  showForm?: boolean;
}) {
  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-950/40 backdrop-blur-sm p-4"
      onClick={handleBackdropClick}
    >
      <div
        className="bg-white border border-zinc-100 shadow-2xl rounded-[2rem] relative w-full max-w-[400px] p-6 animate-in zoom-in-95 fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-zinc-50 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-900 transition-colors"
        >
          <X className="size-4" />
        </button>

        {message && (
          <div
            className={cn(
              "p-3 border rounded-xl text-center text-sm font-medium bg-red-50 border-red-100 text-red-900",
              showForm ? "mb-4" : "my-4",
            )}
          >
            {message}
          </div>
        )}

        {showForm && <SignupForm />}
      </div>
    </div>
  );
}

// 2. Top Alert
export function TopAlert({
  message,
  variant = "default",
  onClose,
}: {
  message: string;
  variant?: "default" | "destructive";
  onClose: () => void;
}) {
  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => {
      onClose();
    }, 3500);

    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[200] w-[90vw] max-w-sm animate-in slide-in-from-top-8 fade-in zoom-in-95 duration-300">
      <Alert variant={variant} className="backdrop-blur-xl bg-white/95 border-zinc-200 shadow-xl rounded-2xl">
        {variant === "destructive" ? (
          <AlertCircle className="size-4 text-red-500" />
        ) : (
          <CheckCircle2 className="size-4 text-green-500" />
        )}
        <AlertTitle className="text-zinc-900">
          {variant === "destructive" ? "Error" : "Success"}
        </AlertTitle>
        <AlertDescription className="pr-4 text-zinc-500">{message}</AlertDescription>
        <AlertAction>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-900 transition-colors p-1"
          >
            <X className="size-4" />
          </button>
        </AlertAction>
      </Alert>
    </div>
  );
}

// 3. Logout Confirmation Modal
export function LogoutConfirmModal({
  isOpen,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="font-apple fixed inset-0 z-[150] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={handleBackdropClick}
    >
      <div
        className="bg-white border border-[#e5e5ea] shadow-2xl rounded-3xl relative w-full max-w-[330px] p-6 animate-in zoom-in-95 fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-[18px] font-semibold text-center mb-1.5 text-[#1d1d1f] tracking-tight">
          Sign Out
        </h3>
        <p className="text-[13px] text-[#6e6e73] text-center mb-6 leading-relaxed">
          Are you sure you want to log out of your Loomingo account?
        </p>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-full border border-[#d2d2d7] bg-white text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 h-10 rounded-full bg-red-600 text-white text-[13px] font-medium hover:bg-red-700 transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   PROFILE POPUP MENU (shared by mobile navbar + desktop sidebar)
========================================================= */

function ProfileMenuItem({
  icon: Icon,
  label,
  subtitle,
  onClick,
  danger = false,
  tone = "blue",
}: {
  icon: React.ElementType;
  label: string;
  subtitle?: string;
  onClick: () => void;
  danger?: boolean;
  tone?: "blue" | "slate" | "amber";
}) {
  const iconToneClasses = danger
    ? "bg-red-500/12 text-red-600"
    : tone === "amber"
      ? "bg-amber-500/14 text-amber-600"
      : tone === "slate"
        ? "bg-[#6e6e73]/12 text-[#1d1d1f]"
        : "bg-[#0066cc]/12 text-[#0066cc]";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer",
        danger
          ? "text-red-600 hover:bg-red-50/70"
          : "text-[#1d1d1f] hover:bg-[#fafafa]",
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center size-8 rounded-xl shrink-0 transition-transform duration-150 group-hover:scale-105",
          iconToneClasses,
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="flex-1 min-w-0">
        <span
          className={cn(
            "block text-[13px] font-medium truncate",
            danger ? "text-red-600" : "text-[#1d1d1f]",
          )}
        >
          {label}
        </span>
        {subtitle && (
          <span className="block text-[11px] text-[#6e6e73] truncate">
            {subtitle}
          </span>
        )}
      </div>
      <ChevronRight
        className={cn(
          "size-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5",
          danger ? "text-red-400" : "text-[#c7c7cc]",
        )}
      />
    </button>
  );
}

function ProfileMenuPanel({
  user,
  customPhoto,
  className,
  onManageAccount,
  onHelp,
  onSuggest,
  onSignOut,
  onSignIn,
}: {
  user: User | null;
  customPhoto: string | null;
  className?: string;
  onManageAccount: () => void;
  onHelp: () => void;
  onSuggest: () => void;
  onSignOut: () => void;
  onSignIn: () => void;
}) {
  return (
    <div
      className={cn(
        "font-apple w-[272px] bg-[#f5f5f7]/95 backdrop-blur-2xl border border-[#e5e5ea] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.22)] rounded-3xl p-2.5 flex flex-col gap-2 z-50",
        className,
      )}
    >
      {/* Apple Account Card */}
      <div className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-[#e5e5ea]">
        <div className="relative shrink-0">
          {customPhoto ? (
            <img
              src={customPhoto}
              alt="Profile"
              className="size-10 rounded-full object-cover border border-[#e5e5ea]"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="flex items-center justify-center size-10 rounded-full bg-[#f5f5f7] border border-[#e5e5ea] text-[#6e6e73]">
              <UserCircle className="size-5" />
            </span>
          )}
          <span
            className={cn(
              "absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-white",
              user ? "bg-[#34c759]" : "bg-[#d2d2d7]",
            )}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-[#1d1d1f] truncate leading-tight">
            {user?.displayName || (user ? "Creator Account" : "Welcome")}
          </p>
          <p className="text-[11px] text-[#6e6e73] truncate mt-0.5">
            {user?.email || "Sign in to sync your tools"}
          </p>
        </div>
      </div>

      {/* Grouped Navigation List */}
      <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
        <ProfileMenuItem
          icon={Settings}
          label="Manage Account"
          subtitle="Profile, alerts & plan"
          tone="blue"
          onClick={onManageAccount}
        />
        <ProfileMenuItem
          icon={LifeBuoy}
          label="Help & Guides"
          subtitle="Setup docs & support"
          tone="slate"
          onClick={onHelp}
        />
        <ProfileMenuItem
          icon={Lightbulb}
          label="Suggest a Feature"
          subtitle="Share ideas with our team"
          tone="amber"
          onClick={onSuggest}
        />
      </div>

      {/* Sign Out / Sign In Card */}
      <div className="bg-white rounded-2xl border border-[#e5e5ea] overflow-hidden">
        {user ? (
          <ProfileMenuItem icon={LogOut} label="Sign Out" onClick={onSignOut} danger />
        ) : (
          <ProfileMenuItem
            icon={UserCircle}
            label="Sign In / Sign Up"
            tone="blue"
            onClick={onSignIn}
          />
        )}
      </div>
    </div>
  );
}

/* =========================================================
   COMMON AUTH + INSTAGRAM CHECK
========================================================= */

async function verifyInstagramConnection(user: User) {
  try {
    const token = await user.getIdToken();

    const response = await fetch(`/api/v1/me/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
    });

    if (!response.ok) {
      return {
        success: false,
        instagramConnected: false,
      };
    }

    const data = await response.json();

    return {
      success: true,
      instagramConnected:
        data.instagramConnected ?? data.isInstagramConnected ?? false,
    };
  } catch (error) {
    console.error("Verification failed:", error);

    return {
      success: false,
      instagramConnected: false,
    };
  }
}

/* =========================================================
   MOBILE NAVBAR
========================================================= */

export function MobileNavbar() {
  const pathname = usePathname();
  const router = useRouter();

  // Profile and Modals State
  const [showManageAccount, setShowManageAccount] = useState(false);
  const [showSuggestModal, setShowSuggestModal] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [customPhoto, setCustomPhoto] = useState<string | null>(null);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [showForm, setShowForm] = useState(true);

  const [alertConfig, setAlertConfig] = useState<{
    message: string;
    variant: "default" | "destructive";
  }>({ message: "", variant: "default" });

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    const fetchCustomProfile = async (currentUser: User) => {
      try {
        const token = await currentUser.getIdToken();
        const res = await fetch(`/api/v1/me/profile`, {
          headers: { 
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true"
          },
        });
        if (res.ok) {
          const data = await res.json();
          setCustomPhoto(data.photoUrl || null);
        }
      } catch (error) {
        console.error("Failed to fetch custom profile photo", error);
      }
    };

    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchCustomProfile(currentUser);
      } else {
        setCustomPhoto(null);
      }
    });

    const handleProfileUpdate = () => {
      if (auth.currentUser) fetchCustomProfile(auth.currentUser);
    };

    window.addEventListener("userProfileUpdated", handleProfileUpdate);

    return () => {
      unsub();
      window.removeEventListener("userProfileUpdated", handleProfileUpdate);
    };
  }, []);

  const confirmLogout = async () => {
    try {
      await signOut(auth);
      sessionStorage.clear();
      localStorage.clear();
      setShowLogoutConfirm(false);
      setIsProfileOpen(false);
      router.push("/");
    } catch (error) {
      console.error("Failed to logout:", error);
    }
  };

  const handleProtectedAction = (actionName: string) => {
    setIsProfileOpen(false);
    if (actionName === "Help") {
      router.push("/help");
      return;
    }
    if (!user) {
      setAuthMessage(`Please sign in first to access ${actionName}.`);
      setShowForm(true);
      setShowAuthModal(true);
      return;
    }
    if (actionName === "Suggestions") {
      setShowSuggestModal(true);
    } else if (actionName === "Manage Account") {
      setShowManageAccount(true);
    } else {
      console.log(`Navigating to ${actionName}`);
    }
  };

  let pageTitle = "Loomingo";

  if (pathname === "/home-page") pageTitle = "Home";
  else if (pathname === "/autodm") pageTitle = "Auto-DM";
  else if (pathname === "/store") pageTitle = "Store";
  else if (pathname.startsWith("/apps")) pageTitle = "Apps";

  return (
    <>
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} message={authMessage} showForm={showForm} />
      <TopAlert message={alertConfig.message} variant={alertConfig.variant} onClose={() => setAlertConfig({ message: "", variant: "default" })} />
      <LogoutConfirmModal isOpen={showLogoutConfirm} onClose={() => setShowLogoutConfirm(false)} onConfirm={confirmLogout} />
      <SuggestUsModal isOpen={showSuggestModal} onClose={() => setShowSuggestModal(false)} onSuccess={(message) => setAlertConfig({ message, variant: "default" })} />
      <ManageProfileModal isOpen={showManageAccount} onClose={() => setShowManageAccount(false)} onSuccess={(message) => setAlertConfig({ message, variant: "default" })} onError={(message) => setAlertConfig({ message, variant: "destructive" })} />

      {isProfileOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsProfileOpen(false)} />
      )}

      <div style={{ top: "var(--promo-h, 0px)" }} className="md:hidden fixed left-0 right-0 z-50">
        <div className="h-14 bg-white/70 backdrop-blur-2xl border-b border-zinc-100/80 flex items-center justify-between px-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          
          {/* Logo */}
          <div className="flex items-center gap-2">
            <img 
              src="/icon.png" 
              alt="Loomingo Logo" 
              className="h-7 w-auto object-contain" 
            />
          </div>

          {/* Page Title — centered */}
          <h1 className="font-bold text-[15px] text-zinc-900 tracking-tight absolute left-1/2 -translate-x-1/2">
            {pageTitle}
          </h1>

          {/* Profile Avatar with Status Ring */}
          <div className="flex items-center justify-end min-w-[24px] relative">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className={cn(
                "flex items-center justify-center size-9 rounded-full transition-all duration-300 active:scale-95 cursor-pointer",
                isProfileOpen
                  ? "ring-2 ring-[#0066cc] ring-offset-2 ring-offset-white"
                  : "ring-1 ring-[#d2d2d7] hover:ring-[#0066cc]/60"
              )}
            >
              {customPhoto ? (
                <img src={customPhoto} alt="Profile" className="size-full rounded-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <span className="flex items-center justify-center size-full rounded-full bg-zinc-100 text-zinc-500">
                  <UserCircle className="size-5" />
                </span>
              )}
            </button>

            {/* AnimatePresence Profile Dropdown */}
            <AnimatePresence>
              {isProfileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 26 }}
                  className="absolute top-12 right-0 z-50"
                >
                  <ProfileMenuPanel
                    user={user}
                    customPhoto={customPhoto}
                    onManageAccount={() => handleProtectedAction("Manage Account")}
                    onHelp={() => handleProtectedAction("Help")}
                    onSuggest={() => handleProtectedAction("Suggestions")}
                    onSignOut={() => { setIsProfileOpen(false); setShowLogoutConfirm(true); }}
                    onSignIn={() => { setIsProfileOpen(false); setAuthMessage(""); setShowForm(true); setShowAuthModal(true); }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </>
  );
}

/* =========================================================
   MOBILE BOTTOM DOCK
========================================================= */

export function BottomDock() {
  const pathname = usePathname();
  const router = useRouter();
  const [showManageAccount, setShowManageAccount] = useState(false);
  const [showSuggestModal, setShowSuggestModal] = useState(false);

  const [isAppsOpen, setIsAppsOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [customPhoto, setCustomPhoto] = useState<string | null>(null);

  // Overlay states
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [showForm, setShowForm] = useState(true);

  const [alertConfig, setAlertConfig] = useState<{
    message: string;
    variant: "default" | "destructive";
  }>({ message: "", variant: "default" });

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    // ... logic remains exactly the same
    const fetchCustomProfile = async (currentUser: User) => {
      try {
        const token = await currentUser.getIdToken();
        const res = await fetch(`/api/v1/me/profile`, {
          headers: { 
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true"
          },
        });
        if (res.ok) {
          const data = await res.json();
          setCustomPhoto(data.photoUrl || null);
        }
      } catch (error) {
        console.error("Failed to fetch custom profile photo", error);
      }
    };

    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchCustomProfile(currentUser);
      } else {
        setCustomPhoto(null);
      }
    });

    const handleProfileUpdate = () => {
      if (auth.currentUser) fetchCustomProfile(auth.currentUser);
    };

    window.addEventListener("userProfileUpdated", handleProfileUpdate);

    return () => {
      unsub();
      window.removeEventListener("userProfileUpdated", handleProfileUpdate);
    };
  }, []);

  const confirmLogout = async () => {
    try {
      await signOut(auth);
      sessionStorage.clear();
      localStorage.clear();
      setShowLogoutConfirm(false);
      setIsAppsOpen(false);
      router.push("/");
    } catch (error) {
      console.error("Failed to logout:", error);
    }
  };

  const handleProtectedAction = (actionName: string) => {
    setIsAppsOpen(false);
    if (!user) {
      setAuthMessage(`Please sign in first to access ${actionName}.`);
      setShowForm(true);
      setShowAuthModal(true);
      return;
    }
    if (actionName === "Suggestions") {
      setShowSuggestModal(true);
    } else if (actionName === "Manage Account") {
      setShowManageAccount(true);
    } else {
      console.log(`Navigating to ${actionName}`);
    }
  };

  const handleAutoDMClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (!user) {
      setAuthMessage("First Sign-in and then connect instagram account to access this.");
      setShowForm(true);
      setShowAuthModal(true);
      return;
    }
    const result = await verifyInstagramConnection(user);
    if (!result.success) {
      setAlertConfig({ message: "Unable to verify account status. Please try again.", variant: "destructive" });
      return;
    }
    if (!result.instagramConnected) {
      setAlertConfig({ message: "You have to connect your instagram first.", variant: "destructive" });
      return;
    }
    router.push("/autodm");
  };

  const getDockItemClass = (path: string) => {
    const isActive = pathname === path;
    return cn(
      "flex flex-col items-center gap-1 p-2 transition-colors duration-300 relative",
      isActive
        ? "text-red-600 font-semibold"
        : "text-zinc-400 hover:text-zinc-900",
    );
  };

  return (
    <>
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} message={authMessage} showForm={showForm} />
      <TopAlert message={alertConfig.message} variant={alertConfig.variant} onClose={() => setAlertConfig({ message: "", variant: "default" })} />
      <LogoutConfirmModal isOpen={showLogoutConfirm} onClose={() => setShowLogoutConfirm(false)} onConfirm={confirmLogout} />
      <SuggestUsModal isOpen={showSuggestModal} onClose={() => setShowSuggestModal(false)} onSuccess={(message) => setAlertConfig({ message, variant: "default" })} />
      <ManageProfileModal isOpen={showManageAccount} onClose={() => setShowManageAccount(false)} onSuccess={(message) => setAlertConfig({ message, variant: "default" })} onError={(message) => setAlertConfig({ message, variant: "destructive" })} />

      {isAppsOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsAppsOpen(false)} />
      )}

      <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[92%] max-w-[400px] h-16 bg-white/75 backdrop-blur-[32px] saturate-[1.8] border border-white/60 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] z-50 flex items-center justify-around px-2 rounded-[32px]">
        
        <TransitionLink 
          href="/home-page" 
          className={cn(
            "relative flex flex-col items-center justify-center w-[4.5rem] h-12 rounded-full transition-all duration-300",
            pathname === "/home-page" ? "bg-zinc-950 shadow-md scale-105" : "hover:bg-white/40"
          )}
        >
          <div className={cn("flex flex-col items-center gap-1", pathname === "/home-page" ? "text-white" : "text-zinc-900")}>
            <Home className="size-[1.15rem]" strokeWidth={2.5} />
            <span className="text-[9px] font-semibold">Home</span>
          </div>
        </TransitionLink>

        <TransitionLink 
          href="/autodm" 
          onClick={handleAutoDMClick} 
          className={cn(
            "relative flex flex-col items-center justify-center w-[4.5rem] h-12 rounded-full transition-all duration-300",
            pathname === "/autodm" ? "bg-zinc-950 shadow-md scale-105" : "hover:bg-white/40"
          )}
        >
          <div className={cn("flex flex-col items-center gap-1", pathname === "/autodm" ? "text-white" : "text-zinc-900")}>
            <MessageSquare className="size-[1.15rem]" strokeWidth={2.5} />
            <span className="text-[9px] font-semibold">Auto-DM</span>
          </div>
        </TransitionLink>

        <TransitionLink 
          href="/store" 
          className={cn(
            "relative flex flex-col items-center justify-center w-[4.5rem] h-12 rounded-full transition-all duration-300",
            pathname === "/store" ? "bg-zinc-950 shadow-md scale-105" : "hover:bg-white/40"
          )}
        >
          <div className={cn("flex flex-col items-center gap-1", pathname === "/store" ? "text-white" : "text-zinc-900")}>
            <ShoppingBag className="size-[1.15rem]" strokeWidth={2.5} />
            <span className="text-[9px] font-semibold">Store</span>
          </div>
        </TransitionLink>

        <div className="relative flex flex-col items-center justify-center">
          <button
            onClick={() => setIsAppsOpen(!isAppsOpen)}
            className={cn(
              "relative flex flex-col items-center justify-center w-[4.5rem] h-12 rounded-full transition-all duration-300",
              (isAppsOpen || pathname.startsWith("/apps")) ? "bg-zinc-950 shadow-md scale-105" : "hover:bg-white/40"
            )}
          >
            <div className={cn("flex flex-col items-center gap-1", (isAppsOpen || pathname.startsWith("/apps")) ? "text-white" : "text-zinc-900")}>
              <LayoutGrid className="size-[1.15rem]" strokeWidth={2.5} />
              <span className="text-[9px] font-semibold">Apps</span>
            </div>
          </button>

          {isAppsOpen && (
            <div className="absolute bottom-16 right-0 w-48 bg-white/95 backdrop-blur-xl border border-zinc-200 shadow-2xl rounded-[1.5rem] py-2 flex flex-col z-50 animate-in slide-in-from-bottom-2 fade-in zoom-in-95">
              <TransitionLink
                href="/apps/invoice-generator"
                onClick={() => setIsAppsOpen(false)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-left transition-colors",
                  pathname.startsWith("/apps/invoice-generator") ? "text-black bg-white/40 shadow-sm mx-2 rounded-xl" : "text-black/70 hover:bg-white/40 mx-2 rounded-xl hover:text-black"
                )}
              >
                <FileText className="size-4" /> Invoice Generator
              </TransitionLink>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* =========================================================
   DESKTOP SIDEBAR
========================================================= */

export function DesktopSidebar() {
  const pathname = usePathname();
  const [showManageAccount, setShowManageAccount] = useState(false);
  const router = useRouter();
  const [showSuggestModal, setShowSuggestModal] = useState(false);

  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [customPhoto, setCustomPhoto] = useState<string | null>(null);

  // Overlay states
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [showForm, setShowForm] = useState(true);

  const [alertConfig, setAlertConfig] = useState<{
    message: string;
    variant: "default" | "destructive";
  }>({ message: "", variant: "default" });

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    // ... logic remains exactly the same
    const fetchCustomProfile = async (currentUser: User) => {
      try {
        const token = await currentUser.getIdToken();
        const res = await fetch(`/api/v1/me/profile`, {
          headers: { 
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true"
          },
        });
        if (res.ok) {
          const data = await res.json();
          setCustomPhoto(data.photoUrl || null);
        }
      } catch (error) {
        console.error("Failed to fetch custom profile photo", error);
      }
    };

    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchCustomProfile(currentUser);
      } else {
        setCustomPhoto(null);
      }
    });

    const handleProfileUpdate = () => {
      if (auth.currentUser) fetchCustomProfile(auth.currentUser);
    };

    window.addEventListener("userProfileUpdated", handleProfileUpdate);

    return () => {
      unsub();
      window.removeEventListener("userProfileUpdated", handleProfileUpdate);
    };
  }, []);

  const confirmLogout = async () => {
    try {
      await signOut(auth);
      sessionStorage.clear();
      localStorage.clear();
      setShowLogoutConfirm(false);
      setIsProfileOpen(false);
      router.push("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const handleProtectedAction = (actionName: string) => {
    setIsProfileOpen(false);
    if (actionName === "Help") {
      router.push("/help");
      return;
    }
    if (!user) {
      setAuthMessage(`Please sign in first to access ${actionName}.`);
      setShowForm(true);
      setShowAuthModal(true);
      return;
    }
    if (actionName === "Suggestions") {
      setShowSuggestModal(true);
    } else if (actionName === "Manage Account") {
      setShowManageAccount(true);
    } else {
      console.log(`Navigating to ${actionName}`);
    }
  };

  const handleAutoDMClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (!user) {
      setAuthMessage("First Sign-in and then connect instagram account to access this.");
      setShowForm(true);
      setShowAuthModal(true);
      return;
    }
    const result = await verifyInstagramConnection(user);
    if (!result.success) {
      setAlertConfig({ message: "Unable to verify account status. Please try again.", variant: "destructive" });
      return;
    }
    if (!result.instagramConnected) {
      setAlertConfig({ message: "You have to connect your instagram first.", variant: "destructive" });
      return;
    }
    router.push("/autodm");
  };

  const getNavItemClass = (path: string) => {
    const isActive = pathname === path;
    return cn(
      "inline-flex items-center gap-2 h-8 px-3 rounded-full text-[13px] transition-colors duration-200",
      "focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--apple-blue)] focus-visible:outline-offset-2",
      isActive
        ? "bg-[var(--apple-surface-alt)] text-[var(--apple-ink)] font-semibold"
        : "text-[var(--apple-gray)] hover:text-[var(--apple-ink)] font-medium",
    );
  };

  return (
    <>
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} message={authMessage} showForm={showForm} />
      <TopAlert message={alertConfig.message} variant={alertConfig.variant} onClose={() => setAlertConfig({ message: "", variant: "default" })} />
      <LogoutConfirmModal isOpen={showLogoutConfirm} onClose={() => setShowLogoutConfirm(false)} onConfirm={confirmLogout} />
      <SuggestUsModal isOpen={showSuggestModal} onClose={() => setShowSuggestModal(false)} onSuccess={(message) => setAlertConfig({ message, variant: "default" })} />
      <ManageProfileModal isOpen={showManageAccount} onClose={() => setShowManageAccount(false)} onSuccess={(message) => setAlertConfig({ message, variant: "default" })} onError={(message) => setAlertConfig({ message, variant: "destructive" })} />

      {isProfileOpen && (
        <div className="fixed inset-0 z-30" onClick={() => setIsProfileOpen(false)} />
      )}

      {/* Apple-globalnav-style fixed top bar (desktop only) */}
      <header style={{ top: "var(--promo-h, 0px)" }} className="font-apple hidden md:block fixed inset-x-0 z-40 bg-white/95 supports-[backdrop-filter]:bg-white/80 supports-[backdrop-filter]:backdrop-blur-md border-b border-[var(--apple-hairline)]">
        <div className="mx-auto flex h-12 max-w-5xl items-center justify-between px-6">
          {/* Brand */}
          <Link
            href="/home-page"
            aria-label="Loomingo home"
            className="flex items-center shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--apple-blue)] focus-visible:outline-offset-2 rounded"
          >
            <img
              src="/logo/Loomingo.png"
              alt="Loomingo"
              className="h-6 object-contain"
            />
          </Link>

          {/* Primary links */}
          <nav aria-label="Primary" className="flex items-center gap-1">
            <Link href="/home-page" className={getNavItemClass("/home-page")}>
              <Home className="size-4 shrink-0" aria-hidden="true" />
              <span>Home</span>
            </Link>

            <Link href="/autodm" onClick={handleAutoDMClick} className={getNavItemClass("/autodm")}>
              <MessageSquare className="size-4 shrink-0" aria-hidden="true" />
              <span>Auto-DM</span>
            </Link>

            <Link href="/store" className={getNavItemClass("/store")}>
              <ShoppingBag className="size-4 shrink-0" aria-hidden="true" />
              <span>Store</span>
            </Link>

            <Link href="/apps/invoice-generator" className={getNavItemClass("/apps/invoice-generator")}>
              <FileText className="size-4 shrink-0" aria-hidden="true" />
              <span>Invoices</span>
            </Link>
          </nav>

          {/* Profile */}
          <div className="relative shrink-0">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              aria-label="Profile menu"
              aria-expanded={isProfileOpen}
              className={cn(
                "flex items-center justify-center size-8 rounded-full transition-colors duration-200",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--apple-blue)] focus-visible:outline-offset-2",
                isProfileOpen
                  ? "bg-[var(--apple-surface-alt)] text-[var(--apple-ink)]"
                  : "text-[var(--apple-gray)] hover:text-[var(--apple-ink)]",
              )}
            >
              {customPhoto ? (
                <img src={customPhoto} alt="Profile" className="size-6 rounded-full object-cover border border-[var(--apple-hairline)]" referrerPolicy="no-referrer" />
              ) : (
                <UserCircle className="size-5" aria-hidden="true" />
              )}
            </button>

            {isProfileOpen && (
              <ProfileMenuPanel
                user={user}
                customPhoto={customPhoto}
                className="absolute right-0 top-full mt-3 animate-in fade-in zoom-in-95 slide-in-from-top-2"
                onManageAccount={() => handleProtectedAction("Manage Account")}
                onHelp={() => handleProtectedAction("Help")}
                onSuggest={() => handleProtectedAction("Suggestions")}
                onSignOut={() => { setIsProfileOpen(false); setShowLogoutConfirm(true); }}
                onSignIn={() => { setIsProfileOpen(false); setAuthMessage(""); setShowForm(true); setShowAuthModal(true); }}
              />
            )}
          </div>
        </div>
      </header>
    </>
  );
}