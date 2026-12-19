"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { bossApi, type BossDisputeItem } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { AdminPageShell } from "@/components/layout/DashboardTypography";
import { BossCommandHeader } from "@/features/admin/BossCommandHeader";

export default function AdminDisputesPage() {
  const { showToast } = useToast();
  const [disputes, setDisputes] = useState<BossDisputeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDisputes = useCallback(async () => {
    setLoading(true);
    const list = await bossApi.listDisputes();
    if (Array.isArray(list)) setDisputes(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDisputes();
  }, [loadDisputes]);

  const handleResolve = async (d: BossDisputeItem, winner?: string) => {
    setBusyId(d.matchId);
    const res = await bossApi.resolveDispute(d.tournamentId, d.matchId, { winner });
    setBusyId(null);
    if (!res?.resolved) {
      showToast("Could not resolve dispute", "error");
      return;
    }
    showToast(`Match M#${d.matchNumber} dispute resolved`, "success");
    await loadDisputes();
  };

  return (
    <AdminPageShell>
      <BossCommandHeader
        eyebrow="Match Integrity & Overrides"
        title="Disputes & Appeals"
        subtitle="Review flagged match issues, contested walkovers, and override official winners with full audit control."
        icon={<AlertTriangle className="h-5 w-5" />}
        metrics={[
          { label: "Open Disputes", value: disputes.length, flap: true, accent: disputes.length > 0 ? "coral" : "mint" },
        ]}
        onRefresh={() => void loadDisputes()}
        refreshing={loading}
      />

      {loading ? (
        <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-8 text-center text-xs text-[#6B6B70]">
          Checking live tournament fixtures for disputes...
        </div>
      ) : disputes.length === 0 ? (
        <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-10 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
          <p className="mt-2 text-sm font-bold text-[#0A0A0A]">No active match disputes</p>
          <p className="mt-1 text-xs text-[#6B6B70]">
            All matches and walkovers across live tournaments are clean.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {disputes.map((d) => (
            <div
              key={`${d.tournamentId}-${d.matchId}`}
              className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF5A47]">
                    {d.tournamentTitle} · {d.category} · M#{d.matchNumber} ({d.round})
                  </p>
                  <p className="mt-1 text-sm font-black text-[#0A0A0A]">
                    {d.team1} <span className="font-normal text-[#6B6B70]">vs</span> {d.team2}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-amber-700">{d.issueReason}</p>
                  <p className="mt-0.5 text-[11px] text-[#6B6B70]">
                    Score: {d.score} · {d.court}
                    {d.umpireName ? ` · Umpire: ${d.umpireName}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === d.matchId}
                    onClick={() => void handleResolve(d, d.team1)}
                    className="h-8 rounded-full border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-[11px] font-bold text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer"
                  >
                    Award {d.team1.split("&")[0].trim()}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === d.matchId}
                    onClick={() => void handleResolve(d, d.team2)}
                    className="h-8 rounded-full border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-[11px] font-bold text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer"
                  >
                    Award {d.team2.split("&")[0].trim()}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === d.matchId}
                    onClick={() => void handleResolve(d)}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-500 px-3.5 text-[11px] font-extrabold text-white hover:bg-emerald-600 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Clear Flag
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminPageShell>
  );
}
