"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BarChart3, CheckCircle2, Eye, EyeOff, LogOut, Quote, Users } from "lucide-react";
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

const SPORTS = ["Cricket", "Futsal", "Basketball", "Tennis", "Badminton", "Pickleball"] as const;

const SPORTSMANSHIP_QUOTES: {
  quote: string;
  author: string;
  sport: string;
}[] = [
  {
    quote: "Talent wins games, but teamwork and intelligence win championships.",
    author: "Michael Jordan",
    sport: "Basketball",
  },
  {
    quote: "Champions keep playing until they get it right.",
    author: "Billie Jean King",
    sport: "Tennis",
  },
  {
    quote: "Success is no accident. It is hard work, perseverance, learning, and love of the game.",
    author: "Pelé",
    sport: "Football",
  },
  {
    quote: "Enjoy the game and chase your dreams. Dreams do come true.",
    author: "Sachin Tendulkar",
    sport: "Cricket",
  },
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
  const [selectedSport, setSelectedSport] = useState<(typeof SPORTS)[number]>("Cricket");
  const [quoteIdx, setQuoteIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % SPORTSMANSHIP_QUOTES.length);
    }, 5500);
    return () => clearInterval(id);
  }, []);

  const currentQuote = SPORTSMANSHIP_QUOTES[quoteIdx];

  const passInfo = useMemo(() => {
    const cleanName = name.trim();
    const emailHandle = email.trim().split("@")[0] || "";
    const displayName =
      cleanName ||
      (emailHandle ? emailHandle.replace(/[._-]+/g, " ").toUpperCase() : portal === "host" ? "CLUB HOST" : "NEW ATHLETE");

    const words = displayName.split(/\s+/).filter(Boolean);
    const initials =
      words.length >= 2
        ? `${words[0][0]}${words[1][0]}`.toUpperCase()
        : displayName.slice(0, 2).toUpperCase();

    const hasEmail = email.includes("@") && email.includes(".");
    const hasPw = tab === "register" ? password.length >= 8 : password.length >= 4;
    const hasConfirm = tab === "login" || (confirmPw.length > 0 && confirmPw === password);
    const hasName = tab === "login" || cleanName.length >= 2;

    const checks = [hasName, hasEmail, hasPw, hasConfirm];
    const pct = Math.round((checks.filter(Boolean).length / checks.length) * 100);

    return { displayName, initials, hasEmail, hasPw, hasConfirm, hasName, pct };
  }, [name, email, password, confirmPw, tab, portal]);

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
    <div className="relative flex min-h-[calc(100vh-72px)] items-center justify-center overflow-hidden bg-black px-4 py-8 sm:px-6 lg:px-8">
      {/* Crisp electric gold ambient spotlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-28 left-1/2 z-0 h-[380px] w-[720px] -translate-x-1/2 rounded-full bg-[#FFC300]/14 blur-[130px]"
      />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-[#FFC300]/30 shadow-[0_0_70px_rgba(255,195,0,0.12),0_36px_120px_rgba(0,0,0,0.95)] lg:grid-cols-12 animate-[fade-up_0.35s_cubic-bezier(0.22,1,0.36,1)_both]">
        {/* Left Athletic Editorial Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#090B10] p-9 xl:p-10 text-[#eef0f3] lg:col-span-6 lg:flex border-r border-white/10">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_0%,rgba(255,195,0,0.2),transparent_55%),radial-gradient(circle_at_10%_90%,rgba(255,159,0,0.1),transparent_48%)]"
          />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <GelavuLogo variant="dark" size="lg" href="/" />
            <span className="inline-flex items-center gap-2 rounded-full border border-[#ffc300]/45 bg-[#ffc300]/15 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#ffc300]">
              <span className="h-2 w-2 rounded-full bg-[#6dff9c] animate-pulse" />
              One Arena · All Sports
            </span>
          </div>

          {/* Center: Sportsmanship Quote Showcase + Compact Live Pass */}
          <div className="relative z-10 my-6 space-y-6">

            {/* Interactive Sport Picker */}
            <div className="flex flex-wrap items-center gap-1.5">
              {SPORTS.map((sport) => {
                const isActive = sport === selectedSport;
                return (
                  <button
                    key={sport}
                    type="button"
                    onClick={() => {
                      setSelectedSport(sport);
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold tracking-tight transition-all cursor-pointer ${
                      isActive
                        ? "bg-[#ffc300] text-[#06070a] shadow-[0_0_16px_rgba(255,195,0,0.4)]"
                        : "border border-white/15 bg-white/[0.04] text-[#c5cad2] hover:border-[#ffc300]/50 hover:text-white"
                    }`}
                  >
                    {sport}
                  </button>
                );
              })}
            </div>

            {/* Compact Live Arena Pass */}
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#121622]/90 via-[#0b0e16]/90 to-[#06070a]/95 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.7)] backdrop-blur-md">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#ffc300] to-[#ff9f00] text-sm font-black text-[#06070a]">
                  {passInfo.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-extrabold text-white">
                      {passInfo.displayName}
                    </p>
                    <span className="rounded-full border border-[#ffc300]/30 bg-[#ffc300]/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#ffc300]">
                      {portal === "host" ? "Host" : "Player"} · {selectedSport}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#9aa0a9]">
                    {email.trim() || "your.name@arena.in"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-[#6dff9c]">{passInfo.pct}%</p>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#9aa0a9]">Ready</p>
                </div>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#ffc300] to-[#6dff9c] transition-all duration-500 ease-out"
                  style={{ width: `${passInfo.pct}%` }}
                />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                {[
                  { label: "Email", ok: passInfo.hasEmail },
                  { label: "Password", ok: passInfo.hasPw },
                  ...(tab === "register"
                    ? [
                        { label: "Name", ok: passInfo.hasName },
                        { label: "Match", ok: passInfo.hasConfirm },
                      ]
                    : []),
                ].map((c) => (
                  <span
                    key={c.label}
                    className={`inline-flex items-center gap-1 transition-colors ${
                      c.ok ? "text-[#6dff9c]" : "text-[#7c828c]"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {c.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Animated Continuous Sports Ticker Strip */}
          <div className="relative z-10 -mx-9 xl:-mx-10 -mb-9 xl:-mb-10 overflow-hidden border-t border-[#ffc300]/25 bg-black/80 py-3.5 backdrop-blur-xs">
            <div className="flex w-max animate-[marquee_18s_linear_infinite] items-center gap-6 whitespace-nowrap">
              {[...Array(2)].map((_, loopIdx) => (
                <div key={loopIdx} className="flex items-center gap-6">
                  {["BADMINTON", "TENNIS", "FUTSAL", "BASKETBALL", "CRICKET", "PICKLEBALL"].map(
                    (sport) => (
                      <span
                        key={`${loopIdx}-${sport}`}
                        className="inline-flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-white"
                      >
                        <span className="h-1.5 w-1.5 rotate-45 bg-[#ffc300]" />
                        {sport}
                      </span>
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Crisp White Auth Form */}
        <div className="nh-light-card [color-scheme:light] flex flex-col justify-center bg-white p-6 sm:p-8 lg:col-span-6 lg:p-10 text-black">
          <GelavuLogo variant="light" size="lg" href="/" className="mb-5 lg:hidden" />

          {user && (
            <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                  Signed in as {user.role}
                </p>
                <p className="truncate text-sm font-bold text-black">{user.name}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  showToast("Logged out", "info");
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span>Log out</span>
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h1 className="text-2xl sm:text-[26px] font-black tracking-tight text-black">
                {tab === "login" ? "Welcome back" : "Create account"}
              </h1>
              <p className="text-xs sm:text-sm font-medium text-neutral-600 mt-0.5">
                Sign in as Player or Host
              </p>
            </div>

            <div className="inline-flex rounded-full bg-neutral-100 p-1 border border-neutral-200 text-xs font-bold">
              {(["login", "register"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTab(t);
                  }}
                  className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                    tab === t
                      ? "bg-black text-[#FFC300] shadow-xs"
                      : "text-neutral-600 hover:text-black"
                  }`}
                >
                  {t === "login" ? "Sign in" : "Sign up"}
                </button>
              ))}
            </div>
          </div>

          {/* Portal Selector */}
          <div className="grid grid-cols-2 gap-2.5 mb-5">
            {PORTALS.map((p) => {
              const Icon = p.icon;
              const active = portal === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPortal(p.id);
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? "border-black bg-black text-[#FFC300] shadow-sm"
                      : "border-neutral-200 bg-white text-neutral-700 hover:border-black/40 hover:text-black"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>

          {/* Google Sign-In (for Player & Host) */}
          <div className="space-y-4 mb-5">
            <GoogleSignInButton
              mode={portal === "host" ? "HOST" : "PLAY"}
              disabled={busy}
              onSuccess={finishAuth}
            />
            <div className="relative flex items-center justify-center">
              <span className="w-full border-t border-neutral-200" />
              <span className="bg-white px-3 text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 whitespace-nowrap">
                or with email
              </span>
              <span className="w-full border-t border-neutral-200" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === "register" && (
              <div>
                <label className="block text-xs font-bold text-neutral-900 mb-1.5">Full name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                  }}
                  placeholder="Arjun Nair"
                  className="w-full h-11 px-4 rounded-xl border-2 border-neutral-200 bg-white text-sm font-semibold text-black placeholder:text-neutral-400 focus:border-black focus:outline-none transition-colors"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-neutral-900 mb-1.5">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                }}
                placeholder="you@example.com"
                className="w-full h-11 px-4 rounded-xl border-2 border-neutral-200 bg-white text-sm font-semibold text-black placeholder:text-neutral-400 focus:border-black focus:outline-none transition-colors"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-900 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                  }}
                  placeholder={tab === "register" ? "Min 8 characters" : "••••••••"}
                  className="w-full h-11 px-4 pr-11 rounded-xl border-2 border-neutral-200 bg-white text-sm font-semibold text-black placeholder:text-neutral-400 focus:border-black focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-black cursor-pointer"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {tab === "register" && (
                <p
                  className={`mt-1.5 text-xs font-semibold ${
                    password.length >= 8 ? "text-emerald-700" : "text-neutral-500"
                  }`}
                >
                  {password.length >= 8 ? "Password length looks good (8+ chars)" : "Minimum 8 characters required"}
                </p>
              )}
            </div>

            {tab === "register" && (
              <div>
                <label className="block text-xs font-bold text-neutral-900 mb-1.5">
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPw ? "text" : "password"}
                    required
                    value={confirmPw}
                    onChange={(e) => {
                      setConfirmPw(e.target.value);
                    }}
                    placeholder="Re-enter password"
                    className={`w-full h-11 px-4 pr-11 rounded-xl border-2 bg-white text-sm font-semibold text-black placeholder:text-neutral-400 focus:outline-none transition-colors ${
                      confirmPw && confirmPw !== password
                        ? "border-rose-500 focus:border-rose-600"
                        : "border-neutral-200 focus:border-black"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-black cursor-pointer"
                  >
                    {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {confirmPw && confirmPw !== password && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-600">
                    Passwords do not match
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-12 rounded-full bg-gradient-to-r from-[#FFC300] to-[#FFAE00] hover:brightness-105 hover:-translate-y-0.5 active:translate-y-0 text-black text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2 shadow-[0_12px_32px_rgba(255,195,0,0.4)]"
            >
              <span>
                {busy
                  ? "Please wait..."
                  : tab === "login"
                  ? `Sign in as ${portal.charAt(0).toUpperCase() + portal.slice(1)}`
                  : `Create ${portal === "host" ? "Host" : "Player"} account`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
