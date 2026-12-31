"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Crown, Flame, QrCode, ShieldCheck, Trophy, Zap } from "lucide-react";

interface GelavuProductSectionsProps {
  onOpenJoin: (role: "player" | "host") => void;
}

const HOST_TABS = [
  {
    id: "escrow",
    icon: ShieldCheck,
    title: "Instant UPI Escrow & Registrations",
    desc: "10-second checkout, automated waitlists, and clean UTR bank settlements.",
  },
  {
    id: "brackets",
    icon: Zap,
    title: "1-Click Seeded Brackets & Schedules",
    desc: "Knockout, Pool + Playoff, Swiss draws & smart multi-court scheduling.",
  },
  {
    id: "umpire",
    icon: QrCode,
    title: "QR Umpire Console & Live Alerts",
    desc: "Zero app installs, point-by-point court scoring & automated match calls.",
  },
] as const;

const LEADERBOARD_DATA: Record<
  string,
  Array<{ rank: string; name: string; city: string; record: string; winRate: string; titles: string }>
> = {
  "Badminton Singles": [
    { rank: "01", name: "Arjun Mehta", city: "Bengaluru", record: "18–2 W/L", winRate: "89%", titles: "4 TITLES" },
    { rank: "02", name: "Nikhil Rao", city: "Bengaluru", record: "16–3 W/L", winRate: "84%", titles: "3 TITLES" },
    { rank: "03", name: "Rohan Shah", city: "Mysuru", record: "14–4 W/L", winRate: "78%", titles: "2 TITLES" },
  ],
  "Pickleball Open": [
    { rank: "01", name: "Kavya Nair", city: "Indiranagar", record: "21–2 W/L", winRate: "91%", titles: "5 TITLES" },
    { rank: "02", name: "Devansh Kulkarni", city: "Koramangala", record: "15–4 W/L", winRate: "79%", titles: "2 TITLES" },
    { rank: "03", name: "Siddharth Iyer", city: "HSR Layout", record: "13–5 W/L", winRate: "72%", titles: "1 TITLE" },
  ],
  "Padel Doubles": [
    { rank: "01", name: "Vikram & Kabir", city: "Whitefield", record: "14–1 W/L", winRate: "93%", titles: "4 TITLES" },
    { rank: "02", name: "Ananya & Tara", city: "Bengaluru", record: "12–3 W/L", winRate: "80%", titles: "2 TITLES" },
    { rank: "03", name: "Pranav & Neil", city: "Sadashivanagar", record: "10–4 W/L", winRate: "71%", titles: "1 TITLE" },
  ],
  "Box Cricket 6v6": [
    { rank: "01", name: "Indiranagar Strikers", city: "Bengaluru", record: "11–1 W/L", winRate: "92%", titles: "3 TITLES" },
    { rank: "02", name: "HSR Turf Titans", city: "HSR Layout", record: "9–2 W/L", winRate: "82%", titles: "2 TITLES" },
    { rank: "03", name: "Whitefield Royals", city: "Whitefield", record: "8–3 W/L", winRate: "73%", titles: "1 TITLE" },
  ],
};

const SUPPORTED_SPORTS_OVERVIEW = [
  { name: "Badminton", tier: "Racket", rule: "21-pt Sets · Singles & Doubles" },
  { name: "Pickleball", tier: "Racket", rule: "11 / 15-pt Rally · Open & DUPR" },
  { name: "Padel", tier: "Racket", rule: "6-Game Sets · Golden Point" },
  { name: "Table Tennis", tier: "Racket", rule: "11-pt Best-of-5 · Singles & Doubles" },
  { name: "Tennis", tier: "Racket", rule: "Pro Sets + 7-pt Tiebreak" },
  { name: "Squash", tier: "Racket", rule: "11-pt PAR · Best-of-5" },
  { name: "Box Cricket", tier: "Turf & Team", rule: "6v6 / 8v8 · Runs / Wickets / Overs" },
  { name: "Futsal / 5s", tier: "Turf & Team", rule: "5v5 / 7v7 · Goals & Shootouts" },
  { name: "3x3 Basketball", tier: "Turf & Team", rule: "First to 21 pts or 10-Min Clock" },
  { name: "Volleyball", tier: "Turf & Team", rule: "25-pt Sets · 6v6 Court Rotation" },
] as const;

