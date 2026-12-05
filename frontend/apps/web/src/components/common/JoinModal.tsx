"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Trophy, Building2, Check, ArrowRight, ShieldCheck, LogIn, UserPlus } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GelavuLogo } from "@/components/common/GelavuLogo";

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
  const [modalMode, setModalMode] = useState<"join" | "login">(initialMode);
  const [prevInitialMode, setPrevInitialMode] = useState(initialMode);
  const [role, setRole] = useState<"player" | "host">(defaultRole);
  const [prevDefaultRole, setPrevDefaultRole] = useState(defaultRole);
  const [phone, setPhone] = useState("");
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
      onClose();
      const modeParam = role === "host" ? "HOST" : "PLAY";
      router.push(
        `/verify-otp?phone=${encodeURIComponent(cleanPhone)}&mode=${modeParam}`
      );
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
            {isLogin ? "Sign in to your account" : "Join the competition"}
          </h2>
          <p className="text-xs text-navy/60 mt-1 leading-relaxed">
            Choose whether you&apos;re continuing as a Player or a Host.
          </p>
        </div>

        {/* Two Public Role Cards: Player & Host */}
        <div className="grid grid-cols-2 gap-3 my-5">
          <button
            type="button"
            onClick={() => setRole("player")}
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
              role === "player"
                ? "border-navy bg-navy text-white shadow-md"
                : "border-navy/10 bg-[#F8F5EF] hover:border-navy/25 hover:bg-[#F4EDE0] text-navy"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <Trophy className={`w-5 h-5 ${role === "player" ? "text-coral" : "text-navy/60"}`} />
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
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
              role === "host"
                ? "border-navy bg-navy text-white shadow-md"
                : "border-navy/10 bg-[#F8F5EF] hover:border-navy/25 hover:bg-[#F4EDE0] text-navy"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <Building2 className={`w-5 h-5 ${role === "host" ? "text-coral" : "text-navy/60"}`} />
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

        {/* Phone Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-navy mb-1.5">
              Mobile number
            </label>
            <div className="relative flex items-center rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 px-3.5 py-2.5 focus-within:border-navy focus-within:bg-white focus-within:ring-2 focus-within:ring-coral/20 transition-all">
              <span className="text-xs font-bold text-navy/60 mr-2.5 pr-2.5 border-r border-navy/15">
                +91
              </span>
              <input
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
            className="w-full rounded-full bg-coral hover:bg-[#f05648] active:scale-[0.99] text-white py-3 px-5 text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_rgba(255,104,91,0.3)]"
          >
            <span>
              {isLoading
                ? "Sending OTP..."
                : `Continue as ${role === "host" ? "Host" : "Player"}`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Bottom Switcher */}
        <div className="text-center pt-3">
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

        {/* Security badge */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-navy/50 mt-4">
          <ShieldCheck className="w-4 h-4 text-coral" />
          <span>Your number stays private and secure</span>
        </div>
      </div>
    </div>
  );
}
