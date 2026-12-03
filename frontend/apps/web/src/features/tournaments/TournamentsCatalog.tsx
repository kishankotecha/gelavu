"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  ChevronDown,
  ArrowRight,
  ShieldCheck,
  Trophy,
  Sparkles,
  Users,
  CheckCircle2,
  Calendar,
  Flame,
  HelpCircle,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import { TournamentCard } from "@/components/common/TournamentCard";
import { CitySelectorModal } from "@/components/common/CitySelectorModal";
import { useCity } from "@/hooks/useCity";
import type { TournamentCardData, Category } from "@/types/tournament";
import { backendApi } from "@/lib/api";
import { getCustomTournaments } from "@/lib/tournamentStore";
import {
  apiTournamentToCard,
  hostTournamentToCard,
  mergeTournamentCards,
  type ApiTournamentRow,
} from "@/lib/tournamentCards";

const FILTERS = [
  "All",
  "High Prize (₹50k+)",
  "This weekend",
  "Singles",
  "Doubles",
  "Mixed",
  "Under ₹500",
] as const;

const NEIGHBORHOODS: Record<string, string[]> = {
  Bengaluru: ["All Neighbourhoods", "Koramangala", "Indiranagar", "HSR Layout", "Whitefield", "Sarjapur"],
  Mumbai: ["All Neighbourhoods", "Bandra", "Andheri", "Juhu", "Powai"],
  "Delhi NCR": ["All Neighbourhoods", "Siri Fort", "Saket", "Cyber City", "Noida"],
  Hyderabad: ["All Neighbourhoods", "Gachibowli", "Jubilee Hills", "HITEC City"],
  Chennai: ["All Neighbourhoods", "Nungambakkam", "Adyar", "Anna Nagar"],
};

const TOURNAMENT_FAQS = [
  {
    q: "How does Gelavu's 100% UPI Escrow Protection work?",
    a: "When you enter a tournament, your registration fee is held securely in escrow until the tournament successfully begins. If the event is cancelled or postponed, you receive an immediate, 100% automated refund to your original payment method.",
  },
  {
    q: "Can I enter a doubles tournament without a partner?",
    a: "Yes! Gelavu provides an automated Partner Pool. You can enter solo and get paired with another player of matching skill tier, or browse players currently seeking a partner for that exact event.",
  },
  {
    q: "How many matches am I guaranteed to play?",
    a: "Unlike traditional 1-and-done knockout tournaments, all Gelavu-sanctioned events guarantee every player and team at least two to three competitive matches through compass draws, plate brackets, or round-robin stages.",
  },
  {
    q: "How are match scores and city circuit Elo ratings updated?",
    a: "Every court has a designated official or umpire updating scores live on the Gelavu mobile scoring console. Upon match completion, scores are locked, verified, and your city circuit ranking is updated in real time.",
  },
];

interface TournamentsCatalogProps {
  initialTournaments: TournamentCardData[];
}

