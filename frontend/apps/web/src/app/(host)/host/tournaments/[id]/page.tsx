"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Users, Calendar, GitBranch, Trophy, ArrowLeft } from "lucide-react";
import { backendApi } from "@/lib/api";
import {
  DashboardEyebrow,
  DashboardTitle,
  DashboardLead,
  DashboardStatValue,
  HostPageShell,
} from "@/components/layout/DashboardTypography";
import { HostCompletionFeedbackBanner } from "@/features/feedback/HostCompletionFeedbackBanner";
import { HostPlayerRatingBoard } from "@/features/ratings/HostPlayerRatingBoard";

interface TournamentOverview {
  id: string;
  title?: string;
  status?: string;
  prize_pool?: number;
  venue_name?: string;
  sport?: { name?: string };
  categories?: Array<{ filled_slots?: number; max_slots?: number }>;
}

export default function HostTournamentOverviewPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id || "");
  const [tournament, setTournament] = useState<TournamentOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    backendApi
      .getTournament(id)
      .then((res: unknown) => {
        if (!cancelled && res) setTournament(res as TournamentOverview);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const categories = tournament?.categories ?? [];
  const filledSlots = categories.reduce((sum, c) => sum + Number(c.filled_slots ?? 0), 0);
  const maxSlots = categories.reduce((sum, c) => sum + Number(c.max_slots ?? 0), 0);
  const fillPercent = maxSlots > 0 ? Math.round((filledSlots / maxSlots) * 100) : 0;
  const prizePool = Number(tournament?.prize_pool ?? 0);

  const navCards = [
    {
      title: "Player Entries",
      desc: "View registrations, approve entries, or bulk import via Excel & AI camera scan",
      href: `/host/tournaments/${id}/entries`,
      icon: Users,
      badge: `${filledSlots} Entries`,
    },
    {
      title: "Fixtures & Bracket",
      desc: "Interactive Picker Wheel live draw, seeding, and host audit issue resolution",
      href: `/host/tournaments/${id}/fixtures`,
      icon: GitBranch,
      badge: `${categories.length} Divisions`,
    },
    {
      title: "Court Schedules",
      desc: "Allocate courts, assign match time slots, and issue umpire QR codes",
      href: `/host/tournaments/${id}/schedule`,
      icon: Calendar,
      badge: "Schedule & QR",
    },
    {
      title: "Results & Prizes",
      desc: "Review completed matches, approve scores, and issue prize certificates",
      href: `/host/tournaments/${id}/results`,
      icon: Trophy,
      badge: tournament?.status || "DRAFT",
    },
  ];

  return (
    <HostPageShell>
      <Link
        href="/host"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-[#14212D] mb-2 font-medium"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to dashboard
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <DashboardEyebrow className="text-[#14212D]">
            {tournament?.sport?.name ? `${tournament.sport.name} · ` : ""}Tournament workspace
          </DashboardEyebrow>
          <DashboardTitle className="mt-1.5">
            {loading ? "Loading tournament..." : tournament?.title || "Tournament"}
          </DashboardTitle>
          <DashboardLead className="text-xs sm:text-sm">
            Status: {tournament?.status || "—"}
            {tournament?.venue_name ? ` · ${tournament.venue_name}` : ""}
          </DashboardLead>
        </div>

        <Link href={`/live/${id}`} target="_blank">
          <button className="inline-flex items-center gap-2 rounded-full border border-[#D5D9CE] bg-white hover:bg-[#F5F6F0] text-[#1E293B] px-4 py-2 text-xs font-bold transition-all shadow-xs cursor-pointer">
            Open Live Big Screen
          </button>
        </Link>
      </div>

      <HostCompletionFeedbackBanner tournamentId={id} />

      <div className="mb-6">
        <HostPlayerRatingBoard tournamentId={id} compact />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="rounded-2xl border border-[#E2E6DD] bg-white p-5 shadow-xs">
          <span className="text-xs font-semibold text-[#64748B]">Registered Entries</span>
          <div className="mt-2 flex items-baseline gap-2">
            <DashboardStatValue>
              {filledSlots} / {maxSlots || "—"}
            </DashboardStatValue>
          </div>
          <span className="text-xs font-bold text-[#14212D] mt-2 block">
            {fillPercent}% Capacity
          </span>
        </div>

        <div className="rounded-2xl bg-[#14212D] p-5 text-white shadow-sm border border-[#16392B]">
          <span className="text-xs font-semibold text-[#E8EFEA]/80">Prize Pool</span>
          <div className="mt-2">
            <DashboardStatValue inverted className="text-white">
              ₹{prizePool.toLocaleString("en-IN")}
            </DashboardStatValue>
          </div>
          <span className="text-xs text-[#E8EFEA]/70 mt-2 block">Configured for this event</span>
        </div>

        <div className="rounded-2xl border border-[#E2E6DD] bg-white p-5 shadow-xs">
          <span className="text-xs font-semibold text-[#64748B]">Active Divisions</span>
          <div className="mt-2 flex items-baseline gap-2">
            <DashboardStatValue>{categories.length}</DashboardStatValue>
          </div>
          <span className="text-xs font-bold text-[#14212D] mt-2 block">
            {tournament?.status || "DRAFT"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {navCards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.href}
              href={c.href}
              className="p-6 rounded-2xl border border-[#E2E6DD] bg-white hover:border-[#14212D] hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-[#E8EFEA] text-[#14212D] group-hover:bg-[#14212D] group-hover:text-white transition-colors">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold text-[#14212D] bg-[#E8EFEA] px-2.5 py-1 rounded-full border border-[#CAD7CE]">
                    {c.badge}
                  </span>
                </div>
                <h3 className="font-rogenz text-lg font-bold tracking-wide text-[#14212D] group-hover:text-[#14212D] transition-colors">
                  {c.title}
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">{c.desc}</p>
              </div>
              <div className="mt-6 text-xs font-bold text-[#14212D] flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                Manage Section →
              </div>
            </Link>
          );
        })}
      </div>
    </HostPageShell>
  );
}
