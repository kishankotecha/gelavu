"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Trophy,
  Flame,
  Search,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Award,
  Crown,
  ChevronDown,
  Medal,
} from "lucide-react";

interface RankedAthlete {
  rank: string;
  name: string;
  city: string;
  club: string;
  category: string;
  rating: number;
  tier: "Grand Master" | "Master" | "Circuit Pro" | "Challenger";
  record: string;
  winRate: string;
  titles: number;
  streak: number;
  trend: string;
  avatarUrl?: string;
}

const CIRCUIT_PLAYERS: RankedAthlete[] = [
  // Bengaluru Players
  {
    rank: "01",
    name: "Arjun Mehta",
    city: "Bengaluru",
    club: "Game Theory Indiranagar",
    category: "Men's Singles",
    rating: 1842,
    tier: "Grand Master",
    record: "18-2",
    winRate: "89%",
    titles: 4,
    streak: 12,
    trend: "+24",
    avatarUrl: "/images/athletes/arjun-mehta.jpg",
  },
  {
    rank: "02",
    name: "Nikhil Rao",
    city: "Bengaluru",
    club: "SmashZone Koramangala",
    category: "Men's Singles",
    rating: 1809,
    tier: "Grand Master",
    record: "16-3",
    winRate: "84%",
    titles: 3,
    streak: 7,
    trend: "+16",
    avatarUrl: "/images/athletes/nikhil-rao.jpg",
  },
  {
    rank: "03",
    name: "Rohan Shah",
    city: "Mysuru",
    club: "Ace Badminton Mysuru",
    category: "Men's Singles",
    rating: 1751,
    tier: "Master",
    record: "14-4",
    winRate: "78%",
    titles: 2,
    streak: 5,
    trend: "+8",
    avatarUrl: "/images/athletes/rohan-shah.jpg",
  },
  {
    rank: "04",
    name: "Aditya Hegde",
    city: "Bengaluru",
    club: "Feather Club Sector 2, HSR",
    category: "Men's Singles",
    rating: 1715,
    tier: "Master",
    record: "12-3",
    winRate: "80%",
    titles: 2,
    streak: 4,
    trend: "+12",
  },
  {
    rank: "05",
    name: "Varun Shenoy",
    city: "Mangaluru",
    club: "Coast Shuttlers Academy",
    category: "Men's Singles",
    rating: 1682,
    tier: "Master",
    record: "11-5",
    winRate: "69%",
    titles: 1,
    streak: 1,
    trend: "-4",
  },
  {
    rank: "06",
    name: "Kiran Shah",
    city: "Bengaluru",
    club: "Suraksha Arena Whitefield",
    category: "Men's Singles",
    rating: 1650,
    tier: "Circuit Pro",
    record: "10-4",
    winRate: "71%",
    titles: 1,
    streak: 2,
    trend: "+6",
  },

  // Mumbai Players
  {
    rank: "07",
    name: "Siddharth Deshmukh",
    city: "Mumbai",
    club: "Bandra Gymkhana",
    category: "Men's Singles",
    rating: 1815,
    tier: "Grand Master",
    record: "17-2",
    winRate: "89%",
    titles: 3,
    streak: 9,
    trend: "+28",
  },
  {
    rank: "08",
    name: "Pranav Kulkarni",
    city: "Mumbai",
    club: "Andheri Sports Complex",
    category: "Men's Singles",
    rating: 1740,
    tier: "Master",
    record: "13-4",
    winRate: "76%",
    titles: 2,
    streak: 3,
    trend: "+14",
  },

  // Delhi NCR Players
  {
    rank: "09",
    name: "Kabir Malhotra",
    city: "Delhi NCR",
    club: "Siri Fort Sports Complex",
    category: "Men's Singles",
    rating: 1828,
    tier: "Grand Master",
    record: "19-3",
    winRate: "86%",
    titles: 4,
    streak: 8,
    trend: "+22",
  },
  {
    rank: "10",
    name: "Aman Verma",
    city: "Delhi NCR",
    club: "Saket Sports Club",
    category: "Men's Singles",
    rating: 1695,
    tier: "Master",
    record: "12-5",
    winRate: "70%",
    titles: 1,
    streak: 2,
    trend: "+10",
  },

  // Hyderabad Players
  {
    rank: "11",
    name: "Vikram Varma",
    city: "Hyderabad",
    club: "Gachibowli Stadium",
    category: "Men's Singles",
    rating: 1835,
    tier: "Grand Master",
    record: "18-3",
    winRate: "85%",
    titles: 3,
    streak: 11,
    trend: "+30",
  },

  // Women's Singles Players
  {
    rank: "01",
    name: "Kavya S. Rao",
    city: "Bengaluru",
    club: "Game Theory Indiranagar",
    category: "Women's Singles",
    rating: 1790,
    tier: "Grand Master",
    record: "15-1",
    winRate: "93%",
    titles: 4,
    streak: 10,
    trend: "+26",
  },
  {
    rank: "02",
    name: "Pooja Reddy",
    city: "Hyderabad",
    club: "Pullela Gopichand Academy",
    category: "Women's Singles",
    rating: 1762,
    tier: "Master",
    record: "14-2",
    winRate: "87%",
    titles: 3,
    streak: 6,
    trend: "+18",
  },
  {
    rank: "03",
    name: "Ananya Deshmukh",
    city: "Mumbai",
    club: "CCI Mumbai",
    category: "Women's Singles",
    rating: 1718,
    tier: "Master",
    record: "12-3",
    winRate: "80%",
    titles: 2,
    streak: 4,
    trend: "+12",
  },

  // Men's Doubles
  {
    rank: "01",
    name: "Arjun & Nikhil",
    city: "Bengaluru",
    club: "SmashZone Koramangala",
    category: "Men's Doubles",
    rating: 1860,
    tier: "Grand Master",
    record: "21-1",
    winRate: "95%",
    titles: 5,
    streak: 14,
    trend: "+32",
  },
  {
    rank: "02",
    name: "Kabir & Aman",
    city: "Delhi NCR",
    club: "Siri Fort Sports Complex",
    category: "Men's Doubles",
    rating: 1795,
    tier: "Grand Master",
    record: "16-3",
    winRate: "84%",
    titles: 3,
    streak: 7,
    trend: "+15",
  },
  {
    rank: "03",
    name: "Siddharth & Pranav",
    city: "Mumbai",
    club: "Bandra Gymkhana",
    category: "Men's Doubles",
    rating: 1770,
    tier: "Master",
    record: "15-4",
    winRate: "79%",
    titles: 2,
    streak: 5,
    trend: "+11",
  },

  // Mixed Doubles
  {
    rank: "01",
    name: "Arjun & Kavya",
    city: "Bengaluru",
    club: "Game Theory Indiranagar",
    category: "Mixed Doubles",
    rating: 1855,
    tier: "Grand Master",
    record: "17-1",
    winRate: "94%",
    titles: 4,
    streak: 13,
    trend: "+28",
  },
  {
    rank: "02",
    name: "Vikram & Pooja",
    city: "Hyderabad",
    club: "Gachibowli Stadium",
    category: "Mixed Doubles",
    rating: 1810,
    tier: "Grand Master",
    record: "15-2",
    winRate: "88%",
    titles: 3,
    streak: 8,
    trend: "+20",
  },
  {
    rank: "03",
    name: "Siddharth & Ananya",
    city: "Mumbai",
    club: "CCI Mumbai",
    category: "Mixed Doubles",
    rating: 1745,
    tier: "Master",
    record: "13-3",
    winRate: "81%",
    titles: 2,
    streak: 4,
    trend: "+14",
  },
];

