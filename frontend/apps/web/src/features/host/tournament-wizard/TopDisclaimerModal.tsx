"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";

interface TopDisclaimerModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  submitting: boolean;
  title: string;
  startDate: string;
  endDate: string;
  planName: string;
  maxTournaments: number;
  tournamentsUsed: number;
  planExpired: boolean;
}

export function TopDisclaimerModal({
  open,
  onClose,
  onConfirm,
  submitting,
  title,
  startDate,
  endDate,
  planName,
  maxTournaments,
  tournamentsUsed,
  planExpired,
}: TopDisclaimerModalProps) {
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (open) setAccepted(false);
  }, [open]);

  if (!open) return null;

  const quotaExhausted = !planExpired && tournamentsUsed >= maxTournaments;
  const blocked = planExpired || quotaExhausted;
  const usagePct = Math.min(100, Math.round((tournamentsUsed / Math.max(1, maxTournaments)) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-disclaimer-title"
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[92dvh] flex flex-col rounded-t-[24px] sm:rounded-[28px] border border-slate-200/90 bg-white shadow-[0_32px_80px_-16px_rgba(15,23,42,0.35)] overflow-hidden animate-in slide-in-from-bottom-4 sm:slide-in-from-top-6 fade-in duration-200"
      >
        {/* Executive Header */}
        <div className="bg-[#0A0A0A] px-4 py-4 sm:px-6 sm:py-5 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#FF685B] to-[#FF3D2E] shadow-lg shadow-[#FF5A47]/25 shrink-0">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                <path
                  d="M12 3L21 19H3L12 3Z"
                  fill="#ffffff"
                  fillOpacity="0.2"
                  stroke="#ffffff"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path d="M12 9.5V13.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="12" cy="16.2" r="1.1" fill="#ffffff" />
              </svg>
            </span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#3BF0B0]">
                Pre-Publish Disclaimer
              </p>
              <h2 id="publish-disclaimer-title" className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                Confirm Tournament Creation
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close disclaimer"
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white/75 hover:bg-white/20 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 space-y-3.5 sm:space-y-4 overflow-y-auto flex-1">
          {/* Active Plan & Slot Meter */}
          <div
            className={`rounded-2xl border p-4 space-y-2.5 ${
              blocked
                ? "border-rose-200 bg-rose-50/70 text-rose-950"
                : "border-slate-200/90 bg-slate-50/80 text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">
                  Active Plan · {planName}
                </p>
                <p className="text-sm font-extrabold mt-0.5">
                  {planExpired
                    ? "Your Host Studio subscription has expired."
                    : quotaExhausted
                      ? `Limit reached (${tournamentsUsed} of ${maxTournaments} tournaments used)`
                      : `Slot ${tournamentsUsed + 1} of ${maxTournaments} tournaments will be consumed`}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider shrink-0 ${
                  blocked ? "bg-rose-600 text-white" : "bg-[#0A0A0A] text-white"
                }`}
              >
                {tournamentsUsed}/{maxTournaments} Used
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  blocked ? "bg-rose-600" : "bg-[#3BF0B0]"
                }`}
                style={{ width: `${Math.max(8, usagePct)}%` }}
              />
            </div>
          </div>

          {/* 3 Custom-Illustrated Rule Cards */}
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/90 bg-white overflow-hidden">
            {/* Rule 1: Quota & Editing */}
            <div className="flex items-start gap-3.5 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 border border-amber-200/70 shrink-0">
                <svg viewBox="0 0 28 28" fill="none" className="h-5 w-5" aria-hidden="true">
                  <path
                    d="M8 5H20V11C20 14.3 17.3 17 14 17C10.7 17 8 14.3 8 11V5Z"
                    fill="#F59E0B"
                    fillOpacity="0.22"
                    stroke="#D97706"
                    strokeWidth="2"
                  />
                  <path d="M14 17V22M10 22H18" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
                  <path d="M8 7H5.5C5.5 10 6.5 11.5 8 12M20 7H22.5C22.5 10 21.5 11.5 20 12" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </span>
              <div className="text-xs text-slate-600 leading-relaxed">
                <p className="font-extrabold text-slate-900 text-[13px]">
                  Editable Before Lock · Max {maxTournaments} Tournaments
                </p>
                <p className="mt-0.5">
                  Once <strong className="text-slate-900">{title || "this tournament"}</strong> is created,
                  you can edit details anytime before draws lock. Your{" "}
                  <strong className="text-slate-900">{planName}</strong> covers up to{" "}
                  <strong className="text-slate-900">{maxTournaments} tournaments</strong>.
                </p>
              </div>
            </div>

            {/* Rule 2: Date Lock & Max 2 Edits */}
            <div className="flex items-start gap-3.5 p-4 bg-sky-50/30">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 border border-sky-200/80 shrink-0">
                <svg viewBox="0 0 28 28" fill="none" className="h-5 w-5" aria-hidden="true">
                  <rect x="4" y="6" width="16" height="15" rx="3" fill="#0284C7" fillOpacity="0.16" stroke="#0284C7" strokeWidth="2" />
                  <path d="M4 11H20M9 4V7M15 4V7" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
                  <rect x="16" y="15" width="8" height="7" rx="2" fill="#0A0A0A" />
                  <path d="M18 15V13.5C18 12.4 18.9 11.5 20 11.5C21.1 11.5 22 12.4 22 13.5V15" stroke="#0A0A0A" strokeWidth="1.8" />
                </svg>
              </span>
              <div className="text-xs text-slate-600 leading-relaxed">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-extrabold text-slate-900 text-[13px]">
                    Date Expiry &amp; Max 2 Date Edits
                  </p>
                  <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-800">
                    {startDate} → {endDate}
                  </span>
                </div>
                <p className="mt-0.5">
                  You can edit dates at most <strong className="text-slate-900">2 times</strong> before
                  start (up to +7 days). After 2 edits or once the finals date passes, dates{" "}
                  <strong className="text-slate-900">freeze permanently</strong> and slots cannot be reused.
                </p>
              </div>
            </div>

            {/* Rule 3: Escrow & Payouts */}
            <div className="flex items-start gap-3.5 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 border border-emerald-200/80 shrink-0">
                <svg viewBox="0 0 28 28" fill="none" className="h-5 w-5" aria-hidden="true">
                  <path
                    d="M14 3.5L5.5 7V13.5C5.5 18.9 9.1 23.1 14 24.5C18.9 23.1 22.5 18.9 22.5 13.5V7L14 3.5Z"
                    fill="#10B981"
                    fillOpacity="0.18"
                    stroke="#059669"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M10.5 10.5H17.5M10.5 13.5H17.5M13 10.5C14.8 10.5 15.8 11.4 15.8 12.7C15.8 14.1 14.7 15 12.6 15H11L15.8 19.5"
                    stroke="#059669"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <div className="text-xs text-slate-600 leading-relaxed">
                <p className="font-extrabold text-slate-900 text-[13px]">
                  100% Razorpay UPI Escrow
                </p>
                <p className="mt-0.5">
                  Online player entry fees stay protected in Gelavu escrow until the tournament
                  concludes, then settle directly to your verified bank account.
                </p>
              </div>
            </div>
          </div>

          {!blocked && (
            <label
              className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-all cursor-pointer select-none ${
                accepted
                  ? "border-emerald-500/60 bg-emerald-50/60 shadow-2xs"
                  : "border-slate-200 bg-slate-50/70 hover:border-slate-300"
              }`}
            >
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition-all ${
                  accepted
                    ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#3BF0B0]"
                    : "border-slate-300 bg-white text-transparent"
                }`}
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              </span>
              <span className="text-xs font-semibold text-slate-800 leading-relaxed">
                I accept the <strong className="text-slate-950">1-slot usage</strong>,{" "}
                <strong className="text-slate-950">max 2 date edits</strong>, and{" "}
                <strong className="text-slate-950">automatic expiry lock</strong> terms for this tournament.
              </span>
            </label>
          )}
        </div>

        {/* Aligned Footer Bar */}
        <div className="bg-slate-50/90 border-t border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-11 sm:h-10 w-full sm:w-auto px-4 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
          >
            ← Review Details
          </button>
          {blocked ? (
            <Link
              href="/host/verify"
              className="inline-flex h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-6 text-xs font-black text-white hover:bg-slate-800 shadow-md transition-colors"
            >
              <span>Upgrade / Renew Plan →</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled={submitting || !accepted}
              onClick={onConfirm}
              className="inline-flex h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#FF5A47] hover:bg-[#e94b39] px-6 text-xs font-black text-white shadow-lg shadow-[#FF5A47]/25 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
            >
              <Check className="h-4 w-4 stroke-[2.5]" />
              <span>{submitting ? "Publishing..." : "Create Tournament"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
