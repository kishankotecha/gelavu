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
    <div className="rounded-2xl border-2 border-[#E4E4E7] bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-[#0A0A0A]/30 transition-colors">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#FFF7F5] border border-[#FF5A47]/30 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FF5A47]">
            {row.tier}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
              row.status === "DRAFT"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : row.status === "CANCELLED"
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            {row.status === "DRAFT"
              ? "Pending Review"
              : row.status === "CANCELLED"
              ? "Rejected / Archived"
              : "Approved · Live"}
          </span>
        </div>

        <h3 className="text-base font-extrabold text-[#0A0A0A] truncate">{row.title}</h3>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B6B70]">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-[#FF5A47]" />
            {row.startDate || "TBD"}
            {row.endDate && row.endDate !== row.startDate ? ` → ${row.endDate}` : ""}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#6B6B70]" />
            {row.venueName}, {row.city}
          </span>
          <span className="font-mono font-bold text-[#0A0A0A]">
            Prize Pool: ₹{row.prizePool.toLocaleString("en-IN")}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Link
          href={`/boss/tournaments/${encodeURIComponent(row.id)}`}
          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] hover:border-[#0A0A0A] px-3.5 py-2 text-xs font-bold text-[#0A0A0A]"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Inspect Details</span>
        </Link>

        {row.status !== "REGISTRATION_OPEN" && (
          <button
            type="button"
            disabled={busy}
            onClick={onApprove}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50"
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
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-3.5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Reject</span>
          </button>
        )}
      </div>
    </div>
  );
}
