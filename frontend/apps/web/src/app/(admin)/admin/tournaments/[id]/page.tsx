"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { backendApi } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import {
  AdminTournamentRecord,
  mapAdminTournament,
} from "@/features/admin/tournaments/types";
import { InspectSteps } from "@/features/admin/tournaments/InspectSteps";
import {
  InspectHeader,
  InspectSummaryCard,
  RejectTournamentModal,
} from "@/features/admin/tournaments/InspectSummaryCard";

const STEP_TABS = [
  { id: 1 as const, label: "Details", sub: "Title & dates" },
  { id: 2 as const, label: "Venue", sub: "Location & map" },
  { id: 3 as const, label: "Cash Prize", sub: "Payout & rules" },
];

export default function AdminInspectTournamentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { showToast } = useToast();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminTournamentRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectMessage, setRejectMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const r = await backendApi.getTournament(id);
      if (!cancelled && r) setData(mapAdminTournament(r));
      if (!cancelled) setLoading(false);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleApprove = async () => {
    if (!data) return;
    setBusy(true);
    const res = await backendApi.approveTournament(data.id);
    setBusy(false);
    if (!res?.approved) {
      showToast("Could not approve tournament on server.", "error");
      return;
    }
    showToast(`"${data.title}" approved & live now!`, "success");
    router.push("/admin/tournaments");
  };

  const handleReject = async () => {
    if (!data) return;
    if (!rejectMessage.trim()) {
      showToast("Please enter a reason/message for rejecting.", "error");
      return;
    }
    setBusy(true);
    const res = await backendApi.rejectTournament(data.id, rejectMessage.trim());
    setBusy(false);
    if (!res?.rejected) {
      showToast("Could not reject tournament on server.", "error");
      return;
    }
    showToast(`"${data.title}" rejected with message.`, "info");
    setRejectOpen(false);
    router.push("/admin/tournaments");
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-white/60">Loading tournament details...</div>;
  }

  if (!data) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-sm font-bold text-white">Tournament not found.</p>
        <Link
          href="/admin/tournaments"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to approvals
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B131D] text-white pb-16">
      <InspectHeader
        title={data.title}
        status={data.status}
        busy={busy}
        onApprove={handleApprove}
        onOpenReject={() => setRejectOpen(true)}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          <div className="w-full flex-1 min-w-0 space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#121D2B] p-2">
              <div className="grid grid-cols-3 gap-2">
                {STEP_TABS.map((s) => {
                  const active = step === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStep(s.id)}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer ${
                        active ? "bg-coral text-navy shadow-sm" : "bg-white/5 hover:bg-white/10 text-white/80"
                      }`}
                    >
                      <span
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg text-[11px] font-black ${
                          active ? "bg-navy text-white" : "bg-white/10 text-white"
                        }`}
                      >
                        {s.id}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold">{s.label}</p>
                        <p className={`hidden sm:block truncate text-[10px] ${active ? "text-navy/75" : "text-white/50"}`}>
                          {s.sub}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <InspectSteps step={step} data={data} />

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-5 py-2 text-xs font-bold text-white disabled:opacity-40 cursor-pointer"
              >
                ← Previous
              </button>
              {step < 3 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                  className="rounded-full bg-white text-navy hover:bg-white/90 px-5 py-2 text-xs font-black cursor-pointer"
                >
                  Next Step →
                </button>
              )}
            </div>
          </div>

          <InspectSummaryCard
            data={data}
            busy={busy}
            onApprove={handleApprove}
            onOpenReject={() => setRejectOpen(true)}
          />
        </div>
      </main>

      {rejectOpen && (
        <RejectTournamentModal
          title={data.title}
          message={rejectMessage}
          busy={busy}
          onChange={setRejectMessage}
          onClose={() => setRejectOpen(false)}
          onConfirm={handleReject}
        />
      )}
    </div>
  );
}
