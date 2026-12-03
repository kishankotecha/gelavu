"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trophy } from "lucide-react";
import { backendApi } from "@/lib/api";
import { getAllHostTournaments } from "@/lib/tournamentStore";
import { useToast } from "@/components/ui/toast";
import {
  DashboardEyebrow,
  DashboardTitle,
  DashboardLead,
  HostPageShell,
} from "@/components/layout/DashboardTypography";
import { mapApiRow, mapLocalRow, TournamentRow } from "@/features/host/tournaments/types";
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
    const localRows = getAllHostTournaments().map(mapLocalRow);
    const [remote, remoteArchived] = await Promise.all([
      backendApi.listHostTournaments(),
      backendApi.listArchivedTournaments(),
    ]);
    const remoteRows = Array.isArray(remote) ? remote.map(mapApiRow) : [];
    const seenTitles = new Set(remoteRows.map((r) => r.title.toLowerCase()));
    setRows([
      ...remoteRows,
      ...localRows.filter((l) => !seenTitles.has(l.title.toLowerCase())),
    ]);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <DashboardEyebrow>Host Studio · Events</DashboardEyebrow>
          <DashboardTitle className="mt-1">All Tournaments</DashboardTitle>
          <DashboardLead>
            Manage your published tournaments, edit prize pools, open fixtures, or archive events.
          </DashboardLead>
        </div>
        <Link
          href="/host/tournaments/new"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-coral hover:brightness-105 text-navy px-5 py-2.5 text-xs font-black shadow-md transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create tournament</span>
        </Link>
      </div>

      <div className="flex items-center gap-2">
        {(["active", "archived"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              tab === t
                ? "bg-navy text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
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
