"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/useAuth";
import { ADMIN_OWNER_PRESET } from "@/features/auth/loginPresets";
import {
  SocialAuthButtons,
  SocialProvider,
} from "@/features/auth/SocialAuthButtons";

export default function AdminLoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user, login, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<SocialProvider | null>(null);

  const completeAdminLogin = (ownerEmail: string, providerLabel?: string) => {
    login(
      {
        ...ADMIN_OWNER_PRESET.user,
        email: ownerEmail,
      },
      `demo_token_admin_${providerLabel || "email"}`
    );
    showToast(
      providerLabel
        ? `Signed in with ${providerLabel} as Product Owner`
        : "Signed in as Product Owner",
      "success"
    );
    router.push(ADMIN_OWNER_PRESET.redirect);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      showToast("Please enter a valid admin email address", "error");
      return;
    }
    if (password.length < 6) {
      showToast("Password must be at least 6 characters", "error");
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      completeAdminLogin(trimmedEmail);
    }, 400);
  };

  const handleSocialSignIn = (provider: SocialProvider) => {
    setSocialLoading(provider);
    const providerLabel = provider === "google" ? "Google" : "Apple";
    showToast(`Verifying Product Owner ${providerLabel} account...`, "info");

    setTimeout(() => {
      setSocialLoading(null);
      const ownerEmail =
        provider === "google" ? "kishan@gelavu.in" : "kishan@icloud.com";
      completeAdminLogin(ownerEmail, providerLabel);
    }, 450);
  };

  const handleOwnerDemoSignIn = () => {
    login(ADMIN_OWNER_PRESET.user, "demo_token_admin_owner");
    showToast(`Signed in as ${ADMIN_OWNER_PRESET.user.name}`, "success");
    router.push(ADMIN_OWNER_PRESET.redirect);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#0C151E] px-4 py-10 overflow-hidden font-sans text-white">
      {/* Subtle ambient crimson/coral glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-coral/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-24 h-80 w-80 rounded-full bg-rose-500/10 blur-3xl"
      />

      <div className="relative w-full max-w-[460px]">
        {/* Main Admin Portal Card */}
        <div className="rounded-3xl border border-white/12 bg-[#14212D] p-7 sm:p-9 shadow-[0_28px_80px_rgba(0,0,0,0.6)]">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-3 mb-7">
            <GelavuLogo variant="dark" badge="ADMIN" size="md" href="/" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-coral/30 bg-coral/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-coral">
              <Lock className="w-3 h-3" />
              <span>Owner Portal</span>
            </span>
          </div>

          {/* Active Session Notice */}
          {user && (
            <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0C151E]/80 px-4 py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                  Signed in as {user.role}
                </p>
                <p className="truncate text-sm font-bold text-white">{user.name}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1 rounded-full bg-coral px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#f05648] transition-colors"
                  >
                    <LayoutDashboard className="w-3 h-3" />
                    <span>Console</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    showToast("Logged out", "info");
                  }}
                  aria-label="Log out"
                  className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Title & Role Badge */}
          <div className="mb-6">
            <div className="mb-4 inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2">
              <Crown className="w-4 h-4 text-coral" />
              <span className="text-xs font-bold text-white/90">
                Product Owner Access
              </span>
            </div>

            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-white leading-tight">
              Admin sign in
            </h1>
            <p className="mt-1.5 text-sm text-white/60 leading-relaxed">
              Dedicated login for the Gelavu Product Owner to manage tournament
              approvals, host verification, and escrow payouts.
            </p>
          </div>

          {/* Email & Password Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-bold text-white/80 mb-1.5"
              >
                Admin email address
              </label>
              <div className="flex items-center rounded-2xl border border-white/15 bg-[#0C151E] px-3.5 py-2.5 focus-within:border-coral focus-within:ring-2 focus-within:ring-coral/25 transition-all">
                <Mail className="w-4 h-4 text-white/45 mr-2.5 shrink-0" />
                <input
                  id="admin-login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="kishan@gelavu.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/30 outline-none"
                  required
                  autoFocus
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="admin-login-password"
                  className="block text-xs font-bold text-white/80"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "Owner password reset will be enabled once email backend is connected.",
                      "info"
                    )
                  }
                  className="text-[11px] font-bold text-coral hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="flex items-center rounded-2xl border border-white/15 bg-[#0C151E] px-3.5 py-2.5 focus-within:border-coral focus-within:ring-2 focus-within:ring-coral/25 transition-all">
                <Lock className="w-4 h-4 text-white/45 mr-2.5 shrink-0" />
                <input
                  id="admin-login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter owner password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/30 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="ml-2 text-white/45 hover:text-white transition-colors cursor-pointer"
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
              className="w-full rounded-full bg-coral hover:bg-[#f05648] active:scale-[0.99] disabled:opacity-60 text-white py-3.5 px-5 text-sm font-extrabold tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_rgba(255,104,91,0.3)] mt-1"
            >
              <span>{isLoading ? "Signing in..." : "Sign in to Admin Console"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-5 flex items-center">
            <div className="flex-grow border-t border-white/10" />
            <span className="mx-3 shrink-0 text-[10px] font-bold uppercase tracking-wider text-white/40">
              or continue with
            </span>
            <div className="flex-grow border-t border-white/10" />
          </div>

          {/* Google & Apple Direct Sign-In */}
          <SocialAuthButtons
            variant="dark"
            loadingProvider={socialLoading}
            onSelect={handleSocialSignIn}
          />

          {/* Compact Owner Demo Access */}
          <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-white/45 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-coral shrink-0" />
              <span>Authorized Owner only</span>
            </span>
            <button
              type="button"
              onClick={handleOwnerDemoSignIn}
              className="rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 hover:border-coral/40 px-2.5 py-1 text-[11px] font-bold text-white transition-all cursor-pointer"
            >
              Demo Owner
            </button>
          </div>
        </div>

        {/* Return to Public Site */}
        <div className="mt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/55 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to public website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
