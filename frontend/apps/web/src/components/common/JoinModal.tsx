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
  User as UserIcon,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useAuth } from "@/hooks/useAuth";
import { authApi, type AuthApiResponse } from "@/lib/api";
import { mapBackendUser } from "@/store/auth-store";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";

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
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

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

  const finalizeBackendAuth = async (res: AuthApiResponse, label?: string) => {
    const activeToken = res.accessToken;
    let rawUser = res.user;
    const isHost = role === "host";
    const roles = Array.isArray(rawUser.roles)
      ? rawUser.roles.map((r) => String(r).toUpperCase())
      : [];

    if (isHost && !roles.includes("ADMIN") && rawUser.active_mode !== "HOST") {
      const switched = await authApi.switchMode("HOST", activeToken);
      if (switched.ok && switched.data) {
        rawUser = switched.data.user;
      }
    }

    const mappedUser = mapBackendUser(rawUser);
    login(mappedUser, activeToken);
    onClose();

    showToast(
      label
        ? `Signed in with ${label} as ${mappedUser.name}`
        : isLogin
          ? `Welcome back, ${mappedUser.name}`
          : `Account created! Welcome, ${mappedUser.name}`,
      "success"
    );

    if ((mappedUser.roles ?? []).includes("ADMIN")) {
      router.push("/boss");
    } else if (isHost || mappedUser.active_mode === "HOST") {
      router.push("/host");
    } else {
      router.push("/tournaments");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      showToast("Please enter a valid email address", "error");
      return;
    }
    if (!isLogin && fullName.trim().length < 2) {
      showToast("Please enter your full name", "error");
      return;
    }
    if (isLogin ? password.length < 1 : password.length < 8) {
      showToast(
        isLogin ? "Please enter your password" : "Password must be at least 8 characters",
        "error"
      );
      return;
    }
    if (!isLogin && password !== confirmPassword) {
      showToast("Passwords do not match", "error");
      return;
    }

    setIsLoading(true);
    const response = isLogin
      ? await authApi.login({ email: trimmedEmail, password })
      : await authApi.register({
          email: trimmedEmail,
          name: fullName.trim(),
          password,
          mode: role === "host" ? "HOST" : "PLAY",
        });
    setIsLoading(false);

    if (!response.ok || !response.data) {
      showToast(response.error || "Authentication failed", "error");
      return;
    }
    await finalizeBackendAuth(response.data);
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
        className="nh-light-card [color-scheme:light] relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-white border border-white/15 p-6 sm:p-8 shadow-[0_32px_90px_rgba(0,0,0,0.75)] text-[#0f1320] animate-[fade-up_0.3s_cubic-bezier(0.22,1,0.36,1)_both]"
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
          className="absolute right-5 top-5 p-2 rounded-full text-[#0f1320]/50 hover:text-[#0f1320] hover:bg-[#f3f4f6] transition-colors cursor-pointer z-10 flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Official Gelavu Logo */}
        <GelavuLogo variant="light" size="md" href="" className="mb-4" />

        {/* Mode Switcher Tabs */}
        <div className="inline-flex rounded-full bg-[#f3f4f6] p-1 border border-[#0f1320]/10 text-xs font-bold mb-4">
          <button
            type="button"
            onClick={() => setModalMode("login")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full transition-all cursor-pointer ${
              isLogin
                ? "bg-[#0f1320] text-[#ffc300] shadow-sm font-bold"
                : "text-[#0f1320]/60 hover:text-[#0f1320]"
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
                ? "bg-[#0f1320] text-[#ffc300] shadow-sm font-bold"
                : "text-[#0f1320]/60 hover:text-[#0f1320]"
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Join Gelavu</span>
          </button>
        </div>

        {/* Heading */}
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0f1320]/55 block">
            {isLogin ? "Welcome back" : "Your game starts here"}
          </span>
          <h2 className="text-2xl font-bold text-[#0f1320] tracking-tight mt-1">
            {isLogin ? "Sign in to your account" : "Create your account"}
          </h2>
          <p className="text-xs sm:text-sm text-[#0f1320]/65 mt-1 leading-relaxed">
            Pick Player or Host, then continue with Google or email.
          </p>
        </div>

        {/* Two Public Role Cards: Player & Host */}
        <div className="grid grid-cols-2 gap-3 my-4">
          <button
            type="button"
            onClick={() => setRole("player")}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
              role === "player"
                ? "border-[#0f1320] bg-[#0f1320] text-white shadow-md"
                : "border-[#0f1320]/12 bg-[#f6f7f9] hover:border-[#0f1320]/30 text-[#0f1320]"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Trophy className={`w-4 h-4 ${role === "player" ? "text-[#ffc300]" : "text-[#0f1320]/60"}`} />
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                  role === "player"
                    ? "border-[#ffc300] bg-[#ffc300] text-[#06070a]"
                    : "border-[#0f1320]/20 bg-white"
                }`}
              >
                {role === "player" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
            </div>
            <div>
              <strong className="block text-sm font-bold">Player</strong>
              <small
                className={`text-[11px] block mt-0.5 leading-snug ${
                  role === "player" ? "text-white/75" : "text-[#0f1320]/60"
                }`}
              >
                Find events &amp; track rank
              </small>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setRole("host")}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
              role === "host"
                ? "border-[#0f1320] bg-[#0f1320] text-white shadow-md"
                : "border-[#0f1320]/12 bg-[#f6f7f9] hover:border-[#0f1320]/30 text-[#0f1320]"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Building2 className={`w-4 h-4 ${role === "host" ? "text-[#ffc300]" : "text-[#0f1320]/60"}`} />
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                  role === "host"
                    ? "border-[#ffc300] bg-[#ffc300] text-[#06070a]"
                    : "border-[#0f1320]/20 bg-white"
                }`}
              >
                {role === "host" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
            </div>
            <div>
              <strong className="block text-sm font-bold">Host</strong>
              <small
                className={`text-[11px] block mt-0.5 leading-snug ${
                  role === "host" ? "text-white/75" : "text-[#0f1320]/60"
                }`}
              >
                Create &amp; run tournaments
              </small>
            </div>
          </button>
        </div>

        {/* Google Sign-In */}
        <GoogleSignInButton
          mode={role === "host" ? "HOST" : "PLAY"}
          disabled={isLoading}
          onSuccess={(res) => void finalizeBackendAuth(res, "Google")}
        />

        {/* Divider */}
        <div className="relative my-4 flex items-center">
          <div className="flex-grow border-t border-[#0f1320]/12" />
          <span className="mx-3 shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#0f1320]/45">
            or with email
          </span>
          <div className="flex-grow border-t border-[#0f1320]/12" />
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {!isLogin && (
            <div>
              <label className="block text-xs font-bold text-[#0f1320] mb-1.5">
                Full name
              </label>
              <div className="flex items-center rounded-2xl border border-[#0f1320]/15 bg-[#f6f7f9] px-3.5 py-2.5 focus-within:bg-white focus-within:border-[#0f1320] transition-all">
                <UserIcon className="w-4 h-4 text-[#0f1320]/45 mr-2.5 shrink-0" />
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="Arjun Rao"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[#0f1320] placeholder:text-[#0f1320]/40 outline-none"
                  required
                />
              </div>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-[#0f1320] mb-1.5">
              Email address
            </label>
            <div className="flex items-center rounded-2xl border border-[#0f1320]/15 bg-[#f6f7f9] px-3.5 py-2.5 focus-within:bg-white focus-within:border-[#0f1320] transition-all">
              <Mail className="w-4 h-4 text-[#0f1320]/45 mr-2.5 shrink-0" />
              <input
                type="email"
                autoComplete="email"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-[#0f1320] placeholder:text-[#0f1320]/40 outline-none"
                required
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0f1320] mb-1.5">
              Password
            </label>
            <div className="flex items-center rounded-2xl border border-[#0f1320]/15 bg-[#f6f7f9] px-3.5 py-2.5 focus-within:bg-white focus-within:border-[#0f1320] transition-all">
              <Lock className="w-4 h-4 text-[#0f1320]/45 mr-2.5 shrink-0" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete={isLogin ? "current-password" : "new-password"}
                placeholder={isLogin ? "Enter your password" : "Min 8 characters"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-[#0f1320] placeholder:text-[#0f1320]/40 outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="ml-2 text-[#0f1320]/45 hover:text-[#0f1320] transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {!isLogin && (
            <div>
              <label className="block text-xs font-bold text-[#0f1320] mb-1.5">
                Confirm password
              </label>
              <div
                className={`flex items-center rounded-2xl border bg-[#f6f7f9] px-3.5 py-2.5 focus-within:bg-white transition-all ${
                  confirmPassword && confirmPassword !== password
                    ? "border-rose-400 focus-within:border-rose-500"
                    : "border-[#0f1320]/15 focus-within:border-[#0f1320]"
                }`}
              >
                <Lock className="w-4 h-4 text-[#0f1320]/45 mr-2.5 shrink-0" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[#0f1320] placeholder:text-[#0f1320]/40 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  className="ml-2 text-[#0f1320]/45 hover:text-[#0f1320] transition-colors cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {confirmPassword && confirmPassword !== password && (
                <p className="mt-1 text-xs font-semibold text-rose-500">
                  Passwords do not match
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00] hover:brightness-105 active:scale-[0.99] disabled:opacity-60 text-[#06070a] py-3.5 px-5 text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_28px_rgba(255,180,0,0.3)]"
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

        {/* Bottom Switcher */}
        <div className="text-center pt-4">
          {isLogin ? (
            <button
              type="button"
              onClick={() => setModalMode("join")}
              className="text-xs text-[#0f1320]/65 hover:text-[#0f1320] transition-colors font-medium cursor-pointer"
            >
              New to Gelavu? <strong className="text-[#0f1320] underline">Create an account</strong>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setModalMode("login")}
              className="text-xs text-[#0f1320]/65 hover:text-[#0f1320] transition-colors font-medium cursor-pointer"
            >
              Already have an account? <strong className="text-[#0f1320] underline">Log in here</strong>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
