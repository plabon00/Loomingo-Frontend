"use client";

import { useState, useEffect, useRef } from "react";
import {
  X,
  Camera,
  Loader2,
  Mail,
  CheckCircle2,
  Sparkles,
  User as UserIcon,
  Bell,
  CreditCard,
  Save,
  Edit3,
  Lock,
  Globe,
  MapPin,
  Briefcase,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { FormSafetyPromise } from "@/components/ui/privacy-promise";

type Tab = "basic" | "notifications" | "billing";

interface ManageProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (msg: string) => void;
  onError?: (msg: string) => void;
}

const CREATOR_CATEGORIES = [
  "Lifestyle & Vlog",
  "Tech & Gadgets",
  "Fashion & Beauty",
  "Fitness & Health",
  "Finance & Business",
  "Education & Tutorials",
  "Food & Cooking",
  "Travel & Photography",
  "Gaming & Entertainment",
  "Digital Art & Design",
  "Other",
];

const appleInputCls =
  "w-full h-10 px-3.5 rounded-xl border border-[#d2d2d7] bg-white text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0066cc] focus:ring-2 focus:ring-[#0066cc]/15 disabled:bg-[#f5f5f7] disabled:text-[#6e6e73] disabled:border-[#e5e5ea] disabled:cursor-not-allowed transition-all";

