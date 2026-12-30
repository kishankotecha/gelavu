"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BarChart3, Eye, EyeOff, LogOut, ShieldCheck, Users } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useAuth } from "@/hooks/useAuth";
import { mapBackendUser } from "@/store/auth-store";
import { authApi, type AuthApiResponse } from "@/lib/api";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";

type PortalRole = "player" | "host";

const PORTALS: { id: PortalRole; label: string; icon: React.ElementType }[] = [
  { id: "player", label: "Player", icon: Users },
  { id: "host", label: "Host", icon: BarChart3 },
];

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user, login, logout } = useAuth();

  const [tab, setTab] = useState<"login" | "register">("login");
  const [portal, setPortal] = useState<PortalRole>("player");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [busy, setBusy] = useState(false);

  const finishAuth = async (res: AuthApiResponse) => {
    let rawUser = res.user;

    if (portal === "host" && rawUser.activeMode !== "HOST") {
      const switched = await authApi.switchMode("HOST", res.accessToken);
      if (switched.ok && switched.data?.user) {
        rawUser = switched.data.user;
      }
    }

    const mapped = mapBackendUser(rawUser);
    login(mapped, res.accessToken, res.refreshToken);
    showToast(`Welcome, ${mapped.name}!`, "success");

    if (mapped.role === "ADMIN") router.push("/boss");
    else if (portal === "host" || mapped.role === "HOST") router.push("/host");
    else router.push("/tournaments");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    if (tab === "register" && password.length < 8) {
      showToast("Password must be at least 8 characters.", "error");
      return;
    }
    if (tab === "register" && password !== confirmPw) {
      showToast("Passwords do not match.", "error");
      return;
    }

    setBusy(true);
    const res =
      tab === "register"
        ? await authApi.register({
            email: email.trim(),
            name: name.trim(),
            password,
            mode: portal === "host" ? "HOST" : "PLAY",
          })
        : await authApi.login({ email: email.trim(), password });
    setBusy(false);

    if (!res.ok || !res.data) {
      showToast(res.error || "Authentication failed.", "error");
      return;
    }
    await finishAuth(res.data);
  };

  return (
    <div className="flex min-h-[calc(100vh-6rem)] items-center justify-center p-4 font-sans bg-[#F5F7F6]">
      <div className="w-full max-w-md rounded-3xl border border-[#E2E8E5] bg-white p-7 sm:p-9 shadow-xl text-[#0F172A]">
        <GelavuLogo variant="light" size="lg" href="/" className="mb-5" />

        {user && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[#E2E8E5] bg-[#F5F7F6] px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Signed in as {user.role}
              </p>
              <p className="truncate text-xs font-extrabold text-[#0F172A]">{user.name}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                showToast("Logged out", "info");
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100 cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              <span>Log out</span>
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#0F172A]">
              {tab === "login" ? "Welcome back" : "Create account"}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Sign in as Player or Host
            </p>
          </div>

          <div className="inline-flex rounded-full bg-[#F5F7F6] p-1 border border-[#E2E8E5] text-[11px] font-bold">
            {(["login", "register"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTab(t);
                }}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                  tab === t ? "bg-[#0F1722] text-white" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {t === "login" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>
        </div>

        {/* Portal Selector */}
        <div className="grid grid-cols-2 gap-2 mb-5">
          {PORTALS.map((p) => {
            const Icon = p.icon;
            const active = portal === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPortal(p.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "border-[#059669] bg-[#ECFDF5] text-[#047857]"
                    : "border-[#E2E8E5] bg-[#F5F7F6] text-slate-600 hover:bg-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {/* Google Sign-In (for Player & Host) */}
        <div className="space-y-4 mb-4">
          <GoogleSignInButton
            mode={portal === "host" ? "HOST" : "PLAY"}
            disabled={busy}
            onSuccess={finishAuth}
          />
          <div className="relative flex items-center justify-center">
            <span className="w-full border-t border-[#E2E8E5]" />
            <span className="bg-white px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              or with email
            </span>
            <span className="w-full border-t border-[#E2E8E5]" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === "register" && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Full name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Arjun Nair"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8E5] bg-[#F5F7F6]/60 text-xs font-semibold focus:bg-white focus:border-[#059669] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8E5] bg-[#F5F7F6]/60 text-xs font-semibold focus:bg-white focus:border-[#059669] focus:outline-none"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Password</label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === "register" ? "Min 6 characters" : "••••••••"}
                className="w-full h-10 px-3.5 pr-10 rounded-xl border border-[#E2E8E5] bg-[#F5F7F6]/60 text-xs font-semibold focus:bg-white focus:border-[#059669] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {tab === "register" && (
              <p
                className={`mt-1 text-[11px] font-semibold ${
                  password.length >= 6 ? "text-emerald-600" : "text-slate-500"
                }`}
              >
                {password.length >= 6 ? "Password length looks good (6+ chars)" : "Minimum 6 characters required"}
              </p>
            )}
          </div>

          {tab === "register" && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Confirm password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPw ? "text" : "password"}
                  required
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Re-enter password"
                  className={`w-full h-10 px-3.5 pr-10 rounded-xl border bg-[#F5F7F6]/60 text-xs font-semibold focus:bg-white focus:outline-none ${
                    confirmPw && confirmPw !== password
                      ? "border-rose-400 focus:border-rose-500"
                      : "border-[#E2E8E5] focus:border-[#059669]"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPw && confirmPw !== password && (
                <p className="mt-1 text-[11px] font-semibold text-rose-500">
                  Passwords do not match
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-full bg-[#0F1722] hover:bg-[#1E293B] text-white text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
          >
            <span>
              {busy
                ? "Please wait..."
                : tab === "login"
                ? `Sign in as ${portal.charAt(0).toUpperCase() + portal.slice(1)}`
                : `Create ${portal === "host" ? "Host" : "Player"} account`}
            </span>
            <ArrowRight className="w-4 h-4 text-[#34D399]" />
          </button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-400 mt-5">
          <ShieldCheck className="w-4 h-4 text-[#059669]" />
          <span>Secured with JWT authentication</span>
        </div>
      </div>
    </div>
  );
}
