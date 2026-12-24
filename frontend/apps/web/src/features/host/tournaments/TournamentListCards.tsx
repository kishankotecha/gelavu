"use client";

import React from "react";
import Link from "next/link";
import {
  Calendar,
  Edit3,
  ExternalLink,
  Eye,
  GitBranch,
  MapPin,
  RotateCcw,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { TournamentRow } from "./types";

export function ActiveTournamentCard({
  row,
  onDelete,
}: {
  row: TournamentRow;
  onDelete: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[#E2E8E5] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-[#10B981]/50 transition-colors">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#F1F5F9] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#334155]">
            {row.tier}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
              row.status === "DRAFT"
                ? "bg-amber-50 border-amber-200 text-amber-700"
                : "bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]"
            }`}
          >
            {row.status === "DRAFT" ? "Pending Admin Approval" : row.status.replace(/_/g, " ")}
          </span>
          {row.isRemote && (
            <span className="rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-semibold text-slate-500">
              DB Synced
            </span>
          )}
          <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
            {row.commercialMode === "PRIVATE_ROOM"
              ? row.roomPassPaid
                ? "Private Room"
                : "Private Room · Pass due"
              : "Public Circuit"}
          </span>
        </div>

        <h2 className="text-base font-extrabold text-[#0F172A] truncate">{row.title}</h2>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#059669]" />
            {row.venueName}, {row.city}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            {row.startDate || "TBD"}
          </span>
          <span className="font-mono font-bold text-slate-900">
            Prize Pool: ₹{row.prizePool.toLocaleString("en-IN")}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Link
          href={`/host/tournaments/${row.id}/entries`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800"
        >
          <Users className="w-3.5 h-3.5" />
          <span>Entries</span>
        </Link>
        <Link
          href={`/host/tournaments/${row.id}/fixtures`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800"
        >
          <GitBranch className="w-3.5 h-3.5" />
          <span>Fixtures</span>
        </Link>
        {row.slug && (
          <Link
            href={`/tournaments/${row.slug}`}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:border-coral/40 px-3 py-2 text-xs font-bold text-slate-700"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{row.commercialMode === "PRIVATE_ROOM" ? "Room" : "Public"}</span>
          </Link>
        )}
        <Link
          href={`/host/tournaments/new?edit=${encodeURIComponent(row.id)}`}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit</span>
        </Link>
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-bold text-rose-700 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
}

export function ArchivedTournamentCard({
  row,
  onView,
  onRestore,
}: {
  row: TournamentRow;
  onView: () => void;
  onRestore: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-slate-300 transition-colors">
      <div className="space-y-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-700">
            {row.tier}
          </span>
          <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
            Archived{row.archivedAt ? ` · ${row.archivedAt}` : ""}
          </span>
        </div>
        <h2 className="text-base font-extrabold text-slate-900 truncate">{row.title}</h2>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Calendar className="w-3.5 h-3.5 text-coral" />
            {row.startDate || "TBD"}
            {row.endDate && row.endDate !== row.startDate ? ` → ${row.endDate}` : ""}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {row.venueName}, {row.city}
          </span>
          <span className="font-mono font-bold text-slate-900">
            Prize Pool: ₹{row.prizePool.toLocaleString("en-IN")}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onView}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>View</span>
        </button>
        <button
          type="button"
          onClick={onRestore}
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-bold shadow-xs cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restore</span>
        </button>
      </div>
    </div>
  );
}

export function ArchivedViewModal({
  row,
  onClose,
  onRestore,
}: {
  row: TournamentRow;
  onClose: () => void;
  onRestore: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-[fade-up_0.2s_ease-out]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-700">
                {row.tier}
              </span>
              <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                Archived{row.archivedAt ? ` · ${row.archivedAt}` : ""}
              </span>
            </div>
            <h3 className="text-lg font-black text-slate-900">{row.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Dates</span>
            <span className="font-bold text-slate-900">
              {row.startDate || "TBD"}
              {row.endDate && row.endDate !== row.startDate ? ` → ${row.endDate}` : ""}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500 shrink-0">Venue</span>
            <span className="font-bold text-slate-900 text-right">
              {row.venueName}, {row.city}
            </span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-200">
            <span className="text-slate-500">Total Cash Prize</span>
            <span className="font-mono text-sm font-black text-coral">
              ₹{row.prizePool.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onRestore}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-black text-white shadow-sm cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore tournament</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ArchiveConfirmModal({
  title,
  deleting,
  onCancel,
  onConfirm,
}: {
  title: string;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !deleting && onCancel()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-[fade-up_0.2s_ease-out]"
      >
        <div className="flex items-start gap-3.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-600">
            <Trash2 className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h3 id="delete-modal-title" className="text-base font-black text-slate-900">
              Archive tournament?
            </h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              <span className="font-bold text-slate-800">&ldquo;{title}&rdquo;</span> will be
              soft-deleted and hidden from public listings.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="rounded-full border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="rounded-full bg-[#E11D48] hover:bg-[#be123c] px-5 py-2 text-xs font-black text-white shadow-md shadow-rose-500/25 cursor-pointer disabled:opacity-50"
          >
            {deleting ? "Archiving..." : "Archive tournament"}
          </button>
        </div>
      </div>
    </div>
  );
}
