"use client";

import React from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Eye, MapPin, XCircle } from "lucide-react";
import { AdminTournamentRecord } from "./types";

export function ApprovalQueueCard({
  row,
  busy,
  onApprove,
  onReject,
}: {
  row: AdminTournamentRecord;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-navy/85 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-coral/40 transition-colors">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-coral/20 border border-coral/35 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-coral">
            {row.tier}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
              row.status === "DRAFT"
                ? "bg-amber-500/15 text-amber-300 border-amber-400/30"
                : row.status === "CANCELLED"
                ? "bg-rose-500/15 text-rose-300 border-rose-400/30"
                : "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
            }`}
          >
            {row.status === "DRAFT"
              ? "Pending Review"
              : row.status === "CANCELLED"
              ? "Rejected / Archived"
              : "Approved Â· Live"}
          </span>
        </div>

        <h3 className="text-base font-extrabold text-white truncate">{row.title}</h3>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/65">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-coral" />
            {row.startDate || "TBD"}
            {row.endDate && row.endDate !== row.startDate ? ` â†’ ${row.endDate}` : ""}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-white/45" />
            {row.venueName}, {row.city}
          </span>
          <span className="font-mono font-bold text-white">
            Prize Pool: â‚¹{row.prizePool.toLocaleString("en-IN")}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Link
          href={`/boss/tournaments/${encodeURIComponent(row.id)}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-bold text-white"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Inspect Details</span>
        </Link>

        {row.status !== "REGISTRATION_OPEN" && (
          <button
            type="button"
            disabled={busy}
            onClick={onApprove}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-navy px-4 py-2 text-xs font-black shadow-md cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{row.status === "CANCELLED" ? "Approve & Restore" : "Approve & Go Live"}</span>
          </button>
        )}

        {row.status !== "CANCELLED" && (
          <button
            type="button"
            disabled={busy}
            onClick={onReject}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 px-3.5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Reject</span>
          </button>
        )}
      </div>
    </div>
  );
}
