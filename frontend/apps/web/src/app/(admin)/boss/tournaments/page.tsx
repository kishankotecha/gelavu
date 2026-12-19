"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Trophy, XCircle } from "lucide-react";
import { backendApi, bossApi } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { AdminPageShell } from "@/components/layout/DashboardTypography";
import { BossCommandHeader } from "@/features/admin/BossCommandHeader";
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
  const [slotRequests, setSlotRequests] = useState<
    Array<{
      id: string;
      tournamentId: string;
      tournamentTitle: string;
      hostName: string;
      categoryId: string;
      categoryName: string;
      slotUnit: "TEAM" | "PLAYER";
      currentMaxSlots: number;
      requestedMaxSlots: number;
      reason: string;
      status: "PENDING" | "APPROVED" | "REJECTED";
    }>
  >([]);

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      const [data, sr] = await Promise.all([
        backendApi.listAdminTournaments(),
        bossApi.listSlotRequests(),
      ]);
      setRows(Array.isArray(data) ? data.map(mapAdminTournament) : []);
      if (Array.isArray(sr)) setSlotRequests(sr);
      setLoading(false);
    };
    void loadAll();
  }, []);

  const handleDecideSlot = async (
    tournamentId: string,
    requestId: string,
    action: "APPROVE" | "REJECT"
  ) => {
    setBusyId(requestId);
    const res = await bossApi.decideSlotRequest(tournamentId, requestId, { action });
    setBusyId(null);
    if (!res.ok) {
      showToast(res.error || "Could not process slot request", "error");
      return;
    }
    setSlotRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? { ...r, status: action === "APPROVE" ? "APPROVED" : "REJECTED" }
          : r
      )
    );
    showToast(
      action === "APPROVE" ? "Slot expansion approved!" : "Slot expansion rejected.",
      action === "APPROVE" ? "success" : "info"
    );
  };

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
    { key: "pending" as const, label: `Pending Approval (${pendingRows.length})`, activeCls: "bg-[#FF5A47] border-[#FF5A47] text-white" },
    { key: "live" as const, label: `Approved / Live (${liveRows.length})`, activeCls: "bg-[#0A0A0A] border-[#0A0A0A] text-white" },
    { key: "rejected" as const, label: `Rejected / Archived (${rejectedRows.length})`, activeCls: "bg-rose-600 border-rose-600 text-white" },
  ];

  return (
    <AdminPageShell>
      <BossCommandHeader
        eyebrow="Sanction & Operations"
        title="Tournament Approvals"
        subtitle="Inspect host submissions, verify venue & cash prize details, review slot expansion requests, and approve to go live."
        icon={<Trophy className="h-5 w-5" />}
        metrics={[
          { label: "Pending", value: pendingRows.length, flap: true, accent: "coral" },
          { label: "Live", value: liveRows.length, flap: true, accent: "mint" },
        ]}
      />

      {/* Host Slot Expansion Requests */}
      {slotRequests.some((r) => r.status === "PENDING") && (
        <div className="mb-6 rounded-[24px] border-2 border-amber-200 bg-amber-50 p-4 sm:p-5 space-y-3">
          <p className="text-xs font-black uppercase tracking-wider text-amber-800">
            Host Slot Expansion Requests ({slotRequests.filter((r) => r.status === "PENDING").length})
          </p>
          <div className="space-y-2.5">
            {slotRequests
              .filter((r) => r.status === "PENDING")
              .map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-3.5"
                >
                  <div>
                    <p className="text-xs font-bold text-[#0A0A0A]">
                      {req.tournamentTitle} · <span className="text-[#FF5A47]">{req.categoryName}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B6B70]">
                      {req.hostName} requests expanding{" "}
                      <strong className="text-[#0A0A0A]">
                        {req.currentMaxSlots} → {req.requestedMaxSlots}{" "}
                        {req.slotUnit === "TEAM" ? "Teams" : "Players"}
                      </strong>{" "}
                      · “{req.reason}”
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleDecideSlot(req.tournamentId, req.id, "APPROVE")}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-500 px-3.5 text-[11px] font-extrabold text-white hover:bg-emerald-600 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleDecideSlot(req.tournamentId, req.id, "REJECT")}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 mb-5">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full border-2 px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              tab === t.key ? t.activeCls : "border-[#E4E4E7] bg-white text-[#0A0A0A] hover:border-[#0A0A0A]/40"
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