function IosSwitch({
  checked,
  onChange,
  disabled,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`w-[46px] h-[28px] rounded-full transition-colors duration-200 relative shrink-0 ${
        disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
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

type ProfileSnapshot = {
  name: string;
  email: string;
  phone: string;
  photoUrl: string;
  notifyWhatsapp: boolean;
  notifyEmail: boolean;
  creatorCategory: string;
  location: string;
  websiteUrl: string;
  bio: string;
};

export function ManageProfileModal({
  isOpen,
  onClose,
  onSuccess,
  onError,
}: ManageProfileModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>("basic");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [creatorCategory, setCreatorCategory] = useState("");
  const [location, setLocation] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [bio, setBio] = useState("");

  const [savedSnapshot, setSavedSnapshot] = useState<ProfileSnapshot | null>(null);

  // Fetch initial data from Backend (always opens locked in read-only view)
  useEffect(() => {
    if (!isOpen) {
      setIsEditingProfile(false);
      return;
    }

    setIsEditingProfile(false);
    const fetchUserData = async () => {
      setIsLoading(true);
      try {
        const user = auth.currentUser;
        if (!user) return;
        const token = await user.getIdToken();

        const res = await fetch(`/api/v1/me/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        });

        if (res.ok) {
          const data = await res.json();
          const loaded: ProfileSnapshot = {
            name: data.name || user.displayName || "",
            email: data.email || user.email || "",
            phone: data.phone || "",
            photoUrl: data.photoUrl || user.photoURL || "",
            notifyWhatsapp: Boolean(data.notifyWhatsapp),
            notifyEmail: Boolean(data.notifyEmail),
            creatorCategory: data.creatorCategory || "",
            location: data.location || "",
            websiteUrl: data.websiteUrl || "",
            bio: data.bio || "",
          };
          setName(loaded.name);
          setEmail(loaded.email);
          setPhone(loaded.phone);
          setPhotoUrl(loaded.photoUrl);
          setNotifyWhatsapp(loaded.notifyWhatsapp);
          setNotifyEmail(loaded.notifyEmail);
          setCreatorCategory(loaded.creatorCategory);
          setLocation(loaded.location);
          setWebsiteUrl(loaded.websiteUrl);
          setBio(loaded.bio);
          setSavedSnapshot(loaded);
        } else {
          console.error("Failed to fetch from backend");
        }
      } catch (error) {
        console.error("Failed to fetch user data", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserData();
  }, [isOpen]);

  const handleCancelEdit = () => {
    if (savedSnapshot) {
      setName(savedSnapshot.name);
      setEmail(savedSnapshot.email);
      setPhone(savedSnapshot.phone);
      setPhotoUrl(savedSnapshot.photoUrl);
      setNotifyWhatsapp(savedSnapshot.notifyWhatsapp);
      setNotifyEmail(savedSnapshot.notifyEmail);
      setCreatorCategory(savedSnapshot.creatorCategory);
      setLocation(savedSnapshot.location);
      setWebsiteUrl(savedSnapshot.websiteUrl);
      setBio(savedSnapshot.bio);
    }
    setIsEditingProfile(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditingProfile) return;
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch(
        `https://api.imgbb.com/1/upload?key=180243595d24120bf44f95066ee4384a`,
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await res.json();
      if (result.success) {
        setPhotoUrl(result.data.url);
      } else {
        onError?.("Failed to upload image.");
      }
    } catch (error) {
      console.error(error);
      onError?.("Error uploading image.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    if (!isEditingProfile) return;
    setIsSaving(true);
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();

      const payload: ProfileSnapshot = {
        email,
        name,
        phone,
        photoUrl,
        notifyWhatsapp,
        notifyEmail,
        creatorCategory,
        location,
        websiteUrl,
        bio,
      };

      const res = await fetch(`/api/v1/me/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSavedSnapshot(payload);
        setIsEditingProfile(false);
        onSuccess?.("Profile updated successfully!");
        onClose();
      } else {
        onError?.("Failed to update profile.");
      }
    } catch {
      onError?.("An error occurred while saving.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="font-apple fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#f5f5f7] text-[#1d1d1f] sm:border sm:border-[#e5e5ea] shadow-2xl relative w-full h-[90dvh] sm:h-auto sm:max-h-[88vh] sm:max-w-xl flex flex-col animate-in slide-in-from-bottom-4 sm:zoom-in-95 fade-in duration-200 overflow-hidden rounded-t-3xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Apple Settings Header */}
        <div className="bg-white/95 backdrop-blur-md px-5 sm:px-6 pt-4 pb-3.5 border-b border-[#e5e5ea] shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[19px] sm:text-[20px] font-semibold tracking-tight text-[#1d1d1f]">
                  Account Settings
                </h2>
                {activeTab !== "billing" && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      isEditingProfile
                        ? "bg-[#0066cc]/10 text-[#0066cc]"
                        : "bg-[#f5f5f7] text-[#6e6e73]"
                    }`}
                  >
                    {isEditingProfile ? (
                      <>
                        <Edit3 className="size-3" /> Editing
                      </>
                    ) : (
                      <>
                        <Lock className="size-3" /> Locked
                      </>
                    )}
                  </span>
                )}
              </div>
              <p className="text-[12px] text-[#6e6e73] mt-0.5">
                {isEditingProfile
                  ? "Make your updates below, then tap Save Changes"
                  : "Tap Update Profile below whenever you want to modify your details"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close account settings"
              className="size-8 rounded-full bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Apple iOS Segmented Control */}
          <div
            role="tablist"
            aria-label="Account settings tabs"
            className="mt-3.5 bg-[#e5e5ea]/80 p-1 rounded-xl grid grid-cols-3 gap-1"
          >
            {(
              [
                { id: "basic", label: "Profile", icon: UserIcon },
                { id: "notifications", label: "Alerts", icon: Bell },
                { id: "billing", label: "Plan", icon: CreditCard },
              ] as const
            ).map(({ id, label, icon: TabIcon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`py-1.5 px-2 rounded-[9px] text-[13px] font-medium transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    active
                      ? "bg-white text-[#1d1d1f] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                      : "text-[#6e6e73] hover:text-[#1d1d1f]"
                  }`}
                >
                  <TabIcon className="size-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Apple Settings Body */}
        <div className="flex-1 px-4 sm:px-6 py-5 overflow-y-auto custom-scrollbar">
          {isLoading ? (
            <div className="flex h-56 items-center justify-center">
              <Loader2 className="size-7 animate-spin text-[#0066cc]" />
            </div>
          ) : (
            <div className="space-y-6 pb-2">
              {/* TAB 1: PROFILE */}
              {activeTab === "basic" && (
                <>
                  {/* Profile Photo Card */}
                  <section>
                    <div className="flex items-center justify-between px-1 mb-2">
                      <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                        Profile Photo
                      </h3>
                      {!isEditingProfile && (
                        <button
                          type="button"
                          onClick={() => setIsEditingProfile(true)}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0066cc] hover:underline cursor-pointer"
                        >
                          <Edit3 className="size-3.5" /> Update Profile
                        </button>
                      )}
                    </div>

                    <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 flex items-center gap-4">
                      <div className="relative shrink-0">
                        <img
                          src={photoUrl || "https://i.ibb.co/w04Prt6/c1f64245afb2.gif"}
                          alt="Profile"
                          className="size-16 sm:size-20 rounded-full object-cover border border-[#e5e5ea]"
                          referrerPolicy="no-referrer"
                        />
                        {isEditingProfile && (
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploading}
                            aria-label="Upload profile photo"
                            className="absolute -bottom-1 -right-1 bg-[#0066cc] hover:bg-[#0077ed] text-white p-1.5 rounded-full border-2 border-white shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {isUploading ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Camera className="size-3.5" />
                            )}
                          </button>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          ref={fileInputRef}
                          onChange={handleImageUpload}
                          disabled={!isEditingProfile}
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[15px] font-semibold text-[#1d1d1f] truncate">
                            {name || "Your Account"}
                          </p>
                          {isEditingProfile && (
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              disabled={isUploading}
                              className="text-[13px] font-medium text-[#0066cc] hover:underline cursor-pointer shrink-0"
                            >
                              {isUploading ? "Uploading..." : "Change Photo"}
                            </button>
                          )}
                        </div>
                        <p className="text-[12px] text-[#6e6e73] leading-relaxed">
                          Shown in your navigation bar and account menu. Tap Update Profile to upload a new photo.
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Personal Information Grouped Rows */}
                  <section>
                    <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                      Personal Details
                    </h3>
                    <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                      <div className="p-4 space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={name}
                          disabled={!isEditingProfile}
                          onChange={(e) => setName(e.target.value)}
                          className={appleInputCls}
                          placeholder="e.g. Jane Doe"
                        />
                        <p className="text-[12px] text-[#6e6e73]">
                          Used across your account profile and personalized workspace headers.
                        </p>
                      </div>

                      <div className="p-4 space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          disabled={!isEditingProfile}
                          onChange={(e) => setPhone(e.target.value)}
                          className={appleInputCls}
                          placeholder="+91 98765 43210"
                        />
                        <p className="text-[12px] text-[#6e6e73]">
                          Used for WhatsApp order alerts and urgent account updates if enabled.
                        </p>
                      </div>

                      <div className="p-4 space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[#86868b]" />
                          <input
                            type="email"
                            value={email}
                            disabled
                            className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] text-[14px] text-[#6e6e73] outline-none cursor-not-allowed"
                          />
                        </div>
                        <p className="text-[12px] text-[#6e6e73]">
                          Linked to your sign-in provider and locked for security.
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Extended Creator Details */}
                  <section>
                    <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                      Creator Information
                    </h3>
                    <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[13px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                            <Briefcase className="size-3.5 text-[#0066cc]" />
                            Creator Niche
                          </label>
                          <select
                            value={creatorCategory}
                            disabled={!isEditingProfile}
                            onChange={(e) => setCreatorCategory(e.target.value)}
                            className={appleInputCls}
                          >
                            <option value="">Select category...</option>
                            {CREATOR_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                          <p className="text-[12px] text-[#6e6e73]">
                            Helps tailor recommendations and storefront defaults.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[13px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                            <MapPin className="size-3.5 text-[#0066cc]" />
                            City / Country
                          </label>
                          <input
                            type="text"
                            value={location}
                            disabled={!isEditingProfile}
                            onChange={(e) => setLocation(e.target.value)}
                            className={appleInputCls}
                            placeholder="e.g. Mumbai, India"
                          />
                          <p className="text-[12px] text-[#6e6e73]">
                            Shown optionally on your creator profile summary.
                          </p>
                        </div>
                      </div>

                      <div className="p-4 space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] flex items-center gap-1.5">
                          <Globe className="size-3.5 text-[#0066cc]" />
                          Website or Portfolio Link
                        </label>
                        <input
                          type="url"
                          value={websiteUrl}
                          disabled={!isEditingProfile}
                          onChange={(e) => setWebsiteUrl(e.target.value)}
                          className={appleInputCls}
                          placeholder="https://yourportfolio.com"
                        />
                        <p className="text-[12px] text-[#6e6e73]">
                          Optional personal site or media kit URL saved to your creator profile.
                        </p>
                      </div>

                      <div className="p-4 space-y-1.5">
                        <label className="text-[13px] font-medium text-[#1d1d1f] block">
                          Short Creator Bio
                        </label>
                        <textarea
                          rows={3}
                          value={bio}
                          disabled={!isEditingProfile}
                          onChange={(e) => setBio(e.target.value)}
                          placeholder="Tell brands or collaborators a line about your content..."
                          className="w-full rounded-xl border border-[#d2d2d7] bg-white p-3.5 text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0066cc] focus:ring-2 focus:ring-[#0066cc]/15 disabled:bg-[#f5f5f7] disabled:text-[#6e6e73] disabled:border-[#e5e5ea] disabled:cursor-not-allowed transition-all resize-y"
                        />
                        <p className="text-[12px] text-[#6e6e73]">
                          Stored privately in your profile and used to speed up workspace setup.
                        </p>
                      </div>
                    </div>
                  </section>
                </>
              )}

              {/* TAB 2: ALERTS / NOTIFICATIONS */}
              {activeTab === "notifications" && (
                <section>
                  <div className="flex items-center justify-between px-1 mb-2">
                    <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
                      Notification Preferences
                    </h3>
                    {!isEditingProfile && (
                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(true)}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0066cc] hover:underline cursor-pointer"
                      >
                        <Edit3 className="size-3.5" /> Update Profile
                      </button>
                    )}
                  </div>
                  <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                    <div className="p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium text-[#1d1d1f]">
                          WhatsApp Alerts
                        </p>
                        <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-relaxed">
                          Receive storefront order notifications and important account alerts directly on WhatsApp.
                        </p>
                      </div>
                      <IosSwitch
                        checked={notifyWhatsapp}
                        disabled={!isEditingProfile}
                        onChange={setNotifyWhatsapp}
                        ariaLabel="Toggle WhatsApp updates"
                      />
                    </div>

                    <div className="p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium text-[#1d1d1f]">
                          Email Updates &amp; Digest
                        </p>
                        <p className="text-[12px] text-[#6e6e73] mt-0.5 leading-relaxed">
                          Receive new Auto-DM recipes, feature releases, and creator growth tips via email.
                        </p>
                      </div>
                      <IosSwitch
                        checked={notifyEmail}
                        disabled={!isEditingProfile}
                        onChange={setNotifyEmail}
                        ariaLabel="Toggle email newsletters"
                      />
                    </div>
                  </div>
                  <p className="text-[12px] text-[#6e6e73] px-1 mt-2 leading-relaxed">
                    {isEditingProfile
                      ? "Tap Save Changes below to apply your alert settings."
                      : "Profile details and alert toggles are locked. Tap Update Profile to make changes."}
                  </p>
                </section>
              )}

              {/* TAB 3: PLAN & BILLING */}
              {activeTab === "billing" && (
                <section>
                  <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] px-1 mb-2">
                    Plan &amp; Subscription
                  </h3>
                  <div className="bg-white rounded-2xl border border-[#e5e5ea] divide-y divide-[#e5e5ea] overflow-hidden">
                    <div className="p-5 flex items-start gap-3.5">
                      <span className="size-10 rounded-xl bg-[#0066cc]/10 text-[#0066cc] flex items-center justify-center shrink-0">
                        <Sparkles className="size-5" />
                      </span>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-[15px] font-semibold text-[#1d1d1f]">
                            Loomingo Beta Access
                          </h4>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#34c759]/12 text-[#1f9d45] text-[11px] font-semibold px-2 py-0.5">
                            <CheckCircle2 className="size-3" /> Active
                          </span>
                        </div>
                        <p className="text-[13px] text-[#6e6e73] leading-relaxed">
                          Paid subscriptions will launch soon. During Beta, all Auto-DM automations, Storefront tools, and Invoice Generator templates remain unlocked at no cost.
                        </p>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 flex items-center justify-between text-[13px]">
                      <span className="text-[#6e6e73]">Current Billing Cycle</span>
                      <span className="font-medium text-[#1d1d1f]">Free Beta Period</span>
                    </div>
                  </div>
                </section>
              )}

              <FormSafetyPromise />
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="bg-white/95 backdrop-blur-md px-5 sm:px-6 py-4 border-t border-[#e5e5ea] flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-[#86868b] hidden sm:block">
            {activeTab === "billing"
              ? "No billing action required while Beta is active."
              : isEditingProfile
                ? "Saving syncs updates directly to your Loomingo database."
                : "Editing is locked to protect against accidental changes."}
          </p>

          <div className="flex items-center gap-2 ml-auto">
            {activeTab === "billing" ? (
              <button
                type="button"
                onClick={onClose}
                className="px-5 h-10 rounded-full bg-[#0066cc] hover:bg-[#0077ed] text-white text-[13px] font-medium transition-colors cursor-pointer"
              >
                Done
              </button>
            ) : !isEditingProfile ? (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 h-10 rounded-full text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(true)}
                  disabled={isLoading}
                  className="px-5 h-10 rounded-full bg-[#0066cc] hover:bg-[#0077ed] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Edit3 className="size-3.5" />
                  <span>Update Profile</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                  className="px-4 h-10 rounded-full text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isLoading || isSaving || isUploading}
                  className="px-5 h-10 rounded-full bg-[#0066cc] hover:bg-[#0077ed] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="size-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
