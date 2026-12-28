"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Crown,
  Eye,
  RefreshCw,
  ShieldCheck,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import { backendApi, bossApi, type BossOverviewData } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { AdminPageShell } from "@/components/layout/DashboardTypography";
import { SplitFlaps } from "@/features/host/courts/CourtQrCard";
import { CourtLines } from "@/features/host/courts/MiniCourt";

function formatInr(amount: number) {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export default function BossOverviewPage() {
  const { showToast } = useToast();
  const [overview, setOverview] = useState<BossOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    const data = await bossApi.getOverview();
    if (data) setOverview(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleQuickApprove = async (id: string, title: string) => {
    setBusyId(id);
    const res = await backendApi.approveTournament(id);
    setBusyId(null);
    if (!res?.approved) {
      showToast("Could not approve tournament.", "error");
      return;
    }
    showToast(`"${title}" approved & live!`, "success");
    await loadOverview();
  };

  const pending = overview?.tournaments.recentPending ?? [];
  const totalActions =
    (overview?.tournaments.pendingApproval ?? 0) +
    (overview?.hosts.kycPending ?? 0) +
    (overview?.operations.flaggedIssues ?? 0);

  return (
    <AdminPageShell>
      {/* Signature Executive Boss Command Banner */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#0A0A0A] p-6 sm:p-8 text-white shadow-xl">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#FF5A47]/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-[#3BF0B0]/10 blur-3xl"
        />
        <svg
          aria-hidden
          viewBox="-7 -7 148 75"
          className="pointer-events-none absolute -right-12 top-1/2 hidden h-[175%] w-auto -translate-y-1/2 opacity-[0.06] md:block"
        >
          <CourtLines width={0.7} />
          <line x1="67" y1="-3" x2="67" y2="64" stroke="#fff" strokeWidth="1.4" />
        </svg>

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#3BF0B0]">
              <span className="h-2 w-2 rounded-full bg-[#3BF0B0] cb-livedot" />
              <span>Owner Command · Live System</span>
            </div>
            <h1 className="cb-display text-2xl sm:text-4xl font-black tracking-tight text-white flex items-center gap-3">
              <Crown className="h-7 w-7 text-[#FF5A47] shrink-0" />
              <span>Boss Control</span>
            </h1>
            <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
              Full executive visibility across every tournament, athlete, host KYC, Razorpay escrow balance, and live court.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 sm:gap-7">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50 inline-flex items-center gap-1">
                <span>Action Queue</span>
                <InfoTooltip
                  tone="dark"
                  title="Action Queue"
                  text="Total items awaiting Boss review: pending tournament approvals, host KYC verifications, and open player/host disputes."
                />
              </p>
              <div className="mt-1.5 text-3xl sm:text-4xl">
                <SplitFlaps value={pad2(totalActions)} />
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50 inline-flex items-center gap-1">
                <span>Live Courts</span>
                <InfoTooltip
                  tone="dark"
                  title="Live Courts"
                  text="Active courts currently being scored live by umpires across all running tournaments."
                />
              </p>
              <div className="mt-1.5 text-3xl sm:text-4xl">
                <SplitFlaps value={pad2(overview?.operations.activeCourts ?? 0)} />
              </div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#FF5A47]">
                Gross Razorpay
              </p>
              <p className="cb-flapfont mt-0.5 text-2xl sm:text-3xl font-black tabular-nums text-white">
                {formatInr(overview?.finance.grossCollected ?? 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Executive Quick-Action Strip */}
        <div className="relative mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Link
              href="/boss/tournaments"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5A47] px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-[#e94b39] transition"
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>{overview?.tournaments.pendingApproval ?? 0} Pending Events</span>
            </Link>
            <Link
              href="/boss/hosts"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/10 transition"
            >
              <Users className="h-3.5 w-3.5 text-amber-400" />
              <span>{overview?.hosts.kycPending ?? 0} KYC Reviews</span>
            </Link>
            <Link
              href="/boss/payments"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/10 transition"
            >
              <CreditCard className="h-3.5 w-3.5 text-[#3BF0B0]" />
              <span>Escrow: {formatInr(overview?.finance.hostShareHeld ?? 0)}</span>
            </Link>
            <Link
              href="/boss/pricing"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/10 transition"
            >
              <span>Pricing & Offers</span>
            </Link>
            <Link
              href="/boss/disputes"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/10 transition"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              <span>{overview?.operations.flaggedIssues ?? 0} Disputes</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-bold text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>
        </div>
      </section>

      {/* 4 Categorized Control Pillars */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 1. Tournaments & Approvals */}
        <section className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 space-y-4 transition hover:border-[#0A0A0A]/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#FFF7F5] text-[#FF5A47]">
                <Trophy className="h-4 w-4" />
              </div>
              <div>
                <h2 className="cb-display text-sm font-black text-[#0A0A0A] inline-flex items-center gap-1.5">
                  <span>Tournaments &amp; Approvals</span>
                  <InfoTooltip
                    title="Tournaments & Approvals"
                    text="Approve new Public Circuit submissions before they go live to players, inspect draws, or pause/cancel events."
                  />
                </h2>
                <p className="text-[11px] text-[#6B6B70]">Event lifecycle &amp; go-live queue</p>
              </div>
            </div>
            <Link
              href="/boss/tournaments"
              className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F5] px-3 py-1 text-xs font-bold text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white transition"
            >
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "Total", value: overview?.tournaments.total ?? 0 },
              { label: "Pending", value: overview?.tournaments.pendingApproval ?? 0, accent: true },
              { label: "Live / Open", value: overview?.tournaments.liveOrOpen ?? 0 },
              { label: "Completed", value: overview?.tournaments.completed ?? 0 },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
                <p
                  className={`cb-flapfont text-2xl font-black tabular-nums leading-none ${
                    item.accent && item.value > 0 ? "text-[#FF5A47]" : "text-[#0A0A0A]"
                  }`}
                >
                  {item.value}
                </p>
                <p className="mt-1.5 text-[11px] font-semibold text-[#6B6B70]">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Players & Athletes */}
        <section className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 space-y-4 transition hover:border-[#0A0A0A]/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="cb-display text-sm font-black text-[#0A0A0A] inline-flex items-center gap-1.5">
                  <span>Players &amp; Athletes</span>
                  <InfoTooltip
                    title="Players & Athletes"
                    text="Search registered players, verify Athlete Passes, adjust ELO ratings, or suspend accounts."
                  />
                </h2>
                <p className="text-[11px] text-[#6B6B70]">Accounts, verified passes &amp; entries</p>
              </div>
            </div>
            <Link
              href="/boss/players"
              className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F5] px-3 py-1 text-xs font-bold text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white transition"
            >
              Control <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "Total Users", value: overview?.players.total ?? 0 },
              { label: "Verified", value: overview?.players.verified ?? 0 },
              { label: "Suspended", value: overview?.players.suspended ?? 0, warn: true },
              { label: "Entries", value: overview?.players.totalRegistrations ?? 0 },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
                <p
                  className={`cb-flapfont text-2xl font-black tabular-nums leading-none ${
                    item.warn && item.value > 0 ? "text-rose-600" : "text-[#0A0A0A]"
                  }`}
                >
                  {item.value}
                </p>
                <p className="mt-1.5 text-[11px] font-semibold text-[#6B6B70]">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Hosts & KYC */}
        <section className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 space-y-4 transition hover:border-[#0A0A0A]/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <h2 className="cb-display text-sm font-black text-[#0A0A0A] inline-flex items-center gap-1.5">
                  <span>Hosts &amp; KYC Verification</span>
                  <InfoTooltip
                    title="Hosts & KYC Verification"
                    text="Audit organizer PAN, GST, and bank details, and approve or revoke tournament hosting permissions."
                  />
                </h2>
                <p className="text-[11px] text-[#6B6B70]">Organizers, PAN/bank &amp; permissions</p>
              </div>
            </div>
            <Link
              href="/boss/hosts"
              className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F5] px-3 py-1 text-xs font-bold text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white transition"
            >
              Verify <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "Total Hosts", value: overview?.hosts.total ?? 0 },
              { label: "Pending KYC", value: overview?.hosts.kycPending ?? 0, warn: true },
              { label: "Verified", value: overview?.hosts.kycVerified ?? 0 },
              { label: "Rejected", value: overview?.hosts.kycRejected ?? 0 },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
                <p
                  className={`cb-flapfont text-2xl font-black tabular-nums leading-none ${
                    item.warn && item.value > 0 ? "text-amber-600" : "text-[#0A0A0A]"
                  }`}
                >
                  {item.value}
                </p>
                <p className="mt-1.5 text-[11px] font-semibold text-[#6B6B70]">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Razorpay Escrow & Operations */}
        <section className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 space-y-4 transition hover:border-[#0A0A0A]/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-600">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h2 className="cb-display text-sm font-black text-[#0A0A0A] inline-flex items-center gap-1.5">
                  <span>Razorpay Treasury &amp; Courts</span>
                  <InfoTooltip
                    title="Razorpay Treasury & Courts"
                    text="Track gross Razorpay collections, Gelavu platform fees, host escrow settlements, and open disputes."
                  />
                </h2>
                <p className="text-[11px] text-[#6B6B70]">Collections, fees, live matches &amp; disputes</p>
              </div>
            </div>
            <Link
              href="/boss/payments"
              className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F5] px-3 py-1 text-xs font-bold text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white transition"
            >
              Escrow <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
              <p className="cb-flapfont text-xl font-black tabular-nums leading-none text-[#0A0A0A]">
                {formatInr(overview?.finance.grossCollected ?? 0)}
              </p>
              <p className="mt-1.5 text-[11px] font-semibold text-[#6B6B70]">Gross Razorpay</p>
            </div>
            <div className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
              <p className="cb-flapfont text-xl font-black tabular-nums leading-none text-emerald-600">
                {formatInr(overview?.finance.platformFees ?? 0)}
              </p>
              <p className="mt-1.5 text-[11px] font-semibold text-[#6B6B70]">Platform Fees</p>
            </div>
            <div className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
              <p className="cb-flapfont text-xl font-black tabular-nums leading-none text-[#0A0A0A]">
                {overview?.operations.liveMatches ?? 0} / {overview?.operations.activeCourts ?? 0}
              </p>
              <p className="mt-1.5 text-[11px] font-semibold text-[#6B6B70]">Live / Courts</p>
            </div>
            <Link
              href="/boss/disputes"
              className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3 hover:border-[#FF5A47]"
            >
              <p
                className={`cb-flapfont text-xl font-black tabular-nums leading-none ${
                  (overview?.operations.flaggedIssues ?? 0) > 0
                    ? "text-[#FF5A47]"
                    : "text-[#0A0A0A]"
                }`}
              >
                {overview?.operations.flaggedIssues ?? 0}
              </p>
              <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-[#6B6B70]">
                <AlertTriangle className="h-3 w-3" /> Disputes
              </p>
            </Link>
          </div>
        </section>
      </div>

      {/* Pending Tournament Approvals Queue */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="cb-display text-base sm:text-lg font-black text-[#0A0A0A]">
            Pending Tournament Approvals ({overview?.tournaments.pendingApproval ?? 0})
          </h2>
          <Link href="/boss/tournaments" className="text-xs font-bold text-[#FF5A47] hover:underline">
            View all tournaments
          </Link>
        </div>

        {pending.length === 0 ? (
          <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-8 text-center">
            <ShieldCheck className="mx-auto h-7 w-7 text-emerald-500" />
            <p className="mt-2 text-sm font-bold text-[#0A0A0A]">All caught up</p>
            <p className="mt-1 text-xs text-[#6B6B70]">
              No draft tournaments are waiting for Boss approval right now.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-[24px] border-2 border-[#E4E4E7] bg-white">
            {pending.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-6 hover:bg-[#F4F4F5]/50 transition"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#0A0A0A]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#6B6B70]">
                    {item.hostName} · {item.venue_name || "Venue TBD"}
                    {item.city ? ` (${item.city})` : ""} · Prize {formatInr(item.prize_pool)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/boss/tournaments/${encodeURIComponent(item.id)}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-[#E4E4E7] bg-[#F4F4F5] px-4 text-xs font-bold text-[#0A0A0A] hover:border-[#0A0A0A]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Inspect
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => void handleQuickApprove(item.id, item.title)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-500 px-4 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {busyId === item.id ? "Approving..." : "Approve live"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminPageShell>
  );
}
