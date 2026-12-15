"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, Gamepad2, Loader2, Sparkles, Trophy } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { profileApi } from "@/lib/api";
import { LiveCourtAlertsBanner } from "@/components/player/LiveCourtAlertsBanner";
import {
  PointByPointScorecardModal,
  type ScorecardMatch,
} from "@/components/player/PointByPointScorecardModal";

interface RegRow {
  id: string;
  tournamentTitle: string;
  tournamentSlug: string;
  category: string;
  partnerName?: string;
  status: string;
  amount: number;
  createdAt: string;
}

export default function MyGamesPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"matches" | "entries">("matches");
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState<Array<ScorecardMatch & { didWin?: boolean }>>([]);
  const [registrations, setRegistrations] = useState<RegRow[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<ScorecardMatch | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setLoading(false);
      return;
    }
    profileApi.getMyMatches().then((res) => {
      if (!active) return;
      if (res) {
        setMatches((res.matches || []) as unknown as Array<ScorecardMatch & { didWin?: boolean }>);
        setRegistrations((res.registrations || []) as unknown as RegRow[]);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="min-h-screen bg-[#F8F5EF] text-slate-900 py-6 px-3 sm:py-8 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
              <Gamepad2 className="w-7 h-7 text-coral" />
              <span>My Matches &amp; Scorecards</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Review your past matches, point-by-point rally logs, and active registrations
            </p>
          </div>

          <Link
            href="/tournaments"
            className="inline-flex items-center justify-center rounded-full bg-coral hover:bg-[#f05648] text-white px-5 py-2.5 text-xs font-extrabold"
          >
            Explore Tournaments
          </Link>
        </div>

        <LiveCourtAlertsBanner />

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white p-1.5 border border-[#E8E2D8]">
          <button
            type="button"
            onClick={() => setTab("matches")}
            className={`min-h-[40px] rounded-xl text-xs font-extrabold cursor-pointer ${
              tab === "matches" ? "bg-[#FAF8F4] text-slate-900 border border-[#E8E2D8]" : "text-slate-500"
            }`}
          >
            Match History ({matches.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("entries")}
            className={`min-h-[40px] rounded-xl text-xs font-extrabold cursor-pointer ${
              tab === "entries" ? "bg-[#FAF8F4] text-slate-900 border border-[#E8E2D8]" : "text-slate-500"
            }`}
          >
            Registrations ({registrations.length})
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-coral" />
            <span>Loading your match history...</span>
          </div>
        ) : !user ? (
          <div className="rounded-3xl bg-white border border-[#E8E2D8] p-8 text-center space-y-3">
            <p className="text-sm font-bold text-slate-800">Sign in to view your match history</p>
            <Link
              href="/login"
              className="inline-block rounded-full bg-coral text-white px-5 py-2 text-xs font-extrabold"
            >
              Sign in
            </Link>
          </div>
        ) : tab === "matches" ? (
          matches.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#E8E2D8] p-8 text-center text-xs text-slate-500">
              No matches played yet. Enter a tournament or find a doubles partner to start your ELO record!
            </div>
          ) : (
            <div className="space-y-3">
              {matches.map((m) => (
                <div
                  key={`${m.id}-${m.round}`}
                  className="rounded-3xl bg-white border border-[#E8E2D8] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[#FAF8F4] border border-[#E8E2D8] px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {m.tournamentTitle} • {m.round}
                      </span>
                      {m.didWin !== undefined && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            m.didWin
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          <Trophy className="w-3 h-3" />
                          {m.didWin ? "Won" : "Lost"}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900">
                      {m.team1} <span className="text-coral">vs</span> {m.team2}
                    </h3>
                    <p className="text-xs font-semibold text-slate-600">
                      {m.score ? `Final Score: ${m.score}` : `Status: ${m.status}`} •{" "}
                      {m.pointsPerSet || 21} pts × Best of {m.bestOfSets || 3}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedMatch(m)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0F1722] hover:bg-slate-800 text-white px-4 py-2.5 text-xs font-extrabold cursor-pointer shrink-0"
                  >
                    <Award className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Point-by-Point Scorecard</span>
                  </button>
                </div>
              ))}
            </div>
          )
        ) : registrations.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#E8E2D8] p-8 text-center text-xs text-slate-500">
            No tournament registrations yet.
          </div>
        ) : (
          <div className="space-y-3">
            {registrations.map((reg) => (
              <div
                key={reg.id}
                className="rounded-3xl bg-white border border-[#E8E2D8] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="space-y-1">
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    {reg.category} • {reg.status}
                  </span>
                  <h3 className="text-base font-black text-slate-900">{reg.tournamentTitle}</h3>
                  {reg.partnerName && (
                    <p className="text-xs font-semibold text-coral flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Partner: {reg.partnerName}
                    </p>
                  )}
                </div>
                <Link
                  href={`/tournaments/${reg.tournamentSlug}/bracket`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800"
                >
                  <span>View Bracket</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      <PointByPointScorecardModal match={selectedMatch} onClose={() => setSelectedMatch(null)} />
    </div>
  );
}
