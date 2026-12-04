"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, UserPlus, Dices, Zap, PauseCircle, Trophy } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { backendApi } from "@/lib/api";
import {
  DashboardEyebrow,
  DashboardTitle,
  DashboardLead,
  DashboardSectionTitle,
  DashboardStatValue,
  HostPageShell,
} from "@/components/layout/DashboardTypography";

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
  const [signupsPaused, setSignupsPaused] = useState(false);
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
  const confirmedCount = entries.filter((e) => e.status === "CONFIRMED").length;
  const pendingCount = entries.filter((e) => e.status !== "CONFIRMED").length;
  const collected = entries
    .filter((e) => e.status === "CONFIRMED")
    .reduce((sum, e) => sum + (parseInt(e.fee.replace(/[^\d]/g, ""), 10) || 0), 0);

  const categoryCounts = entries.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + 1;
    return acc;
  }, {});

  return (
    <HostPageShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <DashboardEyebrow>Host Studio · Live Overview</DashboardEyebrow>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            <DashboardTitle>{activeTour?.title || "No tournament selected"}</DashboardTitle>
            {activeTour && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8EFEA] border border-[#CAD7CE] px-3 py-0.5 text-xs font-semibold text-[#14212D]">
                <span className="h-1.5 w-1.5 rounded-full bg-navy animate-pulse" />
                {signupsPaused
                  ? "Registrations paused"
                  : activeTour.status === "DRAFT"
                  ? "Pending Admin Approval"
                  : "Live · Registration open"}
              </span>
            )}
          </div>

          {tours.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="text-xs font-bold text-slate-500">Managing Tournament:</span>
              <div className="w-72">
                <CustomDropdown
                  value={selectedTourId}
                  onChange={setSelectedTourId}
                  options={tours.map((t) => ({
                    value: t.id,
                    label: t.title,
                    badge: t.status === "DRAFT" ? "Pending" : "Live",
                  }))}
                />
              </div>
              <Link
                href={`/host/tournaments/${selectedTourId}/entries`}
                className="text-xs font-bold text-slate-900 hover:text-coral transition-colors ml-1"
              >
                Open Roster →
              </Link>
            </div>
          )}
        </div>

        <Link href="/host/tournaments/new">
          <button className="inline-flex items-center gap-2 rounded-full bg-navy hover:bg-[#16392B] text-white px-5 py-2.5 text-xs font-bold transition-all shadow-xs cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            <span>Create tournament</span>
          </button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E2E6DD] bg-white p-5 shadow-xs">
          <span className="text-xs font-semibold text-[#64748B]">Registrations</span>
          <div className="mt-2"><DashboardStatValue>{entries.length}</DashboardStatValue></div>
          <span className="text-xs font-bold text-[#14212D] mt-2 block">Live DB roster</span>
        </div>

        <div className="rounded-2xl bg-navy p-5 text-white shadow-sm border border-[#16392B]">
          <span className="text-xs font-semibold text-[#E8EFEA]/80">Payments collected</span>
          <div className="mt-2">
            <DashboardStatValue inverted className="text-white">
              ₹{collected.toLocaleString("en-IN")}
            </DashboardStatValue>
          </div>
          <span className="text-xs text-[#E8EFEA]/70 mt-2 block">From confirmed entries</span>
        </div>

        <div className="rounded-2xl border border-[#E2E6DD] bg-white p-5 shadow-xs">
          <span className="text-xs font-semibold text-[#64748B]">Active tournaments</span>
          <div className="mt-2"><DashboardStatValue>{tours.length}</DashboardStatValue></div>
          <span className="text-xs text-[#64748B] mt-2 block">Synced with PostgreSQL</span>
        </div>

        <div className="rounded-2xl border border-[#E2E6DD] bg-white p-5 shadow-xs">
          <span className="text-xs font-semibold text-[#64748B]">Confirmed / Pending</span>
          <div className="mt-2">
            <DashboardStatValue>
              {confirmedCount} <span className="text-slate-300 font-sans text-xl">/</span>{" "}
              <span className="text-coral">{pendingCount}</span>
            </DashboardStatValue>
          </div>
          <span className="text-xs text-[#64748B] mt-2 block">Live entry status</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-2xl border border-[#E2E6DD] bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <DashboardSectionTitle>Recent registrations</DashboardSectionTitle>
              <DashboardLead className="mt-1 text-xs sm:text-sm">
                Live entries for {activeTour?.title || "your tournament"}
              </DashboardLead>
            </div>
            {selectedTourId && (
              <Link href={`/host/tournaments/${selectedTourId}/entries`} className="text-xs font-bold text-navy underline underline-offset-4">
                Manage all →
              </Link>
            )}
          </div>

          {entries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center space-y-2">
              <Trophy className="w-6 h-6 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-700">No player registrations yet</p>
              <p className="text-[11px] text-slate-500">
                Add players manually or upload Excel/CSV from the Players screen.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6DD] text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                    <th className="pb-3">Player / Team</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Paid</th>
                    <th className="pb-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6DD] font-medium">
                  {entries.slice(0, 6).map((row) => (
                    <tr key={row.id} className="hover:bg-[#F9FAF6]">
                      <td className="py-3 pr-4 font-bold text-[#1E293B]">
                        {row.name}{row.partnerName ? ` & ${row.partnerName}` : ""}
                      </td>
                      <td className="py-3 text-[#64748B]">{row.category}</td>
                      <td className="py-3 text-[#1E293B] font-semibold">{row.fee}</td>
                      <td className="py-3 text-right">
                        <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#E8EFEA] text-[#14212D]">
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
          <div className="rounded-2xl border border-[#E2E6DD] bg-white p-6 shadow-xs space-y-4">
            <DashboardSectionTitle className="text-base sm:text-lg">Category fill</DashboardSectionTitle>
            {Object.keys(categoryCounts).length === 0 ? (
              <p className="text-xs text-slate-400">No category entries recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(categoryCounts).map(([cat, count]) => (
                  <div key={cat}>
                    <div className="flex justify-between text-xs font-bold text-[#1E293B] mb-1">
                      <span>{cat}</span>
                      <span>{count} entries</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F5F6F0] overflow-hidden">
                      <div className="h-full bg-navy rounded-full" style={{ width: `${Math.min(100, count * 10)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E2E6DD] bg-white p-6 shadow-xs space-y-4">
            <DashboardSectionTitle className="text-base sm:text-lg">Quick actions</DashboardSectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <Link href={selectedTourId ? `/host/tournaments/${selectedTourId}/entries` : "/host/tournaments"} className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-[#F9FAF6] hover:bg-[#EEF1EB] border border-[#E2E6DD] text-center">
                <UserPlus className="w-5 h-5 text-[#14212D] mb-1.5" />
                <span className="text-[11px] font-bold text-[#1E293B]">Add player</span>
              </Link>
              <Link href={selectedTourId ? `/host/tournaments/${selectedTourId}/fixtures` : "/host/tournaments"} className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-[#F9FAF6] hover:bg-[#EEF1EB] border border-[#E2E6DD] text-center">
                <Dices className="w-5 h-5 text-[#14212D] mb-1.5" />
                <span className="text-[11px] font-bold text-[#1E293B]">Run draw</span>
              </Link>
              <Link href={selectedTourId ? `/host/tournaments/${selectedTourId}/schedule` : "/host/tournaments"} className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-[#F9FAF6] hover:bg-[#EEF1EB] border border-[#E2E6DD] text-center">
                <Zap className="w-5 h-5 text-[#14212D] mb-1.5" />
                <span className="text-[11px] font-bold text-[#1E293B]">Schedule</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSignupsPaused(!signupsPaused);
                  showToast(!signupsPaused ? "Registrations paused" : "Registrations resumed", "info");
                }}
                className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-[#F9FAF6] hover:bg-[#EEF1EB] border border-[#E2E6DD] text-center cursor-pointer"
              >
                <PauseCircle className="w-5 h-5 text-[#64748B] mb-1.5" />
                <span className="text-[11px] font-bold text-[#1E293B]">
                  {signupsPaused ? "Resume" : "Pause"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </HostPageShell>
  );
}
