"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, MapPin, ShieldCheck, Trophy, XCircle } from "lucide-react";
import { AdminTournamentRecord, getPrizeSplits } from "./types";

export function InspectHeader({
  title,
  status,
  busy,
  onApprove,
  onOpenReject,
}: {
  title: string;
  status: string;
  busy: boolean;
  onApprove: () => void;
  onOpenReject: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0E1824]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/boss/tournaments"
            className="w-8 h-8 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 flex items-center justify-center text-white shrink-0"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-white/50">Admin Panel Â· Owner Inspection</p>
            <h1 className="text-sm sm:text-lg font-black text-white truncate">{title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {status !== "CANCELLED" && (
            <button
              type="button"
              disabled={busy}
              onClick={onOpenReject}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/25 px-4 py-1.5 text-xs font-bold text-rose-300 cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Reject / Cancel</span>
            </button>
          )}
          {status !== "REGISTRATION_OPEN" && (
            <button
              type="button"
              disabled={busy}
              onClick={onApprove}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 px-5 py-1.5 text-xs font-black text-navy shadow-md cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Approve &amp; Go Live</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function InspectSummaryCard({
  data,
  busy,
  onApprove,
  onOpenReject,
}: {
  data: AdminTournamentRecord;
  busy: boolean;
  onApprove: () => void;
  onOpenReject: () => void;
}) {
  const { champion, runnerUp, semiFinalists } = getPrizeSplits(data);

  return (
    <div className="w-full lg:w-[350px] xl:w-[365px] shrink-0 lg:sticky lg:top-20">
      <div className="rounded-2xl bg-[#121D2B] border border-white/10 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <span className="text-[10px] font-black uppercase tracking-widest text-white/60">
            ADMIN REVIEW SUMMARY
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
              data.status === "DRAFT"
                ? "bg-amber-500/15 text-amber-300 border-amber-400/30"
                : data.status === "CANCELLED"
                ? "bg-rose-500/15 text-rose-300 border-rose-400/30"
                : "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
            }`}
          >
            {data.status === "DRAFT"
              ? "Pending Approval"
              : data.status === "CANCELLED"
              ? "Rejected"
              : "Approved Â· Live"}
          </span>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-block rounded-md bg-coral/20 border border-coral/30 px-2 py-0.5 text-[10px] font-black uppercase text-coral">
              {data.tier}
            </span>
            <span className="text-[11px] font-semibold text-white/60 truncate">
              by {data.hostName}
            </span>
          </div>
          <h3 className="text-base font-extrabold text-white">{data.title}</h3>
          <p className="inline-flex items-center gap-1.5 text-white/65">
            <MapPin className="w-3.5 h-3.5 text-coral shrink-0" />
            {data.venueName}, {data.city}
          </p>
          <p className="inline-flex items-center gap-1.5 text-white/65">
            <Calendar className="w-3.5 h-3.5 text-coral shrink-0" />
            {data.startDate}
            {data.endDate && data.endDate !== data.startDate
              ? ` â†’ ${data.endDate}`
              : ""}
          </p>
        </div>

        <div className="rounded-xl bg-gradient-to-r from-coral/20 to-amber-400/10 border border-coral/30 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-coral">
              Total Cash Prize
            </span>
            <span className="text-lg font-black font-mono text-white">
              â‚¹{data.prizePool.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-white/10 text-[10px]">
            <div>
              <span className="text-white/50 block">1st</span>
              <span className="font-mono font-bold text-white">
                â‚¹{champion.toLocaleString("en-IN")}
              </span>
            </div>
            <div>
              <span className="text-white/50 block">2nd</span>
              <span className="font-mono font-bold text-white">
                â‚¹{runnerUp.toLocaleString("en-IN")}
              </span>
            </div>
            <div>
              <span className="text-white/50 block">3rd/4th</span>
              <span className="font-mono font-bold text-white">
                â‚¹{semiFinalists.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {data.status !== "REGISTRATION_OPEN" && (
          <button
            type="button"
            disabled={busy}
            onClick={onApprove}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-navy text-xs font-black cursor-pointer disabled:opacity-50"
          >
            Approve &amp; Go Live
          </button>
        )}

        {data.status !== "CANCELLED" && (
          <button
            type="button"
            disabled={busy}
            onClick={onOpenReject}
            className="w-full py-2.5 px-4 rounded-xl border border-rose-400/35 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            Reject / Cancel with Message
          </button>
        )}

        <div className="flex items-center justify-center gap-1 text-[10px] text-white/50">
          <ShieldCheck className="w-3.5 h-3.5 text-coral" />
          <span>Approved tournaments go live on /tournaments immediately</span>
        </div>
      </div>
    </div>
  );
}

export function RejectTournamentModal({
  title,
  message,
  busy,
  onChange,
  onClose,
  onConfirm,
}: {
  title: string;
  message: string;
  busy: boolean;
  onChange: (val: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white border-2 border-[#E4E4E7] text-[#0A0A0A] p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <Trophy className="w-5 h-5 text-rose-600" />
          <h3 className="text-base font-black text-[#0A0A0A]">
            Cancel / Reject Tournament
          </h3>
        </div>
        <p className="text-xs text-[#6B6B70]">
          Provide a clear message explaining why &ldquo;{title}&rdquo; is being cancelled/rejected:
        </p>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. Please verify court booking proof or update cash prize split."
          className="w-full rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] p-3 text-xs text-[#0A0A0A] placeholder:text-[#6B6B70] focus:border-[#0A0A0A] focus:bg-white focus:outline-none"
          autoFocus
        />
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border-2 border-[#E4E4E7] px-4 py-2 text-xs font-bold text-[#6B6B70] hover:text-[#0A0A0A] cursor-pointer"
          >
            Back
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="rounded-full bg-rose-600 hover:bg-rose-700 px-5 py-2 text-xs font-extrabold text-white cursor-pointer disabled:opacity-50"
          >
            {busy ? "Sending..." : "Confirm & Send Message"}
          </button>
        </div>
      </div>
    </div>
  );
}
