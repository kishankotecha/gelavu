"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck, LogOut } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useAuth } from "@/hooks/useAuth";
import { LoginRole, QUICK_USERS, ROLE_CARDS } from "@/features/auth/loginPresets";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user, login, logout } = useAuth();
  const [role, setRole] = useState<LoginRole>("player");
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const selectedCard = ROLE_CARDS.find((r) => r.id === role) || ROLE_CARDS[0];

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
    }, 500);
  };

  const handleQuickSignIn = (preset: (typeof QUICK_USERS)[number]) => {
    login(preset.user, `demo_token_${preset.user.role.toLowerCase()}`);
    showToast(`Signed in as ${preset.user.name} (${preset.label})`, "success");
    router.push(preset.redirect);
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-7 sm:p-9 shadow-2xl text-ink">
        <GelavuLogo variant="light" size="lg" href="/" className="mb-4" />

        {user && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-line bg-paper/70 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Signed in as {user.role}
              </p>
              <p className="truncate text-xs font-extrabold text-ink">{user.name}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                showToast("Logged out", "info");
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              <span>Log out</span>
            </button>
          </div>
        )}

        <span className="text-[11px] font-extrabold uppercase tracking-widest text-lime-600 block">
          YOUR GAME STARTS HERE
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-ink tracking-tight mt-1">
          Join the competition.
        </h1>
        <p className="text-xs text-muted mt-1 leading-relaxed">
          Choose your account type to sign in. You can switch anytime.
        </p>

        <div className="grid grid-cols-2 gap-2.5 my-5">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const active = role === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setRole(card.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  active
                    ? "border-ink bg-ink text-white shadow-md scale-[1.01]"
                    : "border-line bg-paper/60 hover:bg-paper text-ink"
                }`}
              >
                <Icon className={`w-4 h-4 mb-2 ${active ? "text-lime" : "text-muted"}`} />
                <div>
                  <strong className="block text-xs font-bold">{card.title}</strong>
                  <small className={`text-[10px] block mt-0.5 leading-snug ${active ? "text-white/70" : "text-muted"}`}>
                    {card.subtitle}
                  </small>
                </div>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">Mobile number</label>
            <div className="relative flex items-center rounded-2xl border border-line bg-paper/50 px-3.5 py-2.5 focus-within:border-ink focus-within:bg-white focus-within:ring-2 focus-within:ring-ink/10 transition-all">
              <span className="text-xs font-bold text-muted mr-2 pr-2 border-r border-line">+91</span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                className="w-full bg-transparent text-sm font-semibold text-ink placeholder:text-muted/60 outline-none"
                required
                autoFocus
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-full bg-lime hover:brightness-95 active:scale-[0.99] text-ink py-3 px-5 text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm mt-2"
          >
            <span>{isLoading ? "Sending OTP..." : `Continue as ${selectedCard.title}`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-line">
          <span className="block text-[10px] font-extrabold uppercase tracking-widest text-muted mb-2.5 text-center">
            Quick sign-in by user type
          </span>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_USERS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleQuickSignIn(preset)}
                className="rounded-xl border border-line bg-paper/60 hover:bg-ink hover:text-white hover:border-ink px-3 py-2 text-xs font-bold text-ink transition-all cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-muted mt-5">
          <ShieldCheck className="w-4 h-4 text-coral" />
          <span>Your number stays private and secure</span>
        </div>
      </div>
    </div>
  );
}
