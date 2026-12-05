"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useAuth } from "@/hooks/useAuth";
import {
  PublicLoginRole,
  PUBLIC_QUICK_USERS,
  PUBLIC_ROLE_CARDS,
} from "@/features/auth/loginPresets";
import {
  SocialAuthButtons,
  SocialProvider,
} from "@/features/auth/SocialAuthButtons";

function getSafeNextPath(rawNext: string | null): string | null {
  if (!rawNext) return null;
  if (!rawNext.startsWith("/") || rawNext.startsWith("//")) return null;
  return rawNext;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam: PublicLoginRole =
    searchParams.get("role") === "host" ? "host" : "player";
  const safeNext = getSafeNextPath(searchParams.get("next"));
  const isHostGate = Boolean(safeNext && safeNext.startsWith("/host"));

  const { showToast } = useToast();
  const { user, login, logout } = useAuth();
  const [role, setRole] = useState<PublicLoginRole>(roleParam);
  const [prevRoleParam, setPrevRoleParam] = useState<PublicLoginRole>(roleParam);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<SocialProvider | null>(null);

  if (prevRoleParam !== roleParam) {
    setPrevRoleParam(roleParam);
    setRole(roleParam);
  }

  const selectedCard =
    PUBLIC_ROLE_CARDS.find((r) => r.id === role) || PUBLIC_ROLE_CARDS[0];

  const completeLogin = (userEmail: string, providerLabel?: string) => {
    const isHost = role === "host";
    const displayName = userEmail.split("@")[0] || (isHost ? "Host" : "Player");
    const formattedName = displayName
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    login(
      {
        id: isHost ? "u-host-email" : "u-player-email",
        name: formattedName,
        email: userEmail,
        phone: "",
        role: isHost ? "HOST" : "PLAYER",
        roles: isHost ? ["PLAYER", "HOST"] : ["PLAYER"],
        active_mode: isHost ? "HOST" : "PLAY",
        city: "Bengaluru",
        organizationName: isHost ? `${formattedName} Club` : undefined,
      },
      `demo_token_${role}_${providerLabel || "email"}`
    );

    showToast(
      providerLabel
        ? `Signed in with ${providerLabel} as ${selectedCard.title}`
        : `Welcome back, ${formattedName}`,
      "success"
    );
    const destination = isHost
      ? safeNext && safeNext.startsWith("/host")
        ? safeNext
        : "/host"
      : safeNext &&
          !safeNext.startsWith("/host") &&
          !safeNext.startsWith("/admin")
        ? safeNext
        : "/tournaments";
    router.push(destination);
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
      completeLogin(trimmedEmail);
    }, 400);
  };

  const handleSocialSignIn = (provider: SocialProvider) => {
    setSocialLoading(provider);
    const providerLabel = provider === "google" ? "Google" : "Apple";
    showToast(`Continuing with ${providerLabel} as ${selectedCard.title}...`, "info");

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
      completeLogin(demoEmail, providerLabel);
    }, 450);
  };

  const handleQuickSignIn = (preset: (typeof PUBLIC_QUICK_USERS)[number]) => {
    login(preset.user, `demo_token_${preset.user.role.toLowerCase()}`);
    showToast(`Signed in as ${preset.user.name}`, "success");
    const destination =
      preset.id === "host" && safeNext && safeNext.startsWith("/host")
        ? safeNext
        : preset.redirect;
    router.push(destination);
  };

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "HOST"
        ? "/host"
        : user?.role === "UMPIRE"
          ? "/umpire"
          : "/tournaments";

  return (
    <div className="relative flex min-h-[calc(100vh-4.5rem)] items-center justify-center bg-navy px-4 py-10 sm:py-14 overflow-hidden font-sans">
      {/* Subtle ambient court lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 h-80 w-80 rounded-full bg-coral/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-cream/10 blur-3xl"
      />

      {/* Clean High-Contrast Card */}
      <div className="relative w-full max-w-[480px] rounded-3xl bg-white text-navy p-7 sm:p-9 shadow-[0_24px_70px_rgba(0,0,0,0.4)] border border-white/20">
        {/* Brand */}
        <div className="flex items-center justify-between mb-6">
          <GelavuLogo variant="light" size="md" href="/" />
          <Link
            href="/"
            className="text-xs font-semibold text-navy/55 hover:text-navy transition-colors"
          >
            Back to home
          </Link>
        </div>

        {/* Active Session Banner */}
        {user && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-navy/10 bg-[#F8F5EF] px-4 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-navy/50">
                Signed in as {user.role}
              </p>
              <p className="truncate text-sm font-extrabold text-navy">{user.name}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-1 rounded-full bg-navy px-3 py-1.5 text-[11px] font-bold text-white hover:bg-navy/90 transition-colors"
              >
                <LayoutDashboard className="w-3 h-3" />
                <span>Open</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  showToast("Logged out", "info");
                }}
                aria-label="Log out"
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Host Access Gate Notice */}
        {isHostGate && (
          <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-coral/25 bg-coral/10 px-4 py-3 text-xs text-navy">
            <Lock className="w-4 h-4 text-coral shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-navy">Host sign-in required</p>
              <p className="text-navy/70 mt-0.5 leading-snug">
                Sign in with a Host account to access the Host Studio.
              </p>
            </div>
          </div>
        )}

        {/* Heading */}
        <div>
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.16em] text-coral">
            Sign in to Gelavu
          </span>
          <h1 className="mt-1.5 text-2xl sm:text-[28px] font-black tracking-tight text-navy leading-tight">
            Choose how you want to sign in
          </h1>
          <p className="mt-1.5 text-sm text-navy/60 leading-relaxed">
            Pick Player or Host, then sign in with email, Google, or Apple.
          </p>
        </div>

        {/* Two Public Role Options: Player & Host */}
        <div
          className="grid grid-cols-2 gap-3 my-6"
          role="radiogroup"
          aria-label="Account type"
        >
          {PUBLIC_ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const active = role === card.id;
            return (
              <button
                key={card.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setRole(card.id)}
                className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[118px] ${
                  active
                    ? "border-navy bg-navy text-white shadow-lg"
                    : "border-navy/10 bg-[#F8F5EF] hover:border-navy/25 hover:bg-[#F4EDE0] text-navy"
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                      active
                        ? "bg-white/12 text-coral"
                        : "bg-white text-navy/70 shadow-2xs"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border transition-all ${
                      active
                        ? "border-coral bg-coral text-white"
                        : "border-navy/20 bg-white"
                    }`}
                  >
                    {active && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                </div>

                <div>
                  <strong className="block text-sm font-black tracking-tight">
                    {card.title}
                  </strong>
                  <small
                    className={`mt-0.5 block text-[11px] leading-snug font-medium ${
                      active ? "text-white/75" : "text-navy/60"
                    }`}
                  >
                    {card.subtitle}
                  </small>
                </div>
              </button>
            );
          })}
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="public-login-email"
              className="block text-xs font-bold text-navy mb-1.5"
            >
              Email address
            </label>
            <div className="flex items-center rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 px-3.5 py-2.5 focus-within:border-navy focus-within:bg-white focus-within:ring-2 focus-within:ring-coral/20 transition-all">
              <Mail className="w-4 h-4 text-navy/45 mr-2.5 shrink-0" />
              <input
                id="public-login-email"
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
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="public-login-password"
                className="block text-xs font-bold text-navy"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() =>
                  showToast(
                    "Password reset will be enabled once email backend is connected.",
                    "info"
                  )
                }
                className="text-[11px] font-bold text-coral hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <div className="flex items-center rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 px-3.5 py-2.5 focus-within:border-navy focus-within:bg-white focus-within:ring-2 focus-within:ring-coral/20 transition-all">
              <Lock className="w-4 h-4 text-navy/45 mr-2.5 shrink-0" />
              <input
                id="public-login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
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
            className="w-full rounded-full bg-coral hover:bg-[#f05648] active:scale-[0.99] disabled:opacity-60 text-white py-3.5 px-5 text-sm font-extrabold tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_rgba(255,104,91,0.3)] mt-1"
          >
            <span>
              {isLoading ? "Signing in..." : `Sign in as ${selectedCard.title}`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-5 flex items-center">
          <div className="flex-grow border-t border-navy/10" />
          <span className="mx-3 shrink-0 text-[11px] font-bold uppercase tracking-wider text-navy/40">
            or continue with
          </span>
          <div className="flex-grow border-t border-navy/10" />
        </div>

        {/* Google & Apple Direct Sign-In */}
        <SocialAuthButtons
          variant="light"
          loadingProvider={socialLoading}
          onSelect={handleSocialSignIn}
        />

        {/* Compact Quick Demo Footer */}
        <div className="mt-5 pt-4 border-t border-navy/10 flex items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-navy/45 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-coral shrink-0" />
            <span>Quick demo:</span>
          </span>
          <div className="flex items-center gap-2">
            {PUBLIC_QUICK_USERS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleQuickSignIn(preset)}
                className="rounded-lg border border-navy/12 bg-[#F8F5EF] hover:bg-navy hover:text-white hover:border-navy px-2.5 py-1 text-[11px] font-bold text-navy transition-all cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-4.5rem)] items-center justify-center bg-navy text-xs font-semibold text-white/60">
          Loading sign in...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
