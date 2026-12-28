"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, UserPlus, Dices, Zap, PauseCircle, Trophy, ArrowRight } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { backendApi } from "@/lib/api";
import { HostPageShell } from "@/components/layout/DashboardTypography";
import { SplitFlaps } from "@/features/host/courts/CourtQrCard";
import { CourtLines } from "@/features/host/courts/MiniCourt";

interface HostTourSummary {
  id: string;
  title: string;
  status: string;
  startDate: string;
}

interface HostEntrySummary {
  id: string;
  name: string;
  partnerName?: string;
  category: string;
  fee: string;
  status: string;
}

export default function HostDashboardPage() {
  const { showToast } = useToast();
  const [togglingPause, setTogglingPause] = useState(false);
  const [tours, setTours] = useState<HostTourSummary[]>([]);
  const [selectedTourId, setSelectedTourId] = useState("");
  const [entries, setEntries] = useState<HostEntrySummary[]>([]);

  useEffect(() => {
    let cancelled = false;
    backendApi.listHostTournaments().then((remote) => {
      if (cancelled || !Array.isArray(remote)) return;
      const mapped = remote.map((r) => ({
        id: String(r.id ?? ""),
        title: String(r.title ?? "Untitled Tournament"),
        status: String(r.status ?? "DRAFT"),
        startDate: String(r.starts_at ?? "").slice(0, 10),
      }));
      setTours(mapped);
      if (mapped.length > 0) setSelectedTourId((prev) => prev || mapped[0].id);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedTourId) return;
    let cancelled = false;
    backendApi.listTournamentEntries(selectedTourId).then((remote) => {
      if (cancelled || !Array.isArray(remote)) return;
      setEntries(
        remote.map((e) => ({
          id: String(e.id ?? ""),
          name: String(e.name ?? "Player"),
          partnerName: e.partnerName ? String(e.partnerName) : undefined,
          category: String(e.category ?? "Men's Doubles"),
          fee: String(e.fee ?? "₹0"),
          status: String(e.status ?? "CONFIRMED"),
        }))
      );
    });
    return () => {
      cancelled = true;
    };
  }, [selectedTourId]);

  const activeTour = tours.find((t) => t.id === selectedTourId);
  const signupsPaused = activeTour?.status === "REGISTRATION_CLOSED";

  const handleTogglePause = async () => {
    if (!activeTour || togglingPause) return;
    if (activeTour.status === "DRAFT") {
      showToast("Wait for Boss approval before pausing or opening registrations.", "info");
      return;
    }
    const nextStatus = signupsPaused ? "REGISTRATION_OPEN" : "REGISTRATION_CLOSED";
    setTogglingPause(true);
    const updated = await backendApi.updateTournament(activeTour.id, { status: nextStatus });
    setTogglingPause(false);
    if (!updated) {
      showToast("Could not update registration status on server.", "error");
      return;
    }
    setTours((prev) =>
      prev.map((t) => (t.id === activeTour.id ? { ...t, status: nextStatus } : t))
    );
    showToast(
      nextStatus === "REGISTRATION_CLOSED" ? "Registrations paused" : "Registrations resumed",
      "info"
    );
  };
  const confirmedCount = entries.filter((e) => e.status === "CONFIRMED").length;
  const pendingCount = entries.filter((e) => e.status !== "CONFIRMED").length;
  const collected = entries
    .filter((e) => e.status === "CONFIRMED")
    .reduce((sum, e) => sum + (parseInt(e.fee.replace(/[^\d]/g, ""), 10) || 0), 0);

  const categoryCounts = entries.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + 1;
    return acc;
  }, {});

  const statusBadgeText = !activeTour
    ? "No Event"
    : signupsPaused
      ? "Registrations Paused"
      : activeTour.status === "DRAFT"
        ? "Pending Boss Approval"
        : activeTour.status === "COMPLETED"
          ? "Completed"
          : activeTour.status === "LIVE"
            ? "Live · Matches Active"
            : "Live · Registration Open";

  return (
    <HostPageShell>
      {/* Court Board Command Header */}
      <section className="relative overflow-hidden rounded-[24px] bg-[#0A0A0A] p-5 sm:p-7 text-white shadow-xl border border-white/10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#FF5A47]/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-[#3BF0B0]/10 blur-3xl"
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
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#3BF0B0]/40 bg-[#3BF0B0]/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#3BF0B0]">
                <span className="h-2 w-2 rounded-full bg-[#3BF0B0] cb-livedot" />
                <span>Host Studio · {statusBadgeText}</span>
              </span>
            </div>

            <h1 className="cb-display text-2xl sm:text-3xl font-black tracking-tight text-white">
              {activeTour?.title || "Host Studio Overview"}
            </h1>

            {tours.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <span className="text-xs font-bold text-white/60">Managing:</span>
                <div className="w-72">
                  <CustomDropdown
                    value={selectedTourId}
                    onChange={setSelectedTourId}
                    options={tours.map((t) => ({
                      value: t.id,
                      label: t.title,
                      badge: t.status === "DRAFT" ? "Pending" : t.status === "COMPLETED" ? "Done" : "Live",
                    }))}
                  />
                </div>
                <Link
                  href={`/host/tournaments/${selectedTourId}/entries`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3BF0B0] hover:underline ml-1"
                >
                  <span>Open Roster</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5 sm:gap-7">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-white/60">
                Entries
              </p>
              <div className="mt-1.5 text-2xl sm:text-3xl">
                <SplitFlaps value={String(entries.length).padStart(2, "0")} />
              </div>
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#3BF0B0]">
                Tournaments
              </p>
              <div className="mt-1.5 text-2xl sm:text-3xl">
                <SplitFlaps value={String(tours.length).padStart(2, "0")} />
              </div>
            </div>

            <Link
              href="/host/tournaments/new"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#FF5A47] hover:bg-[#e94b39] px-5 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-[#FF5A47]/25 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Tournament</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Court-Board Metric Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B6B70]">
            Registrations
          </span>
          <p className="cb-flapfont mt-2 text-4xl font-black tabular-nums leading-none text-[#0A0A0A]">
            {entries.length}
          </p>
          <span className="text-xs font-semibold text-[#6B6B70] mt-2 block">Live DB roster</span>
        </div>

        <div className="rounded-[24px] border-2 border-[#0A0A0A] bg-[#0A0A0A] p-5 text-white">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/60">
            Payments collected
          </span>
          <p className="cb-flapfont mt-2 text-4xl font-black tabular-nums leading-none text-[#3BF0B0]">
            ₹{collected.toLocaleString("en-IN")}
          </p>
          <span className="text-xs text-white/65 mt-2 block">From confirmed entries</span>
        </div>

        <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B6B70]">
            Active tournaments
          </span>
          <p className="cb-flapfont mt-2 text-4xl font-black tabular-nums leading-none text-[#0A0A0A]">
            {tours.length}
          </p>
          <span className="text-xs font-semibold text-[#6B6B70] mt-2 block">Synced with PostgreSQL</span>
        </div>

        <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B6B70]">
            Confirmed / Pending
          </span>
          <p className="cb-flapfont mt-2 text-4xl font-black tabular-nums leading-none text-[#0A0A0A]">
            {confirmedCount} <span className="text-[#E4E4E7] text-2xl">/</span>{" "}
            <span className="text-[#FF5A47]">{pendingCount}</span>
          </p>
          <span className="text-xs font-semibold text-[#6B6B70] mt-2 block">Live entry status</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-[24px] border-2 border-[#E4E4E7] bg-white p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="cb-display text-lg font-black text-[#0A0A0A]">Recent registrations</h2>
              <p className="mt-1 text-xs font-medium text-[#6B6B70]">
                Live entries for {activeTour?.title || "your tournament"}
              </p>
            </div>
            {selectedTourId && (
              <Link
                href={`/host/tournaments/${selectedTourId}/entries`}
                className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F5] px-3 py-1.5 text-xs font-bold text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white transition"
              >
                Manage all <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>

          {entries.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-[#E4E4E7] bg-[#F4F4F5]/50 p-8 text-center space-y-2">
              <Trophy className="w-6 h-6 text-[#6B6B70]/50 mx-auto" />
              <p className="text-xs font-bold text-[#0A0A0A]">No player registrations yet</p>
              <p className="text-[11px] text-[#6B6B70]">
                Add players manually or upload Excel/CSV from the Players screen.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b-2 border-[#E4E4E7] text-[10px] font-black text-[#6B6B70] uppercase tracking-wider">
                    <th className="pb-3">Player / Team</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Paid</th>
                    <th className="pb-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7] font-medium">
                  {entries.slice(0, 6).map((row) => (
                    <tr key={row.id} className="hover:bg-[#F4F4F5]/60 transition-colors">
                      <td className="py-3 pr-4 font-bold text-[#0A0A0A]">
                        {row.name}{row.partnerName ? ` & ${row.partnerName}` : ""}
                      </td>
                      <td className="py-3 text-[#6B6B70]">{row.category}</td>
                      <td className="py-3 text-[#0A0A0A] font-bold tabular-nums">{row.fee}</td>
                      <td className="py-3 text-right">
                        <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 border border-emerald-200 text-emerald-700">
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-6 space-y-4">
            <h2 className="cb-display text-base font-black text-[#0A0A0A]">Category fill</h2>
            {Object.keys(categoryCounts).length === 0 ? (
              <p className="text-xs text-[#6B6B70]">No category entries recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(categoryCounts).map(([cat, count]) => (
                  <div key={cat}>
                    <div className="flex justify-between text-xs font-bold text-[#0A0A0A] mb-1">
                      <span>{cat}</span>
                      <span className="tabular-nums">{count} entries</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F4F4F5] overflow-hidden">
                      <div className="h-full bg-[#FF5A47] rounded-full" style={{ width: `${Math.min(100, count * 10)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-6 space-y-4">
            <h2 className="cb-display text-base font-black text-[#0A0A0A]">Quick actions</h2>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href={selectedTourId ? `/host/tournaments/${selectedTourId}/entries` : "/host/tournaments"}
                className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-[#F4F4F5] hover:bg-[#0A0A0A] hover:text-white border border-[#E4E4E7] text-center transition-colors group"
              >
                <UserPlus className="w-5 h-5 text-[#0A0A0A] group-hover:text-[#3BF0B0] mb-1.5" />
                <span className="text-[11px] font-bold">Add player</span>
              </Link>
              <Link
                href={selectedTourId ? `/host/tournaments/${selectedTourId}/fixtures` : "/host/tournaments"}
                className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-[#F4F4F5] hover:bg-[#0A0A0A] hover:text-white border border-[#E4E4E7] text-center transition-colors group"
              >
                <Dices className="w-5 h-5 text-[#0A0A0A] group-hover:text-[#3BF0B0] mb-1.5" />
                <span className="text-[11px] font-bold">Run draw</span>
              </Link>
              <Link
                href={selectedTourId ? `/host/tournaments/${selectedTourId}/schedule` : "/host/tournaments"}
                className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-[#F4F4F5] hover:bg-[#0A0A0A] hover:text-white border border-[#E4E4E7] text-center transition-colors group"
              >
                <Zap className="w-5 h-5 text-[#0A0A0A] group-hover:text-[#3BF0B0] mb-1.5" />
                <span className="text-[11px] font-bold">Schedule</span>
              </Link>
              <button
                type="button"
                disabled={!activeTour || togglingPause}
                onClick={() => void handleTogglePause()}
                className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border text-center cursor-pointer disabled:opacity-50 transition-colors ${
                  signupsPaused
                    ? "bg-[#FFF7F5] border-[#FF5A47]/40 text-[#FF5A47]"
                    : "bg-[#F4F4F5] hover:bg-[#0A0A0A] hover:text-white border-[#E4E4E7] text-[#0A0A0A]"
                }`}
              >
                <PauseCircle className="w-5 h-5 mb-1.5" />
                <span className="text-[11px] font-bold">
                  {togglingPause ? "Saving..." : signupsPaused ? "Resume" : "Pause"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </HostPageShell>
  );
}
