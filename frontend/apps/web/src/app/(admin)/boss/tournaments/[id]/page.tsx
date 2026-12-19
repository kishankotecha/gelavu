"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  ShieldAlert,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { backendApi } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import {
  AdminPageShell,
  DashboardEyebrow,
  DashboardLead,
  DashboardTitle,
} from "@/components/layout/DashboardTypography";

type Tab = "DETAILS" | "PLAYERS" | "COURTS";

interface TournamentDetail {
  id: string;
  title: string;
  status: string;
  organizer_name?: string;
  competitive_tier?: string;
  venue_name?: string;
  venue_address?: string;
  city?: { name?: string } | string | null;
  courts_count?: number;
  court_surface?: string;
  prize_pool?: number;
  starts_at?: string;
  ends_at?: string;
  registration_closes_at?: string;
  description?: string;
  rules?: string;
  rejection_reason?: string;
  categories?: Array<{
    id: string;
    name: string;
    entry_fee?: number;
    max_slots?: number;
    filled_slots?: number;
    format?: string;
    points_per_set?: number;
    best_of_sets?: number;
  }>;
  host?: { name?: string; email?: string };
}

interface EntryRow {
  id: string;
  name: string;
  partnerName?: string;
  phone?: string;
  email?: string;
  category: string;
  status: string;
  fee: string;
  method: string;
}

interface CourtRow {
  id: string;
  courtNumber: string;
  surfaceType: string;
  status: string;
  matchCount: number;
  shortCode: string;
}

interface MatchRow {
  id: string;
  matchNumber?: number;
  round: string;
  category: string;
  team1: string;
  team2: string;
  court: string;
  status: string;
  score?: string;
}

