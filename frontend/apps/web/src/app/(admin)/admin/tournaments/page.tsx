"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Trophy } from "lucide-react";
import { backendApi } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import {
  AdminPageShell,
  DashboardTitle,
  DashboardLead,
} from "@/components/layout/DashboardTypography";
import {
  AdminTournamentRecord,
  mapAdminTournament,
} from "@/features/admin/tournaments/types";
import { ApprovalQueueCard } from "@/features/admin/tournaments/ApprovalQueueCard";
import { RejectTournamentModal } from "@/features/admin/tournaments/InspectSummaryCard";

export default function AdminTournamentsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"pending" | "live" | "rejected">("pending");
  const [rows, setRows] = useState<AdminTournamentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejecting, setRejecting] = useState<AdminTournamentRecord | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      const data = await backendApi.listAdminTournaments();
      setRows(Array.isArray(data) ? data.map(mapAdminTournament) : []);
      setLoading(false);
    };
    void loadAll();
  }, []);

  const pendingRows = rows.filter((r) => r.status === "DRAFT");
  const liveRows = rows.filter(
    (r) => r.status === "REGISTRATION_OPEN" || r.status === "LIVE" || r.status === "UPCOMING"
  );
  const rejectedRows = rows.filter((r) => r.status === "CANCELLED");
  const activeList = tab === "pending" ? pendingRows : tab === "live" ? liveRows : rejectedRows;

  const handleApprove = async (row: AdminTournamentRecord) => {
    setBusyId(row.id);
    const res = await backendApi.approveTournament(row.id);
    setBusyId(null);
    if (!res?.approved) {
      showToast("Could not approve tournament on server.", "error");
      return;
    }
    setRows((prev) =>
      prev.map((item) =>
        item.id === row.id ? { ...item, status: "REGISTRATION_OPEN", suspensionReason: null } : item
      )
    );
    showToast(`"${row.title}" approved & live now!`, "success");
  };

  const handleReject = async () => {
    if (!rejecting) return;
    setBusyId(rejecting.id);
    const res = await backendApi.rejectTournament(rejecting.id, rejectReason.trim() || undefined);
    setBusyId(null);
    if (!res?.rejected) {
      showToast("Could not reject tournament on server.", "error");
      return;
    }
    setRows((prev) =>
      prev.map((item) =>
        item.id === rejecting.id
          ? { ...item, status: "CANCELLED", suspensionReason: rejectReason.trim() || "REJECTED_BY_ADMIN" }
          : item
      )
    );
    showToast(`"${rejecting.title}" rejected.`, "info");
    setRejecting(null);
    setRejectReason("");
  };

  const tabs = [
    { key: "pending" as const, label: `Pending Approval (${pendingRows.length})`, activeCls: "bg-coral text-navy shadow-md" },
    { key: "live" as const, label: `Approved / Live (${liveRows.length})`, activeCls: "bg-emerald-500 text-navy shadow-md" },
    { key: "rejected" as const, label: `Rejected / Archived (${rejectedRows.length})`, activeCls: "bg-rose-500 text-white shadow-md" },
  ];

  return (
    <AdminPageShell>
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-white/60 hover:text-white/90 mb-2">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to overview
      </Link>

      <div className="mb-6">
        <DashboardTitle tone="dark" className="flex items-center gap-2.5">
          <Trophy className="w-7 h-7 text-coral shrink-0" />
          Tournament Approvals
        </DashboardTitle>
        <DashboardLead tone="dark">
          Inspect host submissions, verify venue &amp; cash prize details, and approve to go live.
        </DashboardLead>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-5">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              tab === t.key ? t.activeCls : "bg-white/10 text-white/75 hover:bg-white/15"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-navy/80 p-8 text-center text-xs text-white/60">
          Loading tournament requests...
        </div>
      ) : activeList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-navy/60 p-10 text-center space-y-2">
          <Trophy className="w-7 h-7 text-coral/60 mx-auto" />
          <p className="text-sm font-bold text-white">
            {tab === "pending"
              ? "No pending tournament approvals"
              : tab === "live"
              ? "No approved live tournaments yet"
              : "No rejected or archived tournaments"}
          </p>
          <p className="text-xs text-white/55">
            New host submissions automatically appear under Pending Approval.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeList.map((row) => (
            <ApprovalQueueCard
              key={row.id}
              row={row}
              busy={busyId === row.id}
              onApprove={() => handleApprove(row)}
              onReject={() => setRejecting(row)}
            />
          ))}
        </div>
      )}

      {rejecting && (
        <RejectTournamentModal
          title={rejecting.title}
          message={rejectReason}
          busy={busyId === rejecting.id}
          onChange={setRejectReason}
          onClose={() => {
            setRejecting(null);
            setRejectReason("");
          }}
          onConfirm={handleReject}
        />
      )}
    </AdminPageShell>
  );
}