const PACE_BARS = [28, 36, 32, 46, 54, 48, 62, 70, 66, 82, 92, 100];

const SECTION_SHELL =
  "relative z-[3] border-t border-white/10 bg-[#06070a] text-[#eef0f3] py-20 sm:py-28";

export function GelavuHostSection({ onOpenJoin }: GelavuProductSectionsProps) {
  const [activeTab, setActiveTab] = useState<(typeof HOST_TABS)[number]["id"]>("escrow");

  return (
    <section className={SECTION_SHELL}>
      <div className="mx-auto max-w-[1480px] px-5 sm:px-10 lg:px-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-16 items-center">
          {/* Left copy + interactive tabs */}
          <div data-reveal="">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-[#ffc300]">
              For Hosts, Academies &amp; Venues
            </p>
            <h2 className="mt-4 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] leading-[0.98] text-[#eef0f3]">
              Run your tournament.
              <br />
              <span className="text-[#ffc300]">Zero spreadsheets.</span>
            </h2>
            <p className="mt-4 max-w-[52ch] text-base sm:text-lg leading-relaxed text-[#b4bac3]">
              Replace Google Forms, Excel draws, and manual UPI screenshot chases.
              Publish brackets in 60 seconds, stream live QR court scoring, and
              settle payouts directly to your bank.
            </p>

            <div className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs sm:text-sm text-[#b4bac3]">
              <span className="text-[11px] font-bold tracking-[0.12em] text-[#ffc300]">
                REPLACES:
              </span>
              <span>Google Forms</span>
              <span className="opacity-40">·</span>
              <span>Excel Brackets</span>
              <span className="opacity-40">·</span>
              <span>WhatsApp Chaos</span>
              <span className="opacity-40">·</span>
              <span>Manual UPI</span>
            </div>

            <div className="mt-6 flex flex-col gap-2.5" role="tablist" aria-label="Host Studio capabilities">
              {HOST_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative overflow-hidden flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                      active
                        ? "border-[#ffc300]/55 bg-[#ffc300]/[0.08]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04] hover:translate-x-1"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full bg-[#ffc300]"
                      />
                    )}
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors ${
                        active ? "bg-[#ffc300] text-[#06070a]" : "bg-white/[0.06] text-[#b4bac3]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <strong className="text-sm sm:text-base font-semibold text-[#eef0f3]">{tab.title}</strong>
                      <span className="text-xs sm:text-sm leading-relaxed text-[#b4bac3]">{tab.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#ffc300] hover:bg-white text-[#06070a] px-7 py-3.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                onClick={() => onOpenJoin("host")}
              >
                <span>Launch Host Studio</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#b4bac3]">
                <CheckCircle2 className="h-4 w-4 text-[#6dff9c]" />
                <span>Escrow-protected fees · Direct UTR settlement</span>
              </span>
            </div>
          </div>

          {/* Right live interactive studio preview */}
          <div
            className="rounded-3xl border border-white/15 bg-gradient-to-br from-[#13161f]/95 to-[#090b10] shadow-[0_30px_90px_rgba(0,0,0,0.65)] overflow-hidden transition-transform duration-300 hover:-translate-y-1 hover:border-[#ffc300]/35"
            data-reveal=""
            data-delay="120"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.02] px-5 py-3.5">
              <span className="inline-flex items-center gap-2 text-sm font-extrabold tracking-tight text-white">
                GELAVU
                <span className="rounded-full bg-[#ffc300]/15 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.14em] text-[#ffc300]">
                  STUDIO
                </span>
              </span>
              <div className="flex gap-1.5 text-xs text-[#7c828c]">
                <span className={`rounded-full px-3 py-1 transition-colors ${activeTab === "escrow" ? "bg-[#ffc300] text-[#06070a] font-bold" : ""}`}>
                  Overview
                </span>
                <span className={`rounded-full px-3 py-1 transition-colors ${activeTab === "brackets" ? "bg-[#ffc300] text-[#06070a] font-bold" : ""}`}>
                  Fixtures
                </span>
                <span className={`rounded-full px-3 py-1 transition-colors ${activeTab === "umpire" ? "bg-[#ffc300] text-[#06070a] font-bold" : ""}`}>
                  Courts &amp; QR
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.16em] text-[#7c828c]">
                    BENGALURU OPEN CIRCUIT
                  </p>
                  <p className="mt-1 text-lg sm:text-xl font-bold text-white">
                    {activeTab === "escrow" && "Escrow & Entry Ledger"}
                    {activeTab === "brackets" && "Automated Draw Matrix"}
                    {activeTab === "umpire" && "Live Court QR Console"}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6dff9c]/30 bg-[#6dff9c]/10 px-3 py-1 text-xs font-semibold text-[#6dff9c]">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#6dff9c] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#6dff9c]" />
                  </span>
                  Live Sync
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <span className="text-[10px] font-semibold tracking-[0.14em] text-[#7c828c] block">CONFIRMED</span>
                  <strong className="mt-1 block text-xl sm:text-2xl font-bold text-white">186</strong>
                  <em className="not-italic text-xs text-[#6dff9c]">+24 this week</em>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <span className="text-[10px] font-semibold tracking-[0.14em] text-[#7c828c] block">ESCROW POOL</span>
                  <strong className="mt-1 block text-xl sm:text-2xl font-bold text-white">₹1.42L</strong>
                  <em className="not-italic text-xs text-[#ffc300]">92% settled</em>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <span className="text-[10px] font-semibold tracking-[0.14em] text-[#7c828c] block">SLOTS LEFT</span>
                  <strong className="mt-1 block text-xl sm:text-2xl font-bold text-white">34</strong>
                  <em className="not-italic text-xs text-[#b4bac3]">Across 6 divs</em>
                </div>
              </div>

              <div key={activeTab} className="animate-[fade-up_0.3s_cubic-bezier(0.22,1,0.36,1)_both]">
                {activeTab === "escrow" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-white/10 bg-white/[0.025] p-3.5">
                      <div className="flex justify-between text-xs text-[#b4bac3] mb-3">
                        <span>Registration pace</span>
                        <span>Last 12 days</span>
                      </div>
                      <div className="flex h-16 items-end gap-1.5">
                        {PACE_BARS.map((h, i) => (
                          <span
                            key={i}
                            className={`flex-1 rounded-t transition-all ${
                              i >= 10
                                ? "bg-gradient-to-t from-[#ffc300] to-[#ffe066] shadow-[0_0_12px_rgba(255,195,0,0.35)]"
                                : "bg-white/20 hover:bg-white/40"
                            }`}
                            style={{ height: `${h}%` }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.025] p-3.5 space-y-2.5">
                      <div className="flex justify-between text-xs text-[#b4bac3]">
                        <span>Live activity</span>
                        <span>UPI Escrow</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-[10px] font-bold text-white">
                          AM
                        </span>
                        <div className="min-w-0">
                          <b className="block text-xs text-[#eef0f3]">Arjun registered</b>
                          <span className="block text-[11px] text-[#7c828c]">Men&apos;s Singles · 2m ago</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#ffc300]/20 text-[10px] font-bold text-[#ffc300]">
                          SK
                        </span>
                        <div className="min-w-0">
                          <b className="block text-xs text-[#eef0f3]">Payment verified</b>
                          <span className="block text-[11px] text-[#7c828c]">₹799 · 8m ago</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "brackets" && (
                  <div className="rounded-xl border border-white/10 bg-white/[0.025] p-3.5">
                    <div className="flex justify-between text-xs text-[#b4bac3] mb-3">
                      <span>Semifinal &amp; Final Seeded Tree</span>
                      <span>Auto-advancing</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                      <div className="space-y-2">
                        <div className="flex justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
                          <span>#1 Arjun M.</span>
                          <b>21–16</b>
                        </div>
                        <div className="flex justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
                          <span>#4 Rohan S.</span>
                          <b>14–21</b>
                        </div>
                      </div>
                      <div className="flex justify-between rounded-lg border border-[#ffc300]/45 bg-[#ffc300]/[0.08] px-3 py-2.5 text-xs">
                        <span>Final · Court 1</span>
                        <b className="text-[#6dff9c]">LIVE 19–18</b>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "umpire" && (
                  <div className="rounded-xl border border-white/10 bg-white/[0.025] p-3.5 space-y-2">
                    <div className="flex justify-between text-xs text-[#b4bac3] mb-2">
                      <span>Active Court Umpire Tokens</span>
                      <span>Zero app install</span>
                    </div>
                    <div className="flex justify-between items-center rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
                      <span>Court 01 · Finals</span>
                      <span className="font-semibold text-[#6dff9c]">QR Claimed · Vikram</span>
                    </div>
                    <div className="flex justify-between items-center rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
                      <span>Court 02 · Mixed Doubles</span>
                      <span className="text-[#b4bac3]">QR Ready · Scan to Score</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-[#6dff9c]/30 bg-[#6dff9c]/[0.07] px-3.5 py-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#6dff9c] text-xs font-black text-[#06070a]">
                  ✓
                </span>
                <div>
                  <b className="block text-xs text-white">Escrow payment cleared</b>
                  <span className="block text-[11px] text-[#b4bac3]">₹1,198 · Mixed Doubles · just now</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 10-Sport Native Engine Strip */}
        <div className="mt-14 rounded-3xl border border-white/10 bg-[#0d1016]/85 p-6 sm:p-8" data-reveal="">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffc300]">
                10 Sports Built In · One Unified Host Plan
              </p>
              <h3 className="mt-1 text-xl sm:text-2xl font-bold text-white">
                Sport-specific rules, brackets &amp; live umpire consoles out of the box
              </h3>
            </div>
            <Link
              href="/for-hosts"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs sm:text-sm font-semibold text-[#eef0f3] hover:border-[#ffc300] hover:text-[#ffc300] transition-colors"
            >
              See all sport rules &amp; pricing
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {SUPPORTED_SPORTS_OVERVIEW.map((sport, index) => (
              <div
                key={sport.name}
                className="group rounded-2xl border border-white/10 bg-white/[0.02] p-4 hover:border-[#ffc300]/50 hover:bg-white/[0.04] transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block rounded-full bg-[#ffc300]/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffc300]">
                    {sport.tier}
                  </span>
                  <span className="text-xs font-semibold text-white/30 group-hover:text-[#ffc300]/80 transition-colors">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <p className="mt-2.5 text-sm sm:text-base font-bold text-white">{sport.name}</p>
                <p className="mt-0.5 text-xs leading-snug text-[#9aa0a9]">{sport.rule}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function GelavuRankingsAndFlowSection({ onOpenJoin }: GelavuProductSectionsProps) {
  const categories = Object.keys(LEADERBOARD_DATA);
  const [selectedCategory, setSelectedCategory] = useState<string>(categories[0]);
  const rows = LEADERBOARD_DATA[selectedCategory];

  return (
    <>
      {/* ═══ CIRCUIT RANKINGS & ATHLETE SPOTLIGHT ═══ */}
      <section className={SECTION_SHELL}>
        <div className="mx-auto max-w-[1480px] px-5 sm:px-10 lg:px-16">
          <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-8 lg:gap-12 items-stretch">
            {/* Spotlight card */}
            <div
              className="rounded-3xl border border-white/15 bg-[#0d1016]/90 p-6 sm:p-9 flex flex-col items-center text-center justify-between transition-transform duration-300 hover:-translate-y-1 hover:border-[#ffc300]/35"
              data-reveal=""
            >
              <div className="w-full flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1 text-xs font-semibold text-[#d6dae0]">
                  <Crown className="h-3.5 w-3.5 text-[#ffc300]" />
                  Player of the Month
                </span>
                <span className="rounded-full bg-[#ffc300] px-3.5 py-1 text-xs font-bold text-[#06070a]">
                  Circuit Rank #1
                </span>
              </div>

              <div className="relative my-7">
                <div className="relative grid h-32 w-32 place-items-center rounded-full bg-gradient-to-br from-[#ffc300]/20 to-[#0d1016] border-2 border-[#ffc300] shadow-[0_0_44px_rgba(255,195,0,0.2)]">
                  <span className="text-4xl font-extrabold tracking-tighter text-white">AM</span>
                </div>
                <span className="absolute right-0 bottom-0 grid h-8 w-8 place-items-center rounded-full border-[3px] border-[#0d1016] bg-[#ffc300]">
                  <Trophy className="h-4 w-4 text-[#06070a]" />
                </span>
              </div>

              <div>
                <p className="text-xs font-bold tracking-[0.16em] text-[#7c828c]">
                  BENGALURU · VERIFIED ATHLETE
                </p>
                <h3 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Arjun Mehta
                </h3>
              </div>

              <div className="mt-6 w-full grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-white/10 bg-white/[0.025] py-3 px-2">
                  <strong className="block text-xl sm:text-2xl font-bold text-white">89%</strong>
                  <span className="block text-[11px] tracking-[0.12em] text-[#7c828c]">WIN RATE</span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.025] py-3 px-2">
                  <strong className="block text-xl sm:text-2xl font-bold text-white">4</strong>
                  <span className="block text-[11px] tracking-[0.12em] text-[#7c828c]">TITLES WON</span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.025] py-3 px-2">
                  <strong className="block text-xl sm:text-2xl font-bold text-[#ffc300]">
                    <Flame className="inline h-4 w-4 mr-0.5 -mt-0.5" />
                    12
                  </strong>
                  <span className="block text-[11px] tracking-[0.12em] text-[#7c828c]">STREAK</span>
                </div>
              </div>
            </div>

            {/* Leaderboard card */}
            <div
              className="rounded-3xl border border-white/15 bg-[#0d1016]/90 p-6 sm:p-9 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1 hover:border-[#ffc300]/35"
              data-reveal=""
              data-delay="120"
            >
              <div>
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-[#ffc300]">
                  Earn Your Rank
                </p>
                <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#eef0f3]">
                  Every match builds your story.
                </h2>
                <p className="mt-3 text-base sm:text-lg leading-relaxed text-[#b4bac3]">
                  Verified court scores turn into official district ELO rankings, form
                  streaks, and championship milestones across every sport.
                </p>

                <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
                    <span className="text-xs font-bold tracking-[0.14em] text-[#7c828c]">
                      CITY CIRCUIT LEADERBOARD
                    </span>
                    <div className="flex flex-wrap gap-1.5" role="tablist">
                      {categories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          role="tab"
                          aria-selected={selectedCategory === cat}
                          onClick={() => setSelectedCategory(cat)}
                          className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                            selectedCategory === cat
                              ? "border-[#ffc300] bg-[#ffc300]/15 text-[#ffc300]"
                              : "border-white/10 text-[#b4bac3] hover:text-white"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 animate-[fade-up_0.3s_cubic-bezier(0.22,1,0.36,1)_both]" key={selectedCategory}>
                    {rows.map((r, idx) => (
                      <div
                        key={r.name}
                        className={`relative overflow-hidden flex items-center gap-3.5 rounded-xl border px-4 py-3.5 transition-transform hover:translate-x-1 ${
                          idx === 0
                            ? "border-[#ffc300]/45 bg-[#ffc300]/[0.06]"
                            : "border-white/10 bg-white/[0.02]"
                        }`}
                      >
                        <span className={`w-6 text-xs font-bold ${idx === 0 ? "text-[#ffc300]" : "text-[#7c828c]"}`}>
                          {r.rank}
                        </span>
                        <div className="flex-1 min-w-0">
                          <strong className="block text-sm sm:text-base text-[#eef0f3]">{r.name}</strong>
                          <span className="block text-xs text-[#7c828c]">
                            {r.city} · {r.record}
                          </span>
                        </div>
                        <div className="text-right">
                          <strong className={`block text-sm sm:text-base ${idx === 0 ? "text-[#ffc300]" : "text-[#eef0f3]"}`}>
                            {r.winRate}
                          </strong>
                          <span className="block text-xs text-[#7c828c]">{r.titles}</span>
                        </div>
                        <span
                          aria-hidden="true"
                          className="absolute left-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent to-[#ffc300]/75"
                          style={{ width: r.winRate }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#7c828c]">
                <span>Updated live after every verified match</span>
                <Link href="/tournaments" className="font-semibold text-[#ffc300] hover:underline inline-flex items-center gap-1">
                  Browse live tournaments <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ THREE STEPS. GAME ON. + FAQ ═══ */}
      <section className={SECTION_SHELL}>
        <div className="mx-auto max-w-[1480px] px-5 sm:px-10 lg:px-16">
          <div className="max-w-xl" data-reveal="">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-[#ffc300]">
              How It Works
            </p>
            <h2 className="mt-3 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] leading-[0.98] text-[#eef0f3]">
              Three steps. <span className="text-[#ffc300]">Game on.</span>
            </h2>
            <p className="mt-3 text-base sm:text-lg leading-relaxed text-[#b4bac3]">
              Find a tournament, lock your spot via UPI escrow in seconds, and play
              with live court scoring.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-5">
            <article className="rounded-2xl border border-white/15 bg-[#0d1016]/90 p-6 sm:p-7 flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#ffc300]/45" data-reveal="">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-extrabold tracking-tight text-[#ffc300]/90">01</span>
                  <span className="text-xs font-bold tracking-[0.16em] text-[#7c828c]">DISCOVER</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white">Find your event</h3>
                <p className="text-sm sm:text-base leading-relaxed text-[#b4bac3]">
                  Filter by city, sport, skill tier, and open slots. Clear entry fees
                  and verified hosts only.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-full bg-[#ffc300] px-3 py-1 text-xs font-bold text-[#06070a]">Bengaluru</span>
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#b4bac3]">Indiranagar</span>
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#b4bac3]">HSR</span>
              </div>
            </article>

            <article className="rounded-2xl border border-white/15 bg-[#0d1016]/90 p-6 sm:p-7 flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#ffc300]/45" data-reveal="" data-delay="100">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-extrabold tracking-tight text-[#ffc300]/90">02</span>
                  <span className="text-xs font-bold tracking-[0.16em] text-[#7c828c]">CHECKOUT</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white">Enter in seconds</h3>
                <p className="text-sm sm:text-base leading-relaxed text-[#b4bac3]">
                  Pick singles, doubles, or squads, split entry fees with your partner, and pay
                  via Razorpay UPI escrow.
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
                <div>
                  <b className="block text-xs sm:text-sm text-[#eef0f3]">Doubles Split-Pay Linked</b>
                  <span className="block text-xs text-[#7c828c]">₹379 / player · Escrow protected</span>
                </div>
                <span className="rounded-full bg-[#6dff9c]/15 px-2.5 py-1 text-xs font-semibold text-[#6dff9c]">
                  Locked ✓
                </span>
              </div>
            </article>

            <article className="rounded-2xl border border-white/15 bg-[#0d1016]/90 p-6 sm:p-7 flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#ffc300]/45" data-reveal="" data-delay="200">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-extrabold tracking-tight text-[#ffc300]/90">03</span>
                  <span className="text-xs font-bold tracking-[0.16em] text-[#7c828c]">COMPETE</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white">Play. Score. Rise.</h3>
                <p className="text-sm sm:text-base leading-relaxed text-[#b4bac3]">
                  Receive court alerts, follow live QR scores in real time, and climb
                  official city rankings.
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
                <div>
                  <b className="block text-xs sm:text-sm text-[#6dff9c]">● COURT 2 · FINALS</b>
                  <span className="block text-xs text-[#7c828c]">Mehta / Rao vs Shah / Hegde</span>
                </div>
                <span className="text-base font-extrabold text-white">21–19</span>
              </div>
            </article>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1.3fr_0.9fr] gap-6 items-center rounded-3xl border border-white/15 bg-[#0d1016]/90 p-6 sm:p-8" data-reveal="">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffc300]">
                Good To Know
              </p>
              <div className="mt-3 space-y-2.5 text-sm sm:text-base text-[#b4bac3]">
                <p>
                  <strong className="text-white">Is payment safe?</strong> Razorpay UPI escrow holds entry fees
                  until the tournament runs cleanly.
                </p>
                <p>
                  <strong className="text-white">What if an event cancels?</strong> Automatic 100% refund back
                  to your original UPI or bank account.
                </p>
                <p>
                  <strong className="text-white">No doubles partner yet?</strong> Join solo and get matched
                  via the Smart Partner Draw.
                </p>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffc300]">
                Ready?
              </p>
              <h3 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Your next match starts here.
              </h3>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="inline-flex items-center rounded-full bg-[#ffc300] hover:bg-white text-[#06070a] px-6 py-3 text-sm font-semibold transition-colors cursor-pointer"
                  onClick={() => onOpenJoin("player")}
                >
                  Find Tournaments
                </button>
                <button
                  type="button"
                  className="inline-flex items-center rounded-full border border-white/20 hover:border-white text-[#eef0f3] px-6 py-3 text-sm font-medium transition-colors cursor-pointer"
                  onClick={() => onOpenJoin("host")}
                >
                  Host One
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
