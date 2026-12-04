"use client";

import React, { useEffect, useState } from "react";
import { Ban, Copy, Printer, RefreshCw, Share2, ShieldAlert } from "lucide-react";
import QRCode from "qrcode";

export interface CourtAccessItem {
  id: string;
  courtNumber: string;
  surfaceType: string;
  status: "READY" | "SCORER_ACTIVE" | "MATCH_LIVE" | "REVOKED" | "EXPIRED";
  matchCount: number;
  liveMatch?: { id: string; team1: string; team2: string; score: string } | null;
  shortCode: string;
  tokenHash: string;
  expiresAt: string;
  revokedAt?: string | null;
}

export function CourtQrCard({
  court,
  selected,
  busy,
  onSelect,
  onPrint,
  onShare,
  onRenew,
  onRevoke,
  onCopyCode,
}: {
  court: CourtAccessItem;
  selected: boolean;
  busy: boolean;
  onSelect: () => void;
  onPrint: () => void;
  onShare: () => void;
  onRenew: () => void;
  onRevoke: () => void;
  onCopyCode: () => void;
}) {
  const [qrUrl, setQrUrl] = useState("");
  const isDisabled = court.status === "REVOKED" || court.status === "EXPIRED";

  useEffect(() => {
    if (isDisabled) {
      setQrUrl("");
      return;
    }
    const targetPath = `/umpire?code=${encodeURIComponent(court.shortCode)}`;
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${targetPath}` : targetPath;
    QRCode.toDataURL(fullUrl, { width: 180, margin: 1 })
      .then(setQrUrl)
      .catch(() => setQrUrl(""));
  }, [court.shortCode, isDisabled]);

  const badge =
    court.status === "MATCH_LIVE"
      ? { label: "Match live", cls: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]" }
      : court.status === "SCORER_ACTIVE"
      ? { label: "Scorer active", cls: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]" }
      : court.status === "REVOKED"
      ? { label: "Revoked", cls: "bg-rose-50 text-rose-700 border-rose-200" }
      : court.status === "EXPIRED"
      ? { label: "Expired", cls: "bg-amber-50 text-amber-700 border-amber-200" }
      : { label: "Ready to scan", cls: "bg-slate-100 text-slate-700 border-slate-200" };

  return (
    <div
      onClick={onSelect}
      className={`rounded-3xl bg-white p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-between ${
        selected
          ? "border-2 border-[#0F1722] shadow-md"
          : "border border-[#E2E8E5] shadow-xs hover:border-[#10B981]/50"
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-black text-[#0F172A]">{court.courtNumber}</h3>
            <span className="text-[11px] text-slate-400">{court.surfaceType}</span>
          </div>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${badge.cls}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            {badge.label}
          </span>
        </div>

        <div className="flex flex-col items-center my-3">
          {isDisabled ? (
            <div className="w-36 h-36 rounded-2xl border border-rose-200 bg-rose-50/70 flex flex-col items-center justify-center p-3 text-center gap-1.5">
              <ShieldAlert className="w-6 h-6 text-rose-500" />
              <span className="text-[11px] font-bold text-rose-800">
                {court.status === "REVOKED" ? "QR Revoked" : "QR Expired"}
              </span>
              <span className="text-[10px] text-rose-600">Click Renew for a new QR</span>
            </div>
          ) : qrUrl ? (
            <img
              src={qrUrl}
              alt={`Court QR for ${court.courtNumber}`}
              className="w-36 h-36 rounded-2xl border border-[#E2E8E5] bg-white p-2"
            />
          ) : (
            <div className="w-36 h-36 rounded-2xl bg-slate-100 animate-pulse" />
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCopyCode();
            }}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#F5F7F6] border border-[#E2E8E5] px-3 py-1 font-mono text-xs font-bold text-[#0F172A]"
          >
            <span>{court.shortCode}</span>
            <Copy className="w-3 h-3 text-slate-400" />
          </button>
        </div>

        {court.liveMatch ? (
          <p className="text-center text-[11px] font-bold text-[#059669] truncate">
            Live: {court.liveMatch.team1} vs {court.liveMatch.team2} ({court.liveMatch.score})
          </p>
        ) : (
          <p className="text-center text-[11px] text-slate-500 font-medium">
            {court.matchCount} scheduled {court.matchCount === 1 ? "match" : "matches"}
          </p>
        )}
      </div>

      <div className="grid grid-cols-4 gap-1.5 mt-5 pt-4 border-t border-[#E2E8E5]">
        <button
          type="button"
          disabled={busy || isDisabled}
          onClick={(e) => { e.stopPropagation(); onPrint(); }}
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-[#F5F7F6] hover:bg-slate-200/70 text-[#0F172A] text-[10px] font-bold border border-[#E2E8E5] cursor-pointer disabled:opacity-40"
        >
          <Printer className="w-3.5 h-3.5 mb-0.5" />
          <span>Print</span>
        </button>
        <button
          type="button"
          disabled={busy || isDisabled}
          onClick={(e) => { e.stopPropagation(); onShare(); }}
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-[#F5F7F6] hover:bg-slate-200/70 text-[#0F172A] text-[10px] font-bold border border-[#E2E8E5] cursor-pointer disabled:opacity-40"
        >
          <Share2 className="w-3.5 h-3.5 mb-0.5" />
          <span>Share</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={(e) => { e.stopPropagation(); onRenew(); }}
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-[#F5F7F6] hover:bg-slate-200/70 text-[#0F172A] text-[10px] font-bold border border-[#E2E8E5] cursor-pointer disabled:opacity-40"
        >
          <RefreshCw className="w-3.5 h-3.5 mb-0.5 text-[#059669]" />
          <span>Renew</span>
        </button>
        <button
          type="button"
          disabled={busy || isDisabled}
          onClick={(e) => { e.stopPropagation(); onRevoke(); }}
          className="flex flex-col items-center justify-center py-2 px-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold border border-rose-200 cursor-pointer disabled:opacity-40"
        >
          <Ban className="w-3.5 h-3.5 mb-0.5" />
          <span>Revoke</span>
        </button>
      </div>
    </div>
  );
}
