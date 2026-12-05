"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Lock,
  LogOut,
  ShieldCheck,
  LayoutDashboard,
} from "lucide-react";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/useAuth";
import { ADMIN_OWNER_PRESET } from "@/features/auth/loginPresets";

export default function AdminLoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user, login, logout } = useAuth();
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.trim().replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      showToast("Please enter a valid 10-digit Indian mobile number", "error");
      return;
    }

    setIsLoading(true);
    showToast(`Sending Product Owner OTP to +91 ${cleanPhone}...`, "info");

    setTimeout(() => {
      setIsLoading(false);
      router.push(`/verify-otp?phone=${encodeURIComponent(cleanPhone)}&mode=ADMIN`);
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

      <div className="relative w-full max-w-[440px]">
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

          {/* Mobile OTP Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-login-phone"
                className="block text-xs font-bold text-white/80 mb-1.5"
              >
                Authorized mobile number
              </label>
              <div className="flex items-center rounded-2xl border border-white/15 bg-[#0C151E] px-4 py-3 focus-within:border-coral focus-within:ring-2 focus-within:ring-coral/25 transition-all">
                <span className="text-sm font-bold text-white/55 mr-3 pr-3 border-r border-white/15 select-none">
                  +91
                </span>
                <input
                  id="admin-login-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="99000 11122"
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/30 outline-none"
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
              <span>{isLoading ? "Sending OTP..." : "Continue with OTP"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Direct Product Owner Demo Sign-In */}
          <div className="mt-6 pt-5 border-t border-white/10">
            <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-white/45 mb-2.5 text-center">
              Quick owner access (demo)
            </span>
            <button
              type="button"
              onClick={handleOwnerDemoSignIn}
              className="w-full rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 hover:border-coral/40 px-4 py-2.5 text-xs font-bold text-white transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-coral" />
              <span>Sign in as Product Owner</span>
            </button>
          </div>

          {/* Security Footer */}
          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-white/45">
            <ShieldCheck className="w-4 h-4 text-coral shrink-0" />
            <span>Restricted to authorized Product Owner accounts</span>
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
