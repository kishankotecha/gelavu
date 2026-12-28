"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trophy } from "lucide-react";
import { backendApi } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { HostPageShell } from "@/components/layout/DashboardTypography";
import { SplitFlaps } from "@/features/host/courts/CourtQrCard";
import { CourtLines } from "@/features/host/courts/MiniCourt";
import { mapApiRow, TournamentRow } from "@/features/host/tournaments/types";
import {
  ActiveTournamentCard,
  ArchiveConfirmModal,
  ArchivedTournamentCard,
  ArchivedViewModal,
} from "@/features/host/tournaments/TournamentListCards";

export default function HostTournamentsListPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"active" | "archived">("active");
  const [rows, setRows] = useState<TournamentRow[]>([]);
  const [archivedRows, setArchivedRows] = useState<TournamentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<TournamentRow | null>(null);
  const [viewing, setViewing] = useState<TournamentRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTournaments = async () => {
    setLoading(true);
    const [remote, remoteArchived] = await Promise.all([
      backendApi.listHostTournaments(),
      backendApi.listArchivedTournaments(),
    ]);
    setRows(Array.isArray(remote) ? remote.map(mapApiRow) : []);
    setArchivedRows(Array.isArray(remoteArchived) ? remoteArchived.map(mapApiRow) : []);
    setLoading(false);
  };

  useEffect(() => {
    void loadTournaments();
    const onUpdate = () => void loadTournaments();
    window.addEventListener("gelavu_tournaments_updated", onUpdate);
    return () => window.removeEventListener("gelavu_tournaments_updated", onUpdate);
  }, []);

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    if (confirmDelete.isRemote) {
      const res = await backendApi.deleteTournament(confirmDelete.id);
      if (!res?.deleted) {
        setDeleting(false);
        showToast("Could not delete tournament on server.", "error");
        return;
      }
    }
    const deletedTitle = confirmDelete.title;
    setRows((prev) => prev.filter((item) => item.id !== confirmDelete.id));
    if (confirmDelete.isRemote) {
      setArchivedRows((prev) => [{ ...confirmDelete, status: "CANCELLED" }, ...prev]);
    }
    setDeleting(false);
    setConfirmDelete(null);
    showToast(`"${deletedTitle}" archived.`, "success");
  };

  const handleRestore = async (row: TournamentRow) => {
    if (row.isRemote) {
      const res = await backendApi.restoreTournament(row.id);
      if (!res?.restored) {
        showToast("Could not restore tournament on server.", "error");
        return;
      }
    }
    setArchivedRows((prev) => prev.filter((item) => item.id !== row.id));
    setRows((prev) => [{ ...row, status: "REGISTRATION_OPEN" }, ...prev]);
    showToast(`"${row.title}" restored to Active!`, "success");
  };

  return (
    <HostPageShell>
      {/* Court Board Events Header */}
      <section className="relative overflow-hidden rounded-[24px] bg-[#0A0A0A] p-5 sm:p-7 text-white shadow-xl border border-white/10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#FF5A47]/20 blur-3xl"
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
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#3BF0B0]/40 bg-[#3BF0B0]/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#3BF0B0]">
              <span className="h-2 w-2 rounded-full bg-[#3BF0B0] cb-livedot" />
              <span>Host Studio · Events</span>
            </span>
            <h1 className="cb-display text-2xl sm:text-3xl font-black tracking-tight text-white">
              All Tournaments
            </h1>
            <p className="text-sm text-white/75 font-medium leading-relaxed">
              Manage your published tournaments, edit prize pools, open fixtures, or archive events.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 sm:gap-7">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-white/60">
                Active
              </p>
              <div className="mt-1.5 text-2xl sm:text-3xl">
                <SplitFlaps value={String(rows.length).padStart(2, "0")} />
              </div>
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-white/60">
                Archived
              </p>
              <div className="mt-1.5 text-2xl sm:text-3xl">
                <SplitFlaps value={String(archivedRows.length).padStart(2, "0")} />
              </div>
            </div>

            <Link
              href="/host/tournaments/new"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#FF5A47] hover:bg-[#e94b39] px-5 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-[#FF5A47]/25 transition-all shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Tournament</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-2">
        {(["active", "archived"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              tab === t
                ? "bg-[#0A0A0A] text-white shadow-xs"
                : "bg-white border-2 border-[#E4E4E7] text-[#6B6B70] hover:text-[#0A0A0A]"
            }`}
          >
            {t === "active" ? `Active (${rows.length})` : `Archived (${archivedRows.length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs font-semibold text-slate-500">
          Loading tournaments...
        </div>
      ) : tab === "archived" ? (
        archivedRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
            <Trophy className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-800">No archived tournaments</p>
            <p className="text-xs text-slate-500">
              Soft-deleted tournaments appear here and can be restored anytime.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {archivedRows.map((row) => (
              <ArchivedTournamentCard
                key={row.id}
                row={row}
                onView={() => setViewing(row)}
                onRestore={() => handleRestore(row)}
              />
            ))}
          </div>
        )
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <Trophy className="w-8 h-8 text-coral mx-auto" />
          <p className="text-sm font-bold text-slate-900">No tournaments hosted yet</p>
          <p className="text-xs text-slate-500">
            Create your first badminton tournament to start accepting entries.
          </p>
          <Link
            href="/host/tournaments/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-navy text-white px-5 py-2 text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" /> Create tournament
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {rows.map((row) => (
            <ActiveTournamentCard
              key={row.id}
              row={row}
              onDelete={() => setConfirmDelete(row)}
            />
          ))}
        </div>
      )}

      {viewing && (
        <ArchivedViewModal
          row={viewing}
          onClose={() => setViewing(null)}
          onRestore={async () => {
            const target = viewing;
            setViewing(null);
            await handleRestore(target);
          }}
        />
      )}

      {confirmDelete && (
        <ArchiveConfirmModal
          title={confirmDelete.title}
          deleting={deleting}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </HostPageShell>
  );
}
