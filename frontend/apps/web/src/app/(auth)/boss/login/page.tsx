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
    <div className="flex min-h-screen items-center justify-center bg-[#F4F4F5] px-4 py-10 font-sans text-[#0A0A0A]">
      <div className="w-full max-w-[440px]">
        <div className="rounded-[28px] border-2 border-[#E4E4E7] bg-white p-7 sm:p-9 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-7">
            <GelavuLogo variant="light" badge="BOSS" size="md" href="/" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF5A47]/30 bg-[#FFF7F5] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#FF5A47]">
              <Lock className="w-3 h-3" />
              <span>Boss Portal</span>
            </span>
          </div>

          {user && (
            <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-4 py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6B70]">
                  Signed in as {user.role === "ADMIN" ? "BOSS" : user.role}
                </p>
                <p className="truncate text-sm font-bold text-[#0A0A0A]">{user.name}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {user.role === "ADMIN" && (
                  <Link
                    href="/boss"
                    className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0A] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#27272a] transition-colors"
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
                  className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          )}

          <div className="mb-6">
            <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#FF5A47]">
              Owner Operations
            </p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-[#0A0A0A]">
              Boss Sign In
            </h1>
            <p className="text-xs text-[#6B6B70] mt-1">
              Control tournaments, players, host KYC, Razorpay escrow, and disputes.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#0A0A0A] mb-1.5">
                Email address
              </label>
              <div className="flex items-center rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3.5 py-2.5 focus-within:border-[#0A0A0A] focus-within:bg-white transition-all">
                <Mail className="w-4 h-4 text-[#6B6B70] mr-2.5 shrink-0" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="admin@gelavu.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[#0A0A0A] placeholder:text-[#6B6B70]/60 outline-none"
                  required
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A0A0A] mb-1.5">
                Password
              </label>
              <div className="flex items-center rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3.5 py-2.5 focus-within:border-[#0A0A0A] focus-within:bg-white transition-all">
                <Lock className="w-4 h-4 text-[#6B6B70] mr-2.5 shrink-0" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[#0A0A0A] placeholder:text-[#6B6B70]/60 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="ml-2 text-[#6B6B70] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-[#FF5A47] hover:bg-[#e94b39] active:scale-[0.99] disabled:opacity-60 text-white py-3.5 px-5 text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isLoading ? "Signing in..." : "Sign in to Boss Console"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#E4E4E7] text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B6B70] hover:text-[#0A0A0A] transition-colors"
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
