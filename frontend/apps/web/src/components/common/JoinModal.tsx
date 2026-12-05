"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Trophy,
  Building2,
  Check,
  ArrowRight,
  LogIn,
  UserPlus,
  Mail,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useAuth } from "@/hooks/useAuth";
import {
  SocialAuthButtons,
  SocialProvider,
} from "@/features/auth/SocialAuthButtons";

export interface JoinModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRole?: "player" | "host";
  initialMode?: "join" | "login";
}

export function JoinModal({
  isOpen,
  onClose,
  defaultRole = "player",
  initialMode = "join",
}: JoinModalProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { login } = useAuth();
  const [modalMode, setModalMode] = useState<"join" | "login">(initialMode);
  const [prevInitialMode, setPrevInitialMode] = useState(initialMode);
  const [role, setRole] = useState<"player" | "host">(defaultRole);
  const [prevDefaultRole, setPrevDefaultRole] = useState(defaultRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<SocialProvider | null>(null);

  if (prevInitialMode !== initialMode) {
    setPrevInitialMode(initialMode);
    setModalMode(initialMode);
  }

  if (prevDefaultRole !== defaultRole) {
    setPrevDefaultRole(defaultRole);
    setRole(defaultRole);
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isLogin = modalMode === "login";
  const roleLabel = role === "host" ? "Host" : "Player";

  const completeAuth = (userEmail: string, providerLabel?: string) => {
    const isHost = role === "host";
    const displayName = (userEmail.split("@")[0] || roleLabel)
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    login(
      {
        id: isHost ? "u-host-email" : "u-player-email",
        name: displayName,
        email: userEmail,
        phone: "",
        role: isHost ? "HOST" : "PLAYER",
        roles: isHost ? ["PLAYER", "HOST"] : ["PLAYER"],
        active_mode: isHost ? "HOST" : "PLAY",
        city: "Bengaluru",
        organizationName: isHost ? `${displayName} Club` : undefined,
      },
      `demo_token_${role}_${providerLabel || "email"}`
    );

    onClose();
    showToast(
      providerLabel
        ? `Signed in with ${providerLabel} as ${roleLabel}`
        : isLogin
          ? `Welcome back, ${displayName}`
          : `Account created as ${roleLabel}`,
      "success"
    );

    if (!isLogin) {
      router.push(`/onboarding?mode=${isHost ? "HOST" : "PLAY"}`);
    } else {
      router.push(isHost ? "/host" : "/tournaments");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      showToast("Please enter a valid email address", "error");
      return;
    }
    if (password.length < 6) {
      showToast("Password must be at least 6 characters", "error");
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      completeAuth(trimmedEmail);
    }, 400);
  };

  const handleSocialSignIn = (provider: SocialProvider) => {
    setSocialLoading(provider);
    const providerLabel = provider === "google" ? "Google" : "Apple";
    showToast(`Continuing with ${providerLabel} as ${roleLabel}...`, "info");

    setTimeout(() => {
      setSocialLoading(null);
      const demoEmail =
        provider === "google"
          ? role === "host"
            ? "host.academy@gmail.com"
            : "player.gelavu@gmail.com"
          : role === "host"
            ? "host.academy@icloud.com"
            : "player.gelavu@icloud.com";
      completeAuth(demoEmail, providerLabel);
    }, 450);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-in overflow-y-auto"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-white border border-navy/10 p-6 sm:p-8 shadow-2xl text-navy"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }}
          type="button"
          aria-label="Close dialog"
          title="Close dialog"
          className="absolute right-5 top-5 p-2 rounded-full text-navy/50 hover:text-navy hover:bg-[#F8F5EF] transition-colors cursor-pointer z-10 flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Official Gelavu Logo */}
        <GelavuLogo variant="light" size="md" href="" className="mb-4" />

        {/* Mode Switcher Tabs */}
        <div className="inline-flex rounded-full bg-[#F8F5EF] p-1 border border-navy/10 text-xs font-bold mb-4">
          <button
            type="button"
            onClick={() => setModalMode("login")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full transition-all cursor-pointer ${
              isLogin
                ? "bg-navy text-white shadow-sm font-black"
                : "text-navy/60 hover:text-navy"
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Log in</span>
          </button>
          <button
            type="button"
            onClick={() => setModalMode("join")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full transition-all cursor-pointer ${
              !isLogin
                ? "bg-navy text-white shadow-sm font-black"
                : "text-navy/60 hover:text-navy"
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Join Gelavu</span>
          </button>
        </div>

        {/* Heading */}
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-coral block">
            {isLogin ? "Welcome back" : "Your game starts here"}
          </span>
          <h2 className="text-2xl font-black text-navy tracking-tight mt-1">
            {isLogin ? "Sign in to your account" : "Create your account"}
          </h2>
          <p className="text-xs text-navy/60 mt-1 leading-relaxed">
            Pick Player or Host, then continue with email, Google, or Apple.
          </p>
        </div>

        {/* Two Public Role Cards: Player & Host */}
        <div className="grid grid-cols-2 gap-3 my-4">
          <button
            type="button"
            onClick={() => setRole("player")}
            className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
              role === "player"
                ? "border-navy bg-navy text-white shadow-md"
                : "border-navy/10 bg-[#F8F5EF] hover:border-navy/25 hover:bg-[#F4EDE0] text-navy"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Trophy className={`w-4 h-4 ${role === "player" ? "text-coral" : "text-navy/60"}`} />
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                  role === "player"
                    ? "border-coral bg-coral text-white"
                    : "border-navy/20 bg-white"
                }`}
              >
                {role === "player" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
            </div>
            <div>
              <strong className="block text-sm font-black">Player</strong>
              <small
                className={`text-[11px] block mt-0.5 leading-snug ${
                  role === "player" ? "text-white/75" : "text-navy/60"
                }`}
              >
                Find events &amp; track rank
              </small>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setRole("host")}
            className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
              role === "host"
                ? "border-navy bg-navy text-white shadow-md"
                : "border-navy/10 bg-[#F8F5EF] hover:border-navy/25 hover:bg-[#F4EDE0] text-navy"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Building2 className={`w-4 h-4 ${role === "host" ? "text-coral" : "text-navy/60"}`} />
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                  role === "host"
                    ? "border-coral bg-coral text-white"
                    : "border-navy/20 bg-white"
                }`}
              >
                {role === "host" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
            </div>
            <div>
              <strong className="block text-sm font-black">Host</strong>
              <small
                className={`text-[11px] block mt-0.5 leading-snug ${
                  role === "host" ? "text-white/75" : "text-navy/60"
                }`}
              >
                Create &amp; run tournaments
              </small>
            </div>
          </button>
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-navy mb-1">
              Email address
            </label>
            <div className="flex items-center rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 px-3.5 py-2.5 focus-within:border-navy focus-within:bg-white focus-within:ring-2 focus-within:ring-coral/20 transition-all">
              <Mail className="w-4 h-4 text-navy/45 mr-2.5 shrink-0" />
              <input
                type="email"
                autoComplete="email"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-navy placeholder:text-navy/35 outline-none"
                required
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-navy mb-1">
              Password
            </label>
            <div className="flex items-center rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 px-3.5 py-2.5 focus-within:border-navy focus-within:bg-white focus-within:ring-2 focus-within:ring-coral/20 transition-all">
              <Lock className="w-4 h-4 text-navy/45 mr-2.5 shrink-0" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete={isLogin ? "current-password" : "new-password"}
                placeholder={isLogin ? "Enter your password" : "Create a password (min 6 chars)"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-navy placeholder:text-navy/35 outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="ml-2 text-navy/45 hover:text-navy transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || socialLoading !== null}
            className="w-full rounded-full bg-coral hover:bg-[#f05648] active:scale-[0.99] disabled:opacity-60 text-white py-3 px-5 text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_rgba(255,104,91,0.3)]"
          >
            <span>
              {isLoading
                ? isLogin
                  ? "Signing in..."
                  : "Creating account..."
                : isLogin
                  ? `Sign in as ${roleLabel}`
                  : `Continue as ${roleLabel}`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-4 flex items-center">
          <div className="flex-grow border-t border-navy/10" />
          <span className="mx-3 shrink-0 text-[10px] font-bold uppercase tracking-wider text-navy/40">
            or continue with
          </span>
          <div className="flex-grow border-t border-navy/10" />
        </div>

        {/* Google & Apple */}
        <SocialAuthButtons
          variant="light"
          loadingProvider={socialLoading}
          onSelect={handleSocialSignIn}
        />

        {/* Bottom Switcher */}
        <div className="text-center pt-4">
          {isLogin ? (
            <button
              type="button"
              onClick={() => setModalMode("join")}
              className="text-xs text-navy/60 hover:text-navy transition-colors font-medium cursor-pointer"
            >
              New to Gelavu? <strong className="text-navy underline">Create an account</strong>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setModalMode("login")}
              className="text-xs text-navy/60 hover:text-navy transition-colors font-medium cursor-pointer"
            >
              Already have an account? <strong className="text-navy underline">Log in here</strong>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
