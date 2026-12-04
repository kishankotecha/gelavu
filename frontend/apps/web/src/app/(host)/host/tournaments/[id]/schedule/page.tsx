"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Plus, Printer, X } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { backendApi } from "@/lib/api";
import { InfoTip } from "@/components/ui/InfoTip";
import {
  CourtQrCard,
  type CourtAccessItem,
} from "@/features/host/courts/CourtQrCard";
import {
  DashboardEyebrow,
  DashboardTitle,
  DashboardLead,
  HostPageShell,
} from "@/components/layout/DashboardTypography";

export default function HostCourtQRAccessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: tournamentId } = use(params);
  const { showToast } = useToast();

  const [title, setTitle] = useState("Tournament Courts");
  const [courts, setCourts] = useState<CourtAccessItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCourtId, setActiveCourtId] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [newCourtName, setNewCourtName] = useState("");
  const [newSurface, setNewSurface] = useState("BWF Synthetic");
  const [revokeTarget, setRevokeTarget] = useState<CourtAccessItem | null>(null);

  const loadCourts = async () => {
    setLoading(true);
    const res = await backendApi.listTournamentCourts(tournamentId);
    if (res) {
      if (res.tournamentTitle) setTitle(res.tournamentTitle);
      const list = (res.courts || []) as unknown as CourtAccessItem[];
      setCourts(list);
      if (list[0]) setActiveCourtId((prev) => prev || list[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadCourts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tournamentId]);

  const handleAddCourt = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCourtName.trim();
    if (!clean) {
      showToast("Please enter a court name (e.g. Court 5).", "error");
      return;
    }
    if (courts.some((c) => c.courtNumber.toLowerCase() === clean.toLowerCase())) {
      showToast(`"${clean}" already exists.`, "error");
      return;
    }
    setBusyId("add");
    const created = await backendApi.addTournamentCourt(tournamentId, {
      courtNumber: clean,
      surfaceType: newSurface,
    });
    setBusyId(null);
    if (!created) {
      showToast("Could not add court on server.", "error");
      return;
    }
    setCourts((prev) => [...prev, created as unknown as CourtAccessItem]);
    setNewCourtName("");
    setAddOpen(false);
    showToast(`${clean} added with a live Umpire QR!`, "success");
  };

  const handleRenew = async (court: CourtAccessItem) => {
    setBusyId(court.id);
    const updated = await backendApi.renewCourtToken(tournamentId, court.id);
    setBusyId(null);
    if (!updated) {
      showToast("Could not renew court QR.", "error");
      return;
    }
    setCourts((prev) =>
      prev.map((c) => (c.id === court.id ? { ...c, ...(updated as Partial<CourtAccessItem>) } : c))
    );
    showToast(`New QR code issued for ${court.courtNumber}!`, "success");
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setBusyId(revokeTarget.id);
    const updated = await backendApi.revokeCourtToken(tournamentId, revokeTarget.id);
    setBusyId(null);
    if (!updated) {
      showToast("Could not revoke court QR.", "error");
      return;
    }
    setCourts((prev) =>
      prev.map((c) =>
        c.id === revokeTarget.id ? { ...c, ...(updated as Partial<CourtAccessItem>) } : c
      )
    );
    showToast(`Access revoked for ${revokeTarget.courtNumber}.`, "info");
    setRevokeTarget(null);
  };

  return (
    <HostPageShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href={`/host/tournaments/${tournamentId}/fixtures`}
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-[#0F172A] mb-2 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to fixtures
          </Link>
          <DashboardEyebrow>{title}</DashboardEyebrow>
          <div className="flex items-center gap-2 mt-1">
            <DashboardTitle>Courts &amp; umpire access</DashboardTitle>
            <InfoTip
              title="How Court QRs Work"
              text="Each court gets its own QR code. An umpire scans it, accepts the match, and scores live. If someone misuses it, tap Revoke to turn it off immediately."
            />
          </div>
          <DashboardLead>
            Real QR tokens per court — umpires scan to accept and score matches assigned to that court.
          </DashboardLead>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8E5] bg-white hover:bg-slate-50 text-[#0F172A] px-4 py-2 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#059669]" />
            <span>Add court</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-full bg-[#0F1722] hover:bg-[#1E293B] text-white px-5 py-2 text-xs font-bold shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#34D399]" />
            <span>Print QR sheets</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#E2E8E5] bg-white p-8 text-center text-xs text-slate-500">
          Loading courts &amp; QR tokens...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {courts.map((court) => (
            <CourtQrCard
              key={court.id}
              court={court}
              selected={activeCourtId === court.id}
              busy={busyId === court.id}
              onSelect={() => setActiveCourtId(court.id)}
              onPrint={() => window.print()}
              onShare={() => {
                const url = `${window.location.origin}/umpire?code=${encodeURIComponent(court.shortCode)}`;
                navigator.clipboard?.writeText(url);
                showToast(`Umpire QR link copied for ${court.courtNumber}!`, "success");
              }}
              onCopyCode={() => {
                navigator.clipboard?.writeText(court.shortCode);
                showToast(`Code ${court.shortCode} copied!`, "success");
              }}
              onRenew={() => handleRenew(court)}
              onRevoke={() => setRevokeTarget(court)}
            />
          ))}
        </div>
      )}

      {/* Permissions Matrix Card */}
      <div className="rounded-3xl bg-[#0F1722] p-6 sm:p-7 text-white shadow-sm border border-white/10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 divide-y md:divide-y-0 md:divide-x divide-white/10">
          <div className="space-y-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#34D399] block">
              WHAT A SCANNED UMPIRE CAN DO
            </span>
            <ul className="space-y-2 text-xs text-white/90 font-medium">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#34D399] shrink-0" /><span>Accept &amp; score matches assigned to their court</span></li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#34D399] shrink-0" /><span>Single-device lock blocks duplicate QR scans</span></li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#34D399] shrink-0" /><span>Live scores sync straight to Host Bracket &amp; Standings</span></li>
            </ul>
          </div>
          <div className="pt-5 md:pt-0 md:pl-8 space-y-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-300 block">
              WHAT THEY CANNOT SEE OR TAMPER
            </span>
            <ul className="space-y-2 text-xs text-white/90 font-medium">
              <li className="flex items-center gap-2"><X className="w-4 h-4 text-rose-300 shrink-0" /><span>Payments, bank payouts, or tournament finance records</span></li>
              <li className="flex items-center gap-2"><X className="w-4 h-4 text-rose-300 shrink-0" /><span>Player phone numbers or other courts&apos; brackets</span></li>
              <li className="flex items-center gap-2"><X className="w-4 h-4 text-rose-300 shrink-0" /><span>Transferring referee mid-match (Host-only control)</span></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Add Court Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAddOpen(false)}>
          <form onSubmit={handleAddCourt} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl bg-white border border-[#E2E8E5] p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-black text-[#0F172A]">Add Tournament Court</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Court Name *</label>
                <input
                  type="text"
                  value={newCourtName}
                  onChange={(e) => setNewCourtName(e.target.value)}
                  placeholder={`e.g. Court ${courts.length + 1}`}
                  className="w-full h-9 px-3 rounded-xl border border-[#E2E8E5] font-semibold"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Surface Type</label>
                <input
                  type="text"
                  value={newSurface}
                  onChange={(e) => setNewSurface(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-[#E2E8E5] font-semibold"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAddOpen(false)} className="rounded-full border border-[#E2E8E5] px-4 py-2 text-xs font-bold cursor-pointer">Cancel</button>
              <button type="submit" disabled={busyId === "add"} className="rounded-full bg-[#0F1722] text-white px-5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50">
                {busyId === "add" ? "Adding..." : "Create Court"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Revoke Confirmation Popup */}
      {revokeTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setRevokeTarget(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl bg-white border border-[#E2E8E5] p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-black text-[#0F172A]">Revoke {revokeTarget.courtNumber} QR?</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Anyone scanning <strong>{revokeTarget.shortCode}</strong> will immediately be blocked until you click <strong>Renew</strong> to issue a new QR.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRevokeTarget(null)} className="rounded-full border border-[#E2E8E5] px-4 py-2 text-xs font-bold cursor-pointer">Cancel</button>
              <button type="button" disabled={busyId === revokeTarget.id} onClick={handleConfirmRevoke} className="rounded-full bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50">
                {busyId === revokeTarget.id ? "Revoking..." : "Revoke Access"}
              </button>
            </div>
          </div>
        </div>
      )}
    </HostPageShell>
  );
}
