"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, ShieldCheck, LogOut, LayoutDashboard } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useAuth } from "@/hooks/useAuth";
import {
  PublicLoginRole,
  PUBLIC_QUICK_USERS,
  PUBLIC_ROLE_CARDS,
} from "@/features/auth/loginPresets";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole: PublicLoginRole =
    searchParams.get("role") === "host" ? "host" : "player";

  const { showToast } = useToast();
  const { user, login, logout } = useAuth();
  const [role, setRole] = useState<PublicLoginRole>(initialRole);
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const selectedCard =
    PUBLIC_ROLE_CARDS.find((r) => r.id === role) || PUBLIC_ROLE_CARDS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.trim().replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      showToast("Please enter a valid 10-digit Indian mobile number", "error");
      return;
    }

    setIsLoading(true);
    showToast(`Sending 6-digit OTP to +91 ${cleanPhone}...`, "info");

    setTimeout(() => {
      setIsLoading(false);
      router.push(
        `/verify-otp?phone=${encodeURIComponent(cleanPhone)}&mode=${selectedCard.mode}`
      );
    }, 450);
  };

  const handleQuickSignIn = (preset: (typeof PUBLIC_QUICK_USERS)[number]) => {
    login(preset.user, `demo_token_${preset.user.role.toLowerCase()}`);
    showToast(`Signed in as ${preset.user.name}`, "success");
    router.push(preset.redirect);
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
      <div className="relative w-full max-w-[460px] rounded-3xl bg-white text-navy p-7 sm:p-9 shadow-[0_24px_70px_rgba(0,0,0,0.4)] border border-white/20">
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

        {/* Heading */}
        <div>
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.16em] text-coral">
            Sign in to Gelavu
          </span>
          <h1 className="mt-1.5 text-2xl sm:text-[28px] font-black tracking-tight text-navy leading-tight">
            Choose how you want to sign in
          </h1>
          <p className="mt-1.5 text-sm text-navy/60 leading-relaxed">
            Select your account type and verify with your mobile number.
          </p>
        </div>

        {/* Two Public Role Options: Player & Host */}
        <div className="grid grid-cols-2 gap-3 my-6" role="radiogroup" aria-label="Account type">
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
                className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[124px] ${
                  active
                    ? "border-navy bg-navy text-white shadow-lg"
                    : "border-navy/10 bg-[#F8F5EF] hover:border-navy/25 hover:bg-[#F4EDE0] text-navy"
                }`}
              >
                <div className="flex items-center justify-between w-full mb-3">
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

        {/* Mobile Number Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="public-login-phone"
              className="block text-xs font-bold text-navy mb-1.5"
            >
              Mobile number
            </label>
            <div className="flex items-center rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 px-4 py-3 focus-within:border-navy focus-within:bg-white focus-within:ring-2 focus-within:ring-coral/20 transition-all">
              <span className="text-sm font-bold text-navy/60 mr-3 pr-3 border-r border-navy/15 select-none">
                +91
              </span>
              <input
                id="public-login-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="98765 43210"
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                className="w-full bg-transparent text-sm font-semibold text-navy placeholder:text-navy/35 outline-none"
                required
                autoFocus
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-full bg-coral hover:bg-[#f05648] active:scale-[0.99] disabled:opacity-60 text-white py-3.5 px-5 text-sm font-extrabold tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_rgba(255,104,91,0.3)]"
          >
            <span>
              {isLoading ? "Sending OTP..." : `Continue as ${selectedCard.title}`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Access (Player & Host only) */}
        <div className="mt-6 pt-5 border-t border-navy/10">
          <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-navy/45 mb-2.5 text-center">
            Quick demo access
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            {PUBLIC_QUICK_USERS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleQuickSignIn(preset)}
                className="rounded-xl border border-navy/12 bg-[#F8F5EF] hover:bg-navy hover:text-white hover:border-navy px-3 py-2.5 text-xs font-bold text-navy transition-all cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Security Note */}
        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-navy/50">
          <ShieldCheck className="w-4 h-4 text-coral shrink-0" />
          <span>Secured with 6-digit SMS OTP · Your number stays private</span>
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
