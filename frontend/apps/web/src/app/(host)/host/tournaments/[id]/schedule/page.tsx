"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2, Plus, QrCode, RefreshCw, ShieldCheck, UserCheck } from "lucide-react";
import { backendApi } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { CourtQrCard, type CourtAccessItem } from "@/features/host/courts/CourtQrCard";

export default function CourtsAndUmpiresPage() {
  const params = useParams<{ id: string }>();
  const tournamentId = params?.id || "tour-1";
  const { showToast } = useToast();

  const [title, setTitle] = useState("Tournament");
  const [courts, setCourts] = useState<CourtAccessItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newCourtName, setNewCourtName] = useState("");
  const [addingCourt, setAddingCourt] = useState(false);

  const loadCourts = useCallback(async () => {
    const res = await backendApi.listTournamentCourts(tournamentId);
    if (res) {
      setTitle(res.tournamentTitle || "Tournament");
      const list = (res.courts || []) as unknown as CourtAccessItem[];
      setCourts(list);
      setSelectedId((prev) => prev || list[0]?.id || "");
    }
    setLoading(false);
  }, [tournamentId]);

  useEffect(() => {
    void loadCourts();
  }, [loadCourts]);

  const handleAddCourt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourtName.trim()) return;
    setAddingCourt(true);
    const created = await backendApi.addTournamentCourt(tournamentId, {
      courtNumber: newCourtName.trim(),
      surfaceType: "Synthetic BWF",
    });
    setAddingCourt(false);
    if (!created) {
      showToast("Could not add court (name may already exist)", "error");
      return;
    }
    setNewCourtName("");
    showToast("Court & QR code added!", "success");
    await loadCourts();
  };

  const handleRenew = async (court: CourtAccessItem) => {
    setBusyId(court.id);
    const res = await backendApi.renewCourtToken(tournamentId, court.id);
    setBusyId(null);
    if (!res) {
      showToast("Failed to renew court QR", "error");
      return;
    }
    showToast(`${court.courtNumber} QR renewed`, "success");
    await loadCourts();
  };

  const handleRevoke = async (court: CourtAccessItem) => {
    setBusyId(court.id);
    const res = await backendApi.revokeCourtToken(tournamentId, court.id);
    setBusyId(null);
    if (!res) {
      showToast("Failed to revoke court QR", "error");
      return;
    }
    showToast(`${court.courtNumber} QR revoked`, "info");
    await loadCourts();
  };

  const handleCopyCode = (court: CourtAccessItem) => {
    navigator.clipboard?.writeText(court.shortCode);
    showToast(`Copied ${court.shortCode}`, "success");
  };

  const handleShare = (court: CourtAccessItem) => {
    const url = `${window.location.origin}/umpire?code=${encodeURIComponent(court.shortCode)}`;
    if (navigator.share) {
      void navigator.share({ title: `${court.courtNumber} Umpire QR`, url });
    } else {
      navigator.clipboard?.writeText(url);
      showToast("Umpire link copied to clipboard", "success");
    }
  };

  const selectedCourt = courts.find((c) => c.id === selectedId) || courts[0];

  return (
    <div className="min-h-screen bg-[#F5F7F6] text-[#0F172A] pb-20">
      <header className="border-b border-[#E2E8E5] bg-white sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={`/host/tournaments/${encodeURIComponent(tournamentId)}`}
              className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Courts &amp; Umpires
              </p>
              <h1 className="text-base sm:text-xl font-black tracking-tight truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/host/tournaments/${encodeURIComponent(tournamentId)}/fixtures`}
              className="rounded-full border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700"
            >
              Match Fixtures
            </Link>
            <button
              type="button"
              onClick={() => void loadCourts()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1722] text-white px-3.5 py-2 text-xs font-bold cursor-pointer hover:bg-slate-800"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="rounded-3xl bg-white border border-[#E2E8E5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">
                How Court &amp; Umpire QR works
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Any registered player at the venue scans a Court QR or Match QR at{" "}
                <span className="font-bold text-slate-700">/umpire</span>, accepts the prompt, and scores live. Completed matches expire automatically.
              </p>
            </div>
          </div>

          <form onSubmit={handleAddCourt} className="flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={newCourtName}
              onChange={(e) => setNewCourtName(e.target.value)}
              placeholder="e.g. Court 5"
              className="h-10 w-36 rounded-full border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold focus:bg-white focus:border-slate-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={addingCourt || !newCourtName.trim()}
              className="h-10 inline-flex items-center gap-1.5 rounded-full bg-coral hover:bg-[#f05648] disabled:opacity-50 text-white px-4 text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Court</span>
            </button>
          </form>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm font-bold text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-coral" />
            <span>Loading courts &amp; QR codes...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {courts.map((court) => (
              <CourtQrCard
                key={court.id}
                court={court}
                selected={selectedCourt?.id === court.id}
                busy={busyId === court.id}
                onSelect={() => setSelectedId(court.id)}
                onPrint={() => window.print()}
                onShare={() => handleShare(court)}
                onRenew={() => void handleRenew(court)}
                onRevoke={() => void handleRevoke(court)}
                onCopyCode={() => handleCopyCode(court)}
              />
            ))}
          </div>
        )}

        {selectedCourt && (
          <div className="rounded-3xl bg-white border border-[#E2E8E5] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-black text-slate-900">
                  {selectedCourt.courtNumber} • Access Code {selectedCourt.shortCode}
                </p>
                <p className="text-xs text-slate-500">
                  {selectedCourt.liveMatch
                    ? `Live: ${selectedCourt.liveMatch.team1} vs ${selectedCourt.liveMatch.team2} (${selectedCourt.liveMatch.score})`
                    : `${selectedCourt.matchCount} match(es) assigned to this court`}
                </p>
              </div>
            </div>
            <Link
              href={`/umpire?code=${encodeURIComponent(selectedCourt.shortCode)}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 text-xs font-extrabold"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Open Umpire View</span>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
