"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
} from "lucide-react";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/useAuth";
import { authApi } from "@/lib/api";
import { mapBackendUser } from "@/store/auth-store";

export default function BossLoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user, login, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      showToast("Please enter a valid email address", "error");
      return;
    }
    if (!password) {
      showToast("Please enter your password", "error");
      return;
    }

    setIsLoading(true);
    const res = await authApi.login({ email: trimmedEmail, password });
    setIsLoading(false);

    if (!res.ok || !res.data) {
      showToast(res.error || "Authentication failed", "error");
      return;
    }

    const roles = Array.isArray(res.data.user.roles)
      ? res.data.user.roles.map((r) => String(r).toUpperCase())
      : [];
    if (!roles.includes("ADMIN")) {
      showToast("This account does not have Boss privileges.", "error");
      return;
    }

    const mapped = mapBackendUser(res.data.user);
    login(mapped, res.data.accessToken, res.data.refreshToken);
    showToast(`Welcome back, ${mapped.name}`, "success");
    router.push("/boss");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#0C151E] px-4 py-10 overflow-hidden font-sans text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-coral/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-24 h-80 w-80 rounded-full bg-rose-500/10 blur-3xl"
      />

      <div className="relative w-full max-w-[440px]">
        <div className="rounded-3xl border border-white/12 bg-[#14212D] p-7 sm:p-9 shadow-[0_28px_80px_rgba(0,0,0,0.6)]">
          <div className="flex items-center justify-between gap-3 mb-7">
            <GelavuLogo variant="dark" badge="BOSS" size="md" href="/" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-coral/30 bg-coral/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-coral">
              <Lock className="w-3 h-3" />
              <span>Boss Portal</span>
            </span>
          </div>

          {user && (
            <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0C151E]/80 px-4 py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                  Signed in as {user.role === "ADMIN" ? "BOSS" : user.role}
                </p>
                <p className="truncate text-sm font-bold text-white">{user.name}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {user.role === "ADMIN" && (
                  <Link
                    href="/boss"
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
                  className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          )}

          <div className="mb-6">
            <h1 className="text-2xl font-black tracking-tight text-white">
              Boss Sign In
            </h1>
            <p className="text-xs text-white/60 mt-1">
              Private operations console for platform review and approvals.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                Email address
              </label>
              <div className="flex items-center rounded-2xl border border-white/12 bg-[#0C151E]/80 px-3.5 py-2.5 focus-within:border-coral focus-within:ring-2 focus-within:ring-coral/20 transition-all">
                <Mail className="w-4 h-4 text-white/40 mr-2.5 shrink-0" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="boss@gelavu.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/30 outline-none"
                  required
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-white/80 mb-1.5">
                Password
              </label>
              <div className="flex items-center rounded-2xl border border-white/12 bg-[#0C151E]/80 px-3.5 py-2.5 focus-within:border-coral focus-within:ring-2 focus-within:ring-coral/20 transition-all">
                <Lock className="w-4 h-4 text-white/40 mr-2.5 shrink-0" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-white/30 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="ml-2 text-white/40 hover:text-white transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-full bg-coral hover:bg-[#f05648] active:scale-[0.99] disabled:opacity-60 text-white py-3 px-5 text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_rgba(255,104,91,0.3)]"
            >
              <span>{isLoading ? "Signing in..." : "Sign in to Boss Console"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-white/10 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/55 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Gelavu</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