const CITIES = [
  "All India",
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "Mysuru",
];

const CATEGORIES = [
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Mixed Doubles",
];

export function RankingsDirectory() {
  const [selectedCity, setSelectedCity] = useState("All India");
  const [selectedCategory, setSelectedCategory] = useState("Men's Singles");
  const [sortBy, setSortBy] = useState<"elo" | "winRate" | "titles" | "streak">("elo");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredPlayers = useMemo(() => {
    const list = CIRCUIT_PLAYERS.filter((p) => {
      // Category match
      if (p.category !== selectedCategory) return false;

      // City match
      if (
        selectedCity !== "All India" &&
        p.city.toLowerCase() !== selectedCity.toLowerCase()
      ) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.club.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q)
        );
      }

      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === "winRate") {
        return parseInt(b.winRate) - parseInt(a.winRate);
      }
      if (sortBy === "titles") {
        return b.titles - a.titles;
      }
      if (sortBy === "streak") {
        return b.streak - a.streak;
      }
      return b.rating - a.rating; // default Elo
    });
  }, [selectedCategory, selectedCity, searchQuery, sortBy]);

  const topThree = filteredPlayers.slice(0, 3);

  return (
    <div className="space-y-10 sm:space-y-14 font-sans">
      
      {/* ============================================================ */}
      {/* HERO SECTION: High-Converting SEO Circuit Authority Banner   */}
      {/* ============================================================ */}
      <div className="rounded-3xl bg-navy text-white p-6 sm:p-10 shadow-2xl border border-navy/20 relative overflow-hidden">
        {/* Subtle decorative badminton court geometry */}
        <div className="pointer-events-none absolute -right-12 -bottom-12 w-96 h-96 opacity-10" aria-hidden="true">
          <svg viewBox="0 0 200 200" fill="none" stroke="white" strokeWidth="2">
            <rect x="10" y="10" width="180" height="180" rx="8" />
            <line x1="100" y1="10" x2="100" y2="190" />
            <line x1="10" y1="100" x2="190" y2="100" />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-coral/30 text-coral text-xs font-black uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-coral animate-pulse" />
              <span>OFFICIAL BADMINTON CIRCUIT STANDINGS · 2026</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              City Circuit Badminton Rankings
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
              BWF-calibrated Elo ratings calculated live after every officially sanctioned tournament.
              Compete in local district opens, rise through the ranking tiers, and build your permanent athlete profile.
            </p>

            {/* 4 Trust & Ranking Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3">
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                <ShieldCheck className="w-4 h-4 text-coral shrink-0" />
                <span className="font-semibold text-white">BWF-Aligned Elo</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                <Trophy className="w-4 h-4 text-coral shrink-0" />
                <span className="font-semibold text-white">Verified Matches</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                <Sparkles className="w-4 h-4 text-coral shrink-0" />
                <span className="font-semibold text-white">Live Points Sync</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                <Flame className="w-4 h-4 text-coral shrink-0" />
                <span className="font-semibold text-white">District Seeds</span>
              </div>
            </div>
          </div>

          {/* Circuit Status Quick Box */}
          <div className="shrink-0 w-full lg:w-72 bg-white/5 backdrop-blur-md border border-white/15 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className="text-xs font-black uppercase tracking-wider text-slate-300">Circuit Status</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-coral bg-coral/10 px-2 py-0.5 rounded-full border border-coral/20">
                <span className="w-1.5 h-1.5 rounded-full bg-coral animate-ping" />
                Live Season
              </span>
            </div>
            
            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Rated Athletes</span>
                <span className="font-bold text-white text-sm">1,420+</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Officiated Matches</span>
                <span className="font-bold text-white text-sm">14,820</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Active Metro Circuits</span>
                <span className="font-bold text-white text-sm">5 Cities</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-white/10">
                <span className="text-slate-400">Weekly Calibration</span>
                <span className="font-black text-coral">Sun 11:59 PM</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* TOP 3 PODIUM SHOWCASE: High-Priority Visual Ranking Spotlight*/}
      {/* ============================================================ */}
      {topThree.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-coral" />
              <span className="text-xs font-black uppercase tracking-wider text-white">
                Podium Leaders · {selectedCity} ({selectedCategory})
              </span>
            </div>
            <span className="text-xs font-semibold text-slate-400 hidden sm:inline">
              Calibrated live from official tournament match scores
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {/* 1st Place (Gold / Center Spotlight) */}
            {topThree[0] && (
              <div className="rounded-3xl bg-white border-2 border-coral p-6 shadow-2xl text-navy relative overflow-hidden order-1 md:order-2 flex flex-col justify-between">
                <div className="absolute top-0 right-0 bg-coral text-navy text-[11px] font-black uppercase px-3 py-1 rounded-bl-xl shadow-xs flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5" />
                  <span>SEED #1 · GOLD</span>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex items-center gap-4">
                    <div
                      className="w-16 h-16 rounded-2xl bg-cover bg-center border-3 border-coral shadow-md bg-navy shrink-0"
                      style={{
                        backgroundImage: topThree[0].avatarUrl
                          ? `url(${topThree[0].avatarUrl})`
                          : "url(/images/athletes/arjun-mehta.jpg)",
                      }}
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-coral block">
                        {topThree[0].city} · {topThree[0].tier}
                      </span>
                      <h3 className="text-xl font-black text-navy truncate">
                        {topThree[0].name}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">
                        {topThree[0].club}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                    <div className="bg-[#F4EDE0] rounded-xl p-2 border border-navy/10">
                      <span className="text-xs text-slate-500 font-bold block">Elo</span>
                      <strong className="text-base font-black text-navy">{topThree[0].rating}</strong>
                    </div>
                    <div className="bg-[#F4EDE0] rounded-xl p-2 border border-navy/10">
                      <span className="text-xs text-slate-500 font-bold block">Win %</span>
                      <strong className="text-base font-black text-navy">{topThree[0].winRate}</strong>
                    </div>
                    <div className="bg-[#F4EDE0] rounded-xl p-2 border border-navy/10">
                      <span className="text-xs text-slate-500 font-bold block">Titles</span>
                      <strong className="text-base font-black text-coral">{topThree[0].titles}</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-navy/10 flex items-center justify-between text-xs text-slate-600 font-semibold mt-4">
                  <span>Record: <strong>{topThree[0].record}</strong></span>
                  <span className="flex items-center gap-1 text-coral font-bold">
                    <Flame className="w-3.5 h-3.5" /> {topThree[0].streak} Streak
                  </span>
                </div>
              </div>
            )}

            {/* 2nd Place (Silver) */}
            {topThree[1] && (
              <div className="rounded-3xl bg-white border border-navy/15 p-6 shadow-xl text-navy relative overflow-hidden order-2 md:order-1 flex flex-col justify-between">
                <div className="absolute top-0 right-0 bg-slate-200 text-navy text-[10px] font-black uppercase px-2.5 py-1 rounded-bl-xl">
                  <span>SEED #2 · SILVER</span>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex items-center gap-4">
                    <div
                      className="w-14 h-14 rounded-2xl bg-cover bg-center border-2 border-slate-300 shadow-sm bg-navy shrink-0"
                      style={{
                        backgroundImage: topThree[1].avatarUrl
                          ? `url(${topThree[1].avatarUrl})`
                          : undefined,
                      }}
                    >
                      {!topThree[1].avatarUrl && (
                        <div className="w-full h-full flex items-center justify-center font-bold text-sm text-white">
                          {topThree[1].name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                        {topThree[1].city} · {topThree[1].tier}
                      </span>
                      <h3 className="text-lg font-black text-navy truncate">
                        {topThree[1].name}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">
                        {topThree[1].club}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                    <div className="bg-[#FAF6F0] rounded-xl p-2 border border-navy/10">
                      <span className="text-xs text-slate-500 font-bold block">Elo</span>
                      <strong className="text-sm font-black text-navy">{topThree[1].rating}</strong>
                    </div>
                    <div className="bg-[#FAF6F0] rounded-xl p-2 border border-navy/10">
                      <span className="text-xs text-slate-500 font-bold block">Win %</span>
                      <strong className="text-sm font-black text-navy">{topThree[1].winRate}</strong>
                    </div>
                    <div className="bg-[#FAF6F0] rounded-xl p-2 border border-navy/10">
                      <span className="text-xs text-slate-500 font-bold block">Titles</span>
                      <strong className="text-sm font-black text-navy">{topThree[1].titles}</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-navy/10 flex items-center justify-between text-xs text-slate-600 font-semibold mt-4">
                  <span>Record: <strong>{topThree[1].record}</strong></span>
                  <span className="text-slate-500 font-medium">Trend: {topThree[1].trend}</span>
                </div>
              </div>
            )}

            {/* 3rd Place (Bronze) */}
            {topThree[2] && (
              <div className="rounded-3xl bg-white border border-navy/15 p-6 shadow-xl text-navy relative overflow-hidden order-3 flex flex-col justify-between">
                <div className="absolute top-0 right-0 bg-[#EFECE3] text-amber-900 border-b border-l border-amber-300 text-[10px] font-black uppercase px-2.5 py-1 rounded-bl-xl">
                  <span>SEED #3 · BRONZE</span>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex items-center gap-4">
                    <div
                      className="w-14 h-14 rounded-2xl bg-cover bg-center border-2 border-amber-400 shadow-sm bg-navy shrink-0"
                      style={{
                        backgroundImage: topThree[2].avatarUrl
                          ? `url(${topThree[2].avatarUrl})`
                          : undefined,
                      }}
                    >
                      {!topThree[2].avatarUrl && (
                        <div className="w-full h-full flex items-center justify-center font-bold text-sm text-white">
                          {topThree[2].name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                        {topThree[2].city} · {topThree[2].tier}
                      </span>
                      <h3 className="text-lg font-black text-navy truncate">
                        {topThree[2].name}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">
                        {topThree[2].club}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                    <div className="bg-[#FAF6F0] rounded-xl p-2 border border-navy/10">
                      <span className="text-xs text-slate-500 font-bold block">Elo</span>
                      <strong className="text-sm font-black text-navy">{topThree[2].rating}</strong>
                    </div>
                    <div className="bg-[#FAF6F0] rounded-xl p-2 border border-navy/10">
                      <span className="text-xs text-slate-500 font-bold block">Win %</span>
                      <strong className="text-sm font-black text-navy">{topThree[2].winRate}</strong>
                    </div>
                    <div className="bg-[#FAF6F0] rounded-xl p-2 border border-navy/10">
                      <span className="text-xs text-slate-500 font-bold block">Titles</span>
                      <strong className="text-sm font-black text-navy">{topThree[2].titles}</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-navy/10 flex items-center justify-between text-xs text-slate-600 font-semibold mt-4">
                  <span>Record: <strong>{topThree[2].record}</strong></span>
                  <span className="text-slate-500 font-medium">Trend: {topThree[2].trend}</span>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ============================================================ */}
      {/* FILTER & SEARCH COMMAND CONSOLE                              */}
      {/* ============================================================ */}
      <div className="space-y-4">
        {/* Row 1: City Chips, Search & High Priority Sort */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 mr-1 hidden sm:inline">
              Filter by City:
            </span>
            {CITIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCity(c)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  selectedCity === c
                    ? "bg-coral text-navy shadow-md font-black"
                    : "bg-white/5 border border-white/15 text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Right Controls: Search Box & Sort */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search athlete, club..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-4 rounded-full bg-white/5 border border-white/20 text-xs font-semibold text-white placeholder:text-slate-400 focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/20 transition-all shadow-xs"
              />
            </div>

            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="h-10 pl-3.5 pr-8 rounded-full bg-white/5 border border-white/20 text-xs font-bold text-slate-200 focus:outline-none focus:border-coral appearance-none cursor-pointer"
              >
                <option value="elo" className="bg-navy text-white">Sort: Highest Circuit Elo</option>
                <option value="winRate" className="bg-navy text-white">Sort: Highest Win Rate %</option>
                <option value="titles" className="bg-navy text-white">Sort: Most Titles Won</option>
                <option value="streak" className="bg-navy text-white">Sort: Winning Streak</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Row 2: Category Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const on = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    on
                      ? "bg-coral text-navy shadow-md font-black border border-coral"
                      : "bg-white/5 border border-white/15 text-slate-300 hover:border-white/30 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="text-xs font-semibold text-slate-400">
            Showing {filteredPlayers.length} ranked athletes in {selectedCity}
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* CIRCUIT LEADERBOARD TABLE                                    */}
      {/* ============================================================ */}
      <div className="overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF6F0] border-b border-navy/10 text-[11px] uppercase font-black text-navy tracking-wider">
              <tr>
                <th className="py-3.5 px-4 text-center w-16">Rank</th>
                <th className="py-3.5 px-4">Athlete &amp; Club</th>
                <th className="py-3.5 px-4 hidden sm:table-cell">City / District</th>
                <th className="py-3.5 px-4 text-center">Record (W-L)</th>
                <th className="py-3.5 px-4 text-center hidden md:table-cell">Win Rate</th>
                <th className="py-3.5 px-4 text-right">Circuit Elo</th>
                <th className="py-3.5 px-4 text-right hidden sm:table-cell">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10 text-navy bg-white">
              {filteredPlayers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 text-xs">
                    No ranked athletes matching your search criteria. Try selecting &quot;All India&quot;.
                  </td>
                </tr>
              ) : (
                filteredPlayers.map((player, idx) => {
                  const isGold = idx === 0;
                  const isSilver = idx === 1;
                  const isBronze = idx === 2;

                  return (
                    <tr
                      key={player.name + idx}
                      className="hover:bg-[#FAF6F0]/60 transition-colors group cursor-pointer"
                    >
                      {/* Rank Number */}
                      <td className="py-3.5 px-4 text-center font-black">
                        <span
                          className={`inline-grid h-7 w-7 place-items-center rounded-full text-xs font-black ${
                            isGold
                              ? "bg-coral text-navy shadow-sm"
                              : isSilver
                              ? "bg-slate-200 text-navy"
                              : isBronze
                              ? "bg-[#EFECE3] text-amber-900 border border-amber-300"
                              : "text-slate-500 font-mono"
                          }`}
                        >
                          {player.rank}
                        </span>
                      </td>

                      {/* Player Name & Club */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 rounded-full bg-navy/10 border border-navy/15 bg-cover bg-center shrink-0"
                            style={{
                              backgroundImage: player.avatarUrl
                                ? `url(${player.avatarUrl})`
                                : undefined,
                            }}
                          >
                            {!player.avatarUrl && (
                              <div className="w-full h-full flex items-center justify-center font-bold text-xs text-navy">
                                {player.name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                          </div>
                          <div>
                            <span className="font-bold text-navy group-hover:text-coral transition-colors block">
                              {player.name}
                            </span>
                            <span className="text-[11px] text-slate-500 block truncate max-w-xs">
                              {player.club}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* City */}
                      <td className="py-3.5 px-4 hidden sm:table-cell text-xs font-semibold text-slate-600">
                        {player.city}
                      </td>

                      {/* Record */}
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-xs text-navy">
                        {player.record}
                      </td>

                      {/* Win Rate */}
                      <td className="py-3.5 px-4 text-center font-bold text-xs text-navy hidden md:table-cell">
                        {player.winRate}
                      </td>

                      {/* Circuit Elo & Tier */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex flex-col items-end">
                          <span className="font-black text-navy text-sm font-mono">
                            {player.rating}
                          </span>
                          <span className="text-[9px] uppercase font-bold text-slate-600 tracking-wider">
                            {player.tier}
                          </span>
                        </div>
                      </td>

                      {/* Trend */}
                      <td className="py-3.5 px-4 text-right hidden sm:table-cell">
                        {player.trend.startsWith("+") ? (
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-emerald-800">
                            <TrendingUp className="w-3 h-3 text-emerald-700" />
                            {player.trend}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-rose-800">
                            <TrendingDown className="w-3 h-3 text-rose-700" />
                            {player.trend}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============================================================ */}
      {/* CALIBRATION GUIDE: Elo Rating System & Tiers                 */}
      {/* ============================================================ */}
      <section className="rounded-3xl bg-white border border-navy/15 p-6 sm:p-10 shadow-2xl space-y-6 text-navy">
        <div>
          <span className="text-coral text-xs font-black uppercase tracking-wider block">
            CALIBRATION &amp; TIER METHODOLOGY
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-navy mt-1">
            How Gelavu Circuit Elo Ratings Work
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
            Every match played in a sanctioned tournament awards rating points based on match margins, opponent strength, and tournament tier multipliers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <span className="text-[10px] font-black uppercase text-[#ffc300]">1800+ ELO</span>
            <h3 className="text-base font-bold text-white">Grand Master</h3>
            <p className="text-xs text-[#b4bac3] leading-relaxed font-normal">
              State &amp; national circuit champions, top 2% of registered tournament athletes.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <span className="text-[10px] font-black uppercase text-[#ffc300]">1650 – 1799 ELO</span>
            <h3 className="text-base font-bold text-white">Master</h3>
            <p className="text-xs text-[#b4bac3] leading-relaxed font-normal">
              Regular tournament semi-finalists and district club tier-1 competitive players.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <span className="text-[10px] font-black uppercase text-[#ffc300]">1500 – 1649 ELO</span>
            <h3 className="text-base font-bold text-white">Circuit Pro</h3>
            <p className="text-xs text-[#b4bac3] leading-relaxed font-normal">
              Intermediate-plus contenders with verified match wins across city open brackets.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <span className="text-[10px] font-black uppercase text-[#ffc300]">1300 – 1499 ELO</span>
            <h3 className="text-base font-bold text-white">Challenger</h3>
            <p className="text-xs text-[#b4bac3] leading-relaxed font-normal">
              Amateur &amp; weekend shuttlers entering verified competitive circuits for the first time.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* CLAIM PROFILE & BECOME SEEDED CTA BANNER                     */}
      {/* ============================================================ */}
      <section className="rounded-3xl bg-white/5 border border-white/15 text-white p-6 sm:p-10 shadow-2xl backdrop-blur-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-coral text-xs font-black uppercase tracking-wider">
            <Award className="w-4 h-4 text-coral" />
            <span>CLAIM YOUR ATHLETE ID</span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-white">
            Played in a Gelavu tournament? Get your verified badge.
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl font-normal">
            Track your head-to-head match history, download high-res achievement cards, and get seeded in your city&apos;s next open tournament.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/tournaments"
            className="bg-coral hover:brightness-105 text-navy font-black text-xs sm:text-sm px-6 py-3 rounded-full transition-all shadow-md inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <span>Enter a Tournament</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            className="border border-white/20 hover:bg-white/10 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-full transition-all whitespace-nowrap cursor-pointer"
          >
            Claim Athlete Profile
          </button>
        </div>
      </section>
    </div>
  );
}