function formatDate(v?: string) {
  if (!v) return "TBD";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function BossTournamentInspectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { showToast } = useToast();

  const [tournament, setTournament] = useState<TournamentDetail | null>(null);
  const [entries, setEntries] = useState<EntryRow[]>([]);
  const [courts, setCourts] = useState<CourtRow[]>([]);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("DETAILS");
  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [tour, ent, crt] = await Promise.all([
      backendApi.getTournament(id),
      backendApi.listTournamentEntries(id),
      backendApi.listTournamentCourts(id),
    ]);
    if (tour) setTournament(tour as unknown as TournamentDetail);
    if (Array.isArray(ent)) setEntries(ent as unknown as EntryRow[]);
    if (crt) {
      setCourts((crt.courts || []) as unknown as CourtRow[]);
      setMatches((crt.matches || []) as unknown as MatchRow[]);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleApprove = async () => {
    setBusy(true);
    const res = await backendApi.approveTournament(id);
    setBusy(false);
    if (!res?.approved) {
      showToast("Could not approve tournament.", "error");
      return;
    }
    showToast("Tournament approved & live on Gelavu!", "success");
    await loadAll();
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectReason.trim()) return;
    setBusy(true);
    const res = await backendApi.rejectTournament(id, rejectReason.trim());
    setBusy(false);
    if (!res?.rejected) {
      showToast("Could not reject tournament.", "error");
      return;
    }
    setRejectOpen(false);
    setRejectReason("");
    showToast("Tournament rejected with feedback sent to host.", "info");
    await loadAll();
  };

  const cityName =
    typeof tournament?.city === "string"
      ? tournament.city
      : tournament?.city?.name || "City TBD";

  return (
    <AdminPageShell>
      <Link
        href="/boss/tournaments"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B6B70] hover:text-[#0A0A0A]"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to tournaments
      </Link>

      {loading ? (
        <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-10 text-center text-xs text-[#6B6B70]">
          Loading tournament inspection details...
        </div>
      ) : !tournament ? (
        <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-10 text-center text-sm font-bold text-[#0A0A0A]">
          Tournament not found.
        </div>
      ) : (
        <>
          {/* Header & Approval Actions */}
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 sm:p-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <DashboardEyebrow tone="light" className="text-[#FF5A47]">
                  Tournament Inspection
                </DashboardEyebrow>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                    tournament.status === "REGISTRATION_OPEN" || tournament.status === "LIVE"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                      : tournament.status === "DRAFT"
                      ? "bg-amber-50 border-amber-200 text-amber-700"
                      : "bg-[#F4F4F5] border-[#E4E4E7] text-[#6B6B70]"
                  }`}
                >
                  {tournament.status}
                </span>
              </div>
              <DashboardTitle tone="light" className="mt-1">
                {tournament.title}
              </DashboardTitle>
              <DashboardLead tone="light">
                Hosted by {tournament.organizer_name || tournament.host?.name || "Host"} · {cityName}
              </DashboardLead>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {tournament.status !== "REGISTRATION_OPEN" && tournament.status !== "LIVE" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleApprove()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-emerald-500 px-5 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {busy ? "Processing..." : "Approve to Go Live"}
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => setRejectOpen((v) => !v)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <XCircle className="h-4 w-4" />
                Reject / Request Changes
              </button>
            </div>
          </div>

          {rejectOpen && (
            <form
              onSubmit={handleReject}
              className="rounded-[24px] border-2 border-rose-200 bg-rose-50 p-5 space-y-3"
            >
              <p className="text-xs font-bold text-rose-800">
                Reason for rejection / requested changes (sent to Host)
              </p>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Please verify venue address and confirm prize pool split..."
                className="w-full rounded-xl border-2 border-rose-200 bg-white p-3 text-xs text-[#0A0A0A] placeholder:text-[#6B6B70] focus:border-rose-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectOpen(false)}
                  className="h-9 rounded-full border border-[#E4E4E7] bg-white px-4 text-xs font-bold text-[#6B6B70] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="h-9 rounded-full bg-rose-600 px-4 text-xs font-extrabold text-white hover:bg-rose-700 cursor-pointer"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          )}

          {/* Section Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "DETAILS", label: "Details, Venue & Divisions" },
                { key: "PLAYERS", label: `Players (${entries.length})` },
                { key: "COURTS", label: `Courts & Matches (${matches.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-full border-2 px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  tab === t.key
                    ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                    : "border-[#E4E4E7] bg-white text-[#0A0A0A] hover:border-[#0A0A0A]/40"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "DETAILS" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-[20px] border-2 border-[#E4E4E7] bg-white p-5 space-y-2">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FF5A47]">
                    <Calendar className="h-3.5 w-3.5" /> Schedule
                  </p>
                  <p className="text-sm font-bold text-[#0A0A0A]">
                    {formatDate(tournament.starts_at)} – {formatDate(tournament.ends_at)}
                  </p>
                  <p className="text-xs text-[#6B6B70]">
                    Reg closes: {formatDate(tournament.registration_closes_at)}
                  </p>
                  <p className="text-xs text-[#6B6B70]">
                    Tier: {tournament.competitive_tier || "Open / State"}
                  </p>
                </div>

                <div className="rounded-[20px] border-2 border-[#E4E4E7] bg-white p-5 space-y-2">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                    <MapPin className="h-3.5 w-3.5" /> Venue &amp; Courts
                  </p>
                  <p className="text-sm font-bold text-[#0A0A0A]">
                    {tournament.venue_name || "Venue TBD"}
                  </p>
                  <p className="text-xs text-[#6B6B70]">
                    {tournament.venue_address || cityName}
                  </p>
                  <p className="text-xs text-[#6B6B70]">
                    {tournament.courts_count || courts.length || 4} Courts ·{" "}
                    {tournament.court_surface || "Synthetic BWF"}
                  </p>
                </div>

                <div className="rounded-[20px] border-2 border-[#E4E4E7] bg-white p-5 space-y-2">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-600">
                    <Trophy className="h-3.5 w-3.5" /> Prize Pool &amp; Host
                  </p>
                  <p className="text-xl font-black text-[#0A0A0A]">
                    ₹{Number(tournament.prize_pool || 0).toLocaleString("en-IN")}
                  </p>
                  <p className="text-xs text-[#6B6B70]">
                    Host email: {tournament.host?.email || "—"}
                  </p>
                  <p className="text-xs text-[#6B6B70]">
                    {entries.length} registered entries
                  </p>
                </div>
              </div>

              {/* Divisions */}
              <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 space-y-3">
                <h2 className="text-sm font-black text-[#0A0A0A]">
                  Divisions &amp; Entry Fees ({tournament.categories?.length ?? 0})
                </h2>
                {!tournament.categories || tournament.categories.length === 0 ? (
                  <p className="text-xs text-[#6B6B70]">No divisions configured yet.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {tournament.categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-4 space-y-1"
                      >
                        <p className="text-sm font-bold text-[#0A0A0A]">{cat.name}</p>
                        <p className="text-xs font-bold text-[#FF5A47]">
                          ₹{Number(cat.entry_fee ?? 0).toLocaleString("en-IN")} entry
                        </p>
                        <p className="text-[11px] text-[#6B6B70]">
                          Slots: {cat.filled_slots ?? 0} / {cat.max_slots ?? 32} ·{" "}
                          {cat.format || "Pools + Knockout"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(tournament.description || tournament.rules) && (
                <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 space-y-2">
                  <h2 className="text-sm font-black text-[#0A0A0A]">Description &amp; Rules</h2>
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#6B6B70]">
                    {tournament.description || tournament.rules}
                  </p>
                </div>
              )}
            </div>
          )}

          {tab === "PLAYERS" && (
            <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-[24px] border-2 border-[#E4E4E7] bg-white">
              {entries.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#6B6B70]">
                  <Users className="mx-auto mb-2 h-6 w-6 text-[#6B6B70]/40" />
                  No players registered in this tournament yet.
                </div>
              ) : (
                entries.map((e, i) => (
                  <div
                    key={e.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0A0A0A]">
                        #{i + 1} {e.name}
                        {e.partnerName ? ` & ${e.partnerName}` : ""}
                      </p>
                      <p className="text-xs text-[#6B6B70]">
                        {e.category} · {e.phone || "No phone"}
                        {e.email ? ` · ${e.email}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-[#0A0A0A]">
                        {e.fee} ({e.method})
                      </span>
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        {e.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "COURTS" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {courts.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border-2 border-[#E4E4E7] bg-white p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-[#0A0A0A]">{c.courtNumber}</p>
                      <span className="rounded-md bg-[#F4F4F5] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A0A0A]">
                        {c.shortCode}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B6B70]">
                      {c.surfaceType} · {c.status}
                    </p>
                    <p className="text-[11px] text-[#6B6B70]">{c.matchCount} matches</p>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-[24px] border-2 border-[#E4E4E7] bg-white">
                {matches.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6B6B70]">
                    <ShieldAlert className="mx-auto mb-2 h-6 w-6 text-[#6B6B70]/40" />
                    No fixtures generated yet.
                  </div>
                ) : (
                  matches.map((m) => (
                    <div
                      key={`${m.category}-${m.id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#0A0A0A]">
                          M#{m.matchNumber ?? "-"} · {m.team1} vs {m.team2}
                        </p>
                        <p className="text-[11px] text-[#6B6B70]">
                          {m.round} · {m.category} · {m.court}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {m.score && (
                          <span className="font-mono text-xs font-bold text-[#FF5A47]">{m.score}</span>
                        )}
                        <span className="rounded-full bg-[#F4F4F5] border border-[#E4E4E7] px-2.5 py-0.5 text-[10px] font-bold text-[#0A0A0A]">
                          {m.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </AdminPageShell>
  );
}