export function TournamentsCatalog({
  initialTournaments,
}: TournamentsCatalogProps) {
  const { city } = useCity();
  const [showCityModal, setShowCityModal] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<string>("All Neighbourhoods");
  const [sortBy, setSortBy] = useState<"priority" | "prize" | "soonest" | "slots" | "price">("priority");
  const [searchQuery, setSearchQuery] = useState("");
  const [scope, setScope] = useState<"city" | "all">("city");
  const [liveTournaments, setLiveTournaments] = useState<TournamentCardData[]>(initialTournaments);

  // Merge hosted (localStorage) + backend GET /tournaments on top of mock catalog
  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      const hosted = getCustomTournaments().map(hostTournamentToCard);
      const remote = await backendApi.listTournaments();
      const fromApi = Array.isArray(remote)
        ? remote.map((row) => apiTournamentToCard(row as ApiTournamentRow))
        : [];
      if (cancelled) return;
      setLiveTournaments(mergeTournamentCards(initialTournaments, [...hosted, ...fromApi]));
      // Hosted events should not disappear behind a city filter mismatch
      if (hosted.length > 0) setScope("all");
    };

    void refresh();
    const onUpdate = () => void refresh();
    window.addEventListener("gelavu_tournaments_updated", onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      cancelled = true;
      window.removeEventListener("gelavu_tournaments_updated", onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, [initialTournaments]);

  const cityNeighborhoods = NEIGHBORHOODS[city] || ["All Neighbourhoods"];

  const filtered = useMemo(() => {
    const list = liveTournaments.filter((t) => {
      // City scope
      if (
        scope === "city" &&
        (t.city || "Bengaluru").toLowerCase() !== city.toLowerCase()
      ) {
        return false;
      }

      // Neighborhood filter
      if (
        selectedNeighborhood !== "All Neighbourhoods" &&
        t.venueLabel &&
        !t.venueLabel.toLowerCase().includes(selectedNeighborhood.toLowerCase())
      ) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesQuery =
          t.title.toLowerCase().includes(q) ||
          t.venueLabel.toLowerCase().includes(q) ||
          t.series.toLowerCase().includes(q) ||
          (t.city || "").toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      // Category filter
      if (activeFilter === "All") return true;
      if (activeFilter === "High Prize (₹50k+)") return (t.prizePool || 0) >= 50000;
      if (activeFilter === "This weekend") return t.weekend;
      if (activeFilter === "Under ₹500") return t.fee < 500;
      return t.categories.includes(activeFilter as Category);
    });

    // High Priority Sorting
    return list.sort((a, b) => {
      if (sortBy === "priority") {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return (b.prizePool || 0) - (a.prizePool || 0);
      }
      if (sortBy === "prize") {
        return (b.prizePool || 0) - (a.prizePool || 0);
      }
      if (sortBy === "price") {
        return a.fee - b.fee;
      }
      if (sortBy === "slots") {
        return b.fillPercent - a.fillPercent;
      }
      return 0; // default soonest
    });
  }, [liveTournaments, scope, city, selectedNeighborhood, searchQuery, activeFilter, sortBy]);

  return (
    <div className="space-y-10 sm:space-y-12 font-sans">
      
      {/* ============================================================ */}
      {/* HERO SECTION: High-Converting SEO Authority Banner           */}
      {/* ============================================================ */}
      <div className="rounded-3xl bg-navy text-white p-6 sm:p-10 shadow-2xl border border-navy/20 relative overflow-hidden">
        {/* Subtle decorative court pattern */}
        <div
          className="pointer-events-none absolute -right-16 -bottom-16 w-96 h-96 opacity-10"
          aria-hidden="true"
        >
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
              <span>SANCTIONED BADMINTON CIRCUIT · 2026</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
              Badminton Tournaments in{" "}
              <span className="text-coral underline decoration-coral/40 underline-offset-4">
                {scope === "city" ? city : "India"}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
              Find official weekend badminton tournaments, register by instant UPI,
              and compete on verified courts with live mobile scoring and official city
              circuit rankings.
            </p>

            {/* 4 Trust & Marketing Credentials */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3">
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                <ShieldCheck className="w-4 h-4 text-coral shrink-0" />
                <span className="font-semibold text-white">100% Escrow Refund</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                <Trophy className="w-4 h-4 text-coral shrink-0" />
                <span className="font-semibold text-white">Min 2 Matches</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                <Sparkles className="w-4 h-4 text-coral shrink-0" />
                <span className="font-semibold text-white">Live QR Scoring</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                <Flame className="w-4 h-4 text-coral shrink-0" />
                <span className="font-semibold text-white">City Circuit Elo</span>
              </div>
            </div>
          </div>

          {/* Right Column: Live City Circuit Telemetry Card */}
          <div className="shrink-0 w-full lg:w-72 bg-white/5 backdrop-blur-md border border-white/15 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className="text-xs font-black uppercase tracking-wider text-slate-300">
                {city} Circuit
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-coral bg-coral/10 px-2 py-0.5 rounded-full border border-coral/20">
                <span className="w-1.5 h-1.5 rounded-full bg-coral animate-ping" />
                Active
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Sanctioned Events</span>
                <span className="font-bold text-white text-sm">14 Live</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Total Weekend Purse</span>
                <span className="font-black text-coral text-sm">₹2,40,000+</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Court Surface</span>
                <span className="font-semibold text-white">BWF Synthetic</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-white/10">
                <span className="text-slate-400">Escrow Security</span>
                <span className="font-black text-white">100% Guaranteed</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* CONTROLS: Location Pill, Neighborhoods, Search & Sort        */}
      {/* ============================================================ */}
      <div className="space-y-4">
        {/* Top Controls Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Location Selector & Scope Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCityModal(true)}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-white hover:border-coral transition-all cursor-pointer shadow-xs"
            >
              <MapPin className="w-4 h-4 text-coral" />
              <span>{scope === "city" ? city : "All India"}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => setScope(scope === "city" ? "all" : "city")}
              className="rounded-full bg-white/10 hover:bg-white/15 px-3.5 py-2 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              {scope === "city" ? "Show All India" : `Show ${city} only`}
            </button>
          </div>

          {/* Right Group: Search Box & High Priority Sort */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Search Box */}
            <div className="relative min-w-[220px] sm:min-w-[280px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search club, area, title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-4 rounded-full bg-white/5 border border-white/20 text-xs font-semibold text-white placeholder:text-slate-400 focus:outline-none focus:border-coral focus:ring-2 focus:ring-coral/20 transition-all shadow-xs"
              />
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="h-10 pl-3.5 pr-8 rounded-full bg-white/5 border border-white/20 text-xs font-bold text-slate-200 focus:outline-none focus:border-coral appearance-none cursor-pointer"
              >
                <option value="priority" className="bg-navy text-white">Sort: High Priority &amp; Featured</option>
                <option value="prize" className="bg-navy text-white">Sort: Highest Prize Pool (₹)</option>
                <option value="soonest" className="bg-navy text-white">Sort: Date (Soonest)</option>
                <option value="slots" className="bg-navy text-white">Sort: Filling Fast</option>
                <option value="price" className="bg-navy text-white">Sort: Entry Fee (Low to High)</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Localized Neighborhood SEO Pills */}
        {scope === "city" && cityNeighborhoods.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-400 mr-1">Popular Hubs:</span>
            {cityNeighborhoods.map((nb) => {
              const active = selectedNeighborhood === nb;
              return (
                <button
                  key={nb}
                  type="button"
                  onClick={() => setSelectedNeighborhood(nb)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-white text-navy font-black shadow-xs"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {nb}
                </button>
              );
            })}
          </div>
        )}

        {/* Category Filter Chips Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            {FILTERS.map((f) => {
              const on = activeFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setActiveFilter(f)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    on
                      ? "border-coral bg-coral text-navy font-black shadow-md"
                      : "border-white/15 bg-white/5 text-slate-300 hover:border-white/30 hover:text-white"
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>

          <div className="text-xs font-semibold text-slate-400">
            Showing {filtered.length}{" "}
            {filtered.length === 1 ? "tournament" : "tournaments"}{" "}
            {scope === "city" ? `in ${city}` : "across India"}
          </div>
        </div>

        {liveTournaments.some((t) => t.tagLabel === "Just published") && (
          <div className="rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-white flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-coral">Your hosted tournament</strong> is live in this list
              (saved on this browser).
            </span>
            <Link href="/host/tournaments/new" className="text-xs font-bold text-coral underline underline-offset-2">
              Host another
            </Link>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* Tournaments Grid                                             */}
      {/* ============================================================ */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 rounded-3xl border border-white/10 bg-white/5 p-8 shadow-sm text-white">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-white mb-3 text-2xl shadow-xs">
            🏸
          </div>
          <h3 className="text-lg font-black text-white">
            No tournaments matching your filter in {city}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-6">
            Try switching to &quot;Show All India&quot; or reset your search term
            to see upcoming events in other cities.
          </p>
          <button
            onClick={() => {
              setActiveFilter("All");
              setSelectedNeighborhood("All Neighbourhoods");
              setSearchQuery("");
              setScope("all");
            }}
            className="inline-flex items-center gap-2 rounded-full bg-coral text-navy px-6 py-2.5 text-xs font-black hover:bg-coral/90 transition-all shadow-md cursor-pointer"
          >
            <span>View All India Tournaments</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((t) => (
            <TournamentCard key={t.id} t={t} />
          ))}

          {/* Integrated Host Callout Card inside Grid */}
          <div className="rounded-3xl border-2 border-dashed border-white/20 bg-white/5 p-6 sm:p-7 flex flex-col justify-between text-white hover:border-coral/50 transition-all group">
            <div className="space-y-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-coral">
                FOR HOSTS &amp; CLUBS
              </span>
              <h3 className="text-xl font-black text-white leading-tight">
                Run your own tournament
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Publish a draw in 60 seconds, accept instant UPI registrations, and keep 100% of player entry fees.
              </p>
            </div>

            <div className="pt-6">
              <Link
                href="/host/tournaments/new"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-coral text-navy px-5 py-2.5 text-xs font-black transition-all shadow-md hover:brightness-105"
              >
                <span>Launch Tournament Free</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* Player FAQ Section (High-Intent SEO Ranking Keywords)         */}
      {/* ============================================================ */}
      <section className="rounded-3xl bg-white border border-navy/15 p-6 sm:p-10 shadow-2xl space-y-6 text-navy">
        <div>
          <div className="inline-flex items-center gap-1.5 text-coral text-xs font-black uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>FREQUENTLY ASKED QUESTIONS</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-navy mt-1">
            Player Guide &amp; Tournament FAQs
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Everything you need to know about entering, scoring, refunds, and
            rankings on Gelavu.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          {TOURNAMENT_FAQS.map((faq, i) => (
            <div
              key={i}
              className="p-5 rounded-2xl bg-[#F4EDE0] border border-navy/10 space-y-2"
            >
              <h3 className="text-sm font-bold text-navy flex items-start gap-2">
                <span className="text-coral font-black">{i + 1}.</span>
                <span>{faq.q}</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed pl-5 font-normal">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ============================================================ */}
      {/* Host a Tournament SaaS Callout Banner                        */}
      {/* ============================================================ */}
      <section className="rounded-3xl bg-white/5 border border-white/15 text-white p-6 sm:p-8 shadow-2xl backdrop-blur-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="text-coral text-xs font-black uppercase tracking-wider">
            FOR ORGANIZERS, CLUBS &amp; ACADEMIES
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-white">
            Want to host a tournament in {city}?
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl font-normal">
            Publish your draw in 60 seconds, accept instant UPI payments with 100%
            automated escrow payouts, and live-stream court matches.
          </p>
        </div>

        <Link
          href="/host/tournaments/new"
          className="bg-coral hover:brightness-105 text-navy font-black text-xs sm:text-sm px-6 py-3 rounded-full transition-all shadow-md inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
        >
          <span>Host a Tournament</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      <CitySelectorModal
        isOpen={showCityModal}
        onClose={() => setShowCityModal(false)}
      />
    </div>
  );
}
