"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, IndianRupee, RefreshCw } from "lucide-react";
import { backendApi } from "@/lib/api";
import {
  DashboardEyebrow,
  DashboardLead,
  DashboardTitle,
  HostPageShell,
} from "@/components/layout/DashboardTypography";

function formatInr(v: number) {
  return `₹${Math.round(v).toLocaleString("en-IN")}`;
}

export default function HostPayoutsPage() {
  const [data, setData] = useState<Awaited<ReturnType<typeof backendApi.getHostPayouts>>>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await backendApi.getHostPayouts();
    if (res) setData(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = data?.summary;
  const byTournament = data?.byTournament ?? [];
  const payouts = data?.payouts ?? [];

  return (
    <HostPageShell className="max-w-5xl">
      <Link
        href="/host"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B6B70] hover:text-[#0A0A0A]"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to dashboard
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <DashboardEyebrow className="text-[#FF5A47]">Razorpay Escrow &amp; Settlements</DashboardEyebrow>
          <DashboardTitle className="mt-1 flex items-center gap-2.5">
            <IndianRupee className="w-6 h-6 text-[#FF5A47] shrink-0" />
            Payouts &amp; escrow
          </DashboardTitle>
          <DashboardLead>
            Live Razorpay collections, Gelavu platform fees, and Boss-released settlements to your verified bank.
          </DashboardLead>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-[#E4E4E7] bg-white px-4 text-xs font-bold text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* 4-Step Pipeline Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Collected (Razorpay)", value: formatInr(summary?.grossCollected ?? 0), cls: "text-[#0A0A0A]" },
          { label: "Gelavu convenience fees", value: formatInr(summary?.platformFees ?? 0), cls: "text-sky-600" },
          { label: "Escrow Held", value: formatInr(summary?.escrowRemaining ?? 0), cls: "text-[#FF5A47]" },
          { label: "Settled to Bank", value: formatInr(summary?.settledAmount ?? 0), cls: "text-emerald-600" },
        ].map((s) => (
          <div key={s.label} className="rounded-[20px] border-2 border-[#E4E4E7] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6B70]">{s.label}</p>
            <p className={`mt-1.5 text-xl font-black tabular-nums ${s.cls}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Per-Tournament Breakdown */}
      <div className="space-y-3">
        <h2 className="cb-display text-sm font-black text-[#0A0A0A]">
          Tournament Escrow Breakdown
        </h2>
        <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-[24px] border-2 border-[#E4E4E7] bg-white">
          {loading ? (
            <div className="p-8 text-center text-xs text-[#6B6B70]">Loading tournament escrow...</div>
          ) : byTournament.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B6B70]">No tournaments found yet.</div>
          ) : (
            byTournament.map((t) => (
              <div key={t.tournamentId} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#0A0A0A]">{t.tournamentTitle}</p>
                  <p className="text-xs text-[#6B6B70]">
                    Collected {formatInr(t.grossCollected)} · Fee {formatInr(t.platformFees)} · Host Payable{" "}
                    <strong className="text-[#0A0A0A]">{formatInr(t.netPayable)}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-bold text-emerald-700">
                    Settled: {formatInr(t.settledAmount)}
                  </span>
                  <span className="rounded-full bg-[#FFF7F5] border border-[#FF5A47]/30 px-3 py-1 text-xs font-extrabold text-[#FF5A47]">
                    Pending: {formatInr(t.escrowRemaining)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Settlement UTR History */}
      <div className="space-y-3">
        <h2 className="cb-display text-sm font-black text-[#0A0A0A]">
          Settlement Transfers (UTR)
        </h2>
        <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-[24px] border-2 border-[#E4E4E7] bg-white">
          {loading ? (
            <div className="p-8 text-center text-xs text-[#6B6B70]">Loading settlements...</div>
          ) : payouts.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B6B70]">
              No settlements released yet. Boss releases escrow once events conclude.
            </div>
          ) : (
            payouts.map((p) => (
              <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4">
                <div>
                  <p className="text-sm font-bold text-[#0A0A0A]">{p.tournamentTitle}</p>
                  <p className="text-xs text-[#6B6B70] font-mono">
                    {p.processedAt
                      ? new Date(p.processedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "Pending"}{" "}
                    · UTR: {p.referenceId || "—"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-black text-[#0A0A0A]">
                    {formatInr(p.netAmount)}
                  </span>
                  {p.status === "PROCESSED" ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="w-3 h-3" /> Settled
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                      <Clock className="w-3 h-3" /> Processing
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </HostPageShell>
  );
}
