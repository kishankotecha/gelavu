"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, CalendarClock, Check, ShieldCheck, Sparkles, X } from "lucide-react";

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
  if (!open) return null;

  const quotaExhausted = !planExpired && tournamentsUsed >= maxTournaments;
  const blocked = planExpired || quotaExhausted;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-disclaimer-title"
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-[24px] border-2 border-[#0A0A0A] bg-white shadow-2xl overflow-hidden animate-in slide-in-from-top-6 fade-in duration-200"
      >
        {/* Top Accent Strip */}
        <div className="bg-[#0A0A0A] px-5 py-4 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#FF5A47] text-white shrink-0">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#3BF0B0]">
                Pre-Publish Disclaimer
              </p>
              <h2 id="publish-disclaimer-title" className="text-sm sm:text-base font-black">
                Confirm Tournament Creation
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close disclaimer"
            className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Quota Meter */}
          <div
            className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-2 ${
              blocked
                ? "border-rose-200 bg-rose-50 text-rose-900"
                : "border-slate-200 bg-slate-50 text-slate-900"
            }`}
          >
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider opacity-70">
                Active Plan · {planName}
              </p>
              <p className="text-xs font-extrabold mt-0.5">
                {planExpired
                  ? "Your Host Studio subscription has expired."
                  : quotaExhausted
                    ? `Limit reached (${tournamentsUsed} of ${maxTournaments} tournaments used)`
                    : `Slot ${tournamentsUsed + 1} of ${maxTournaments} tournaments will be used`}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
                blocked ? "bg-rose-600 text-white" : "bg-[#0A0A0A] text-white"
              }`}
            >
              {tournamentsUsed}/{maxTournaments} Used
            </span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3">
              <Sparkles className="h-4 w-4 text-[#FF5A47] shrink-0 mt-0.5" />
              <p>
                <strong className="text-slate-900">Editable &amp; Max {maxTournaments} Tournaments:</strong>{" "}
                Once <strong className="text-slate-900">{title || "this tournament"}</strong> is created,
                you can edit details anytime before draws lock. Your current{" "}
                <strong className="text-slate-900">{planName}</strong> allows up to{" "}
                <strong className="text-slate-900">{maxTournaments} tournaments</strong>.
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3">
              <CalendarClock className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
              <p>
                <strong className="text-slate-900">Automatic Date Expiry:</strong>{" "}
                Event window <strong className="text-slate-900">{startDate} → {endDate}</strong>.
                Once the finals date passes, registrations close and the tournament automatically expires to Completed.
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <p>
                <strong className="text-slate-900">Escrow &amp; Payouts:</strong>{" "}
                Online entry fees stay protected in Gelavu escrow until the tournament concludes.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Review Details
            </button>
            {blocked ? (
              <Link
                href="/host/verify"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#FF5A47] px-5 text-xs font-black text-white hover:bg-[#e94b39]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Upgrade / Renew Plan</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={onConfirm}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#FF5A47] hover:bg-[#e94b39] px-5 text-xs font-black text-white shadow-md cursor-pointer disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{submitting ? "Publishing..." : "I Understand · Create Tournament"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
