"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, ArrowLeft, ArrowRight, RotateCw, Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { GelavuLogo } from "@/components/common/GelavuLogo";

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const phone = searchParams.get("phone") || "9876543210";
  const rawMode = searchParams.get("mode");
  const initialMode: "PLAY" | "HOST" | "ADMIN" | "UMPIRE" =
    rawMode === "HOST" || rawMode === "ADMIN" || rawMode === "UMPIRE" ? rawMode : "PLAY";

  const isAdmin = initialMode === "ADMIN";
  const backHref = isAdmin
    ? "/boss/login"
    : initialMode === "HOST"
      ? "/login?role=host"
      : "/login";

  const { login } = useAuth();
  const { showToast } = useToast();

  const [otp, setOtp] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(30);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
    setOtp(digits);
  };

  const handleResend = () => {
    if (resendCooldown > 0) return;
    setResendCooldown(30);
    showToast(`New 6-digit OTP sent to +91 ${phone}`, "info");
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      showToast("Please enter the 6-digit verification code", "error");
      return;
    }

    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      const roleMap = {
        PLAY: "PLAYER",
        HOST: "HOST",
        ADMIN: "ADMIN",
        UMPIRE: "UMPIRE",
      } as const;
      const rolesMap = {
        PLAY: ["PLAYER"],
        HOST: ["PLAYER", "HOST"],
        ADMIN: ["ADMIN", "HOST", "PLAYER"],
        UMPIRE: ["UMPIRE", "PLAYER"],
      } as const;
      const namePrefix =
        initialMode === "ADMIN"
          ? "Product Owner"
          : initialMode === "HOST"
            ? "Host"
            : initialMode === "UMPIRE"
              ? "Umpire"
              : "Player";

      login(
        {
          id: initialMode === "ADMIN" ? "u-admin-1" : "p-me",
          name: `${namePrefix} ${phone.slice(-4)}`,
          phone,
          role: roleMap[initialMode],
          roles: [...rolesMap[initialMode]],
          active_mode: initialMode === "HOST" || initialMode === "ADMIN" ? "HOST" : "PLAY",
          city: "Bengaluru",
        },
        "mock_jwt_token_123"
      );
      showToast("Mobile number verified!", "success");
      if (initialMode === "ADMIN") {
        router.push("/boss");
      } else if (initialMode === "UMPIRE") {
        router.push("/umpire");
      } else {
        router.push(`/onboarding?mode=${initialMode}`);
      }
    }, 450);
  };

  if (isAdmin) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-[#0C151E] px-4 py-10 overflow-hidden font-sans text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-coral/15 blur-3xl"
        />

        <div className="relative w-full max-w-[440px] rounded-3xl border border-white/12 bg-[#14212D] p-7 sm:p-9 shadow-[0_28px_80px_rgba(0,0,0,0.6)]">
          <div className="flex items-center justify-between mb-6">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white/65 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Change number</span>
            </Link>
            <GelavuLogo variant="dark" badge="ADMIN" size="sm" href="/" />
          </div>

          <div className="mb-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-coral/15 border border-coral/30 text-coral">
              <Lock className="h-5 w-5" />
            </div>
            <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-coral block">
              Product Owner Â· Verification
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
              Enter 6-digit code
            </h1>
            <p className="mt-1.5 text-xs text-white/65 leading-relaxed">
              Sent via SMS to <span className="font-bold text-white">+91 {phone}</span>
            </p>
          </div>

          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <label
                htmlFor="otp-input"
                className="block text-xs font-bold text-white/80 mb-1.5"
              >
                One-Time Password (OTP)
              </label>
              <input
                id="otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="â€¢ â€¢ â€¢ â€¢ â€¢ â€¢"
                value={otp}
                onChange={handleOtpChange}
                maxLength={6}
                autoFocus
                required
                className="w-full h-14 rounded-2xl border border-white/15 bg-[#0C151E] px-4 text-center text-2xl tracking-[0.45em] font-mono font-black text-white placeholder:text-white/25 focus:border-coral focus:ring-2 focus:ring-coral/25 outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isVerifying || otp.length !== 6}
              className="w-full rounded-full bg-coral hover:bg-[#f05648] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 px-5 text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_rgba(255,104,91,0.3)]"
            >
              <span>{isVerifying ? "Verifying..." : "Verify & Open Admin Console"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-white/60">
            <span>Didn&apos;t receive the code?</span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0}
              className="inline-flex items-center gap-1 font-bold text-white hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
              <span>
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend OTP"}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[calc(100vh-4.5rem)] items-center justify-center bg-navy px-4 py-10 overflow-hidden font-sans">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 h-80 w-80 rounded-full bg-coral/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-cream/10 blur-3xl"
      />

      <div className="relative w-full max-w-[440px] rounded-3xl border border-white/20 bg-white p-7 sm:p-9 shadow-[0_24px_70px_rgba(0,0,0,0.4)] text-navy">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-navy/60 hover:text-navy transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Change number</span>
          </Link>
          <GelavuLogo variant="light" size="sm" href="/" />
        </div>

        {/* Header */}
        <div className="mb-6">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F5EF] border border-navy/10 text-navy">
            <ShieldCheck className="h-6 w-6 text-coral" />
          </div>
          <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-coral block">
            Step 1 of 2 Â· Verification
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight mt-1">
            Enter 6-digit code
          </h1>
          <p className="mt-1.5 text-xs text-navy/60 leading-relaxed">
            Sent via SMS to{" "}
            <span className="font-bold text-navy">+91 {phone}</span>
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label
              htmlFor="otp-input"
              className="block text-xs font-bold text-navy mb-1.5"
            >
              One-Time Password (OTP)
            </label>
            <input
              id="otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="â€¢ â€¢ â€¢ â€¢ â€¢ â€¢"
              value={otp}
              onChange={handleOtpChange}
              maxLength={6}
              autoFocus
              required
              className="w-full h-14 rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 px-4 text-center text-2xl tracking-[0.45em] font-mono font-black text-navy placeholder:text-navy/30 focus:border-navy focus:bg-white focus:ring-2 focus:ring-coral/20 outline-none transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={isVerifying || otp.length !== 6}
            className="w-full rounded-full bg-coral hover:bg-[#f05648] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 px-5 text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_rgba(255,104,91,0.3)]"
          >
            <span>{isVerifying ? "Verifying..." : "Verify & Continue"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Resend OTP */}
        <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-navy/60">
          <span>Didn&apos;t receive the code?</span>
          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0}
            className="inline-flex items-center gap-1 font-bold text-navy hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
          >
            <RotateCw className="w-3 h-3" />
            <span>
              {resendCooldown > 0
                ? `Resend in ${resendCooldown}s`
                : "Resend OTP"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-4.5rem)] items-center justify-center bg-navy text-xs font-semibold text-white/60">
          Loading OTP verification...
        </div>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
