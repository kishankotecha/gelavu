"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, ExternalLink, QrCode, RefreshCw, ShieldAlert, UserCheck, X } from "lucide-react";
import QRCode from "qrcode";
import { useToast } from "@/components/ui/toast";
import { InfoTip } from "@/components/ui/InfoTip";
import type { FixtureMatchItem } from "./PoolsAndBracketView";

export function MatchQrModal({
  tournamentId,
  category,
  match,
  onAssignUmpire,
  onTransferReferee,
  onClose,
}: {
  tournamentId: string;
  category: string;
  match: FixtureMatchItem;
  onAssignUmpire: (matchId: string, umpireName: string) => Promise<void>;
  onTransferReferee: (matchId: string, newUmpireName: string) => Promise<void>;
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [umpireName, setUmpireName] = useState(match.assignedUmpireName || "");
  const [transferName, setTransferName] = useState("");
  const [saving, setSaving] = useState(false);

  const isExpired = Boolean(match.qrExpired || match.status === "COMPLETED");
  const isClaimed = Boolean(match.qrClaimed);
  const scorecardPath = `/umpire/matches/${encodeURIComponent(match.id)}?tournamentId=${encodeURIComponent(
    tournamentId
  )}&category=${encodeURIComponent(category)}&token=${encodeURIComponent(match.qrToken || "")}`;

  useEffect(() => {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${scorecardPath}`
        : scorecardPath;
    QRCode.toDataURL(fullUrl, { width: 220, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [scorecardPath]);

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onAssignUmpire(match.id, umpireName.trim());
    setSaving(false);
    showToast("Umpire assigned to match QR!", "success");
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white border border-[#E2E8E5] p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#059669]">
              <QrCode className="w-3.5 h-3.5" /> Match #{match.matchNumber} Umpire QR
              <InfoTip
                title="How Match QR Works"
                text="Show this QR to the referee. They scan it, tap Accept, and score live on their phone. Only 1 phone can use it. When the match ends, the QR stops working automatically."
              />
            </span>
            <h3 className="text-base font-black text-[#0F172A] mt-0.5">
              {match.team1} vs {match.team2}
            </h3>
            <p className="text-[11px] text-slate-500">
              {match.round} · {match.court}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isExpired ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center space-y-1.5">
            <ShieldAlert className="w-6 h-6 text-rose-500 mx-auto" />
            <p className="text-xs font-black text-rose-800">QR Code Expired</p>
            <p className="text-[11px] text-rose-700">
              This match is completed ({match.score}). The QR code has automatically expired and cannot be reused.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E2E8E5] bg-[#F5F7F6] p-4 flex flex-col items-center gap-3">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Umpire QR for match ${match.matchNumber}`}
                className="w-44 h-44 rounded-xl bg-white p-2 border border-[#E2E8E5]"
              />
            ) : (
              <div className="w-44 h-44 rounded-xl bg-white animate-pulse" />
            )}

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#0F1722] px-3 py-1 font-mono text-xs font-bold text-white">
                Code: {match.qrCode || `M${match.matchNumber}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(match.qrCode || "");
                  showToast("Match code copied!", "success");
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[#E2E8E5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F172A] cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            </div>

            <Link
              href={scorecardPath}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669] hover:underline"
            >
              <span>Open Umpire Scorecard</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        <form onSubmit={handleSaveAssignment} className="space-y-2 pt-1">
          <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
            {isClaimed ? "Active Referee (Session Locked to Device)" : "Assign Registered Player / Umpire"}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={umpireName}
              onChange={(e) => setUmpireName(e.target.value)}
              placeholder="e.g. Kiran Gowda (Court 2 Official)"
              disabled={isExpired || isClaimed}
              className="flex-1 h-9 px-3 rounded-xl border border-[#E2E8E5] text-xs font-semibold focus:outline-none focus:border-[#059669] disabled:bg-slate-50"
            />
            {!isClaimed && (
              <button
                type="submit"
                disabled={isExpired || saving}
                className="inline-flex items-center gap-1 rounded-xl bg-[#0F1722] hover:bg-[#1E293B] px-3.5 h-9 text-xs font-bold text-white cursor-pointer disabled:opacity-40"
              >
                <UserCheck className="w-3.5 h-3.5 text-[#34D399]" />
                <span>{saving ? "Saving..." : "Assign"}</span>
              </button>
            )}
          </div>
          {match.assignedUmpireName && (
            <p className="text-[11px] text-[#059669] font-semibold inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Assigned to {match.assignedUmpireName}
              {isClaimed ? " · Currently officiating (multiple scans blocked)" : ""}
            </p>
          )}
        </form>

        {/* Host-Only Referee Transfer (preserves 100% of live scores & point history) */}
        {!isExpired && (isClaimed || match.status === "LIVE") && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 block">
              Host-Only · Transfer Referee (Zero Point Loss)
            </span>
            <p className="text-[11px] text-amber-900/80">
              Rotates QR code for the new referee &amp; locks out the previous device while keeping current score ({match.score}).
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={transferName}
                onChange={(e) => setTransferName(e.target.value)}
                placeholder="New referee name"
                className="flex-1 h-8 px-3 rounded-lg border border-amber-200 bg-white text-xs font-semibold"
              />
              <button
                type="button"
                disabled={saving || !transferName.trim()}
                onClick={async () => {
                  setSaving(true);
                  await onTransferReferee(match.id, transferName.trim());
                  setUmpireName(transferName.trim());
                  setTransferName("");
                  setSaving(false);
                  showToast("Referee transferred! New QR issued with all scores preserved.", "success");
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 px-3 h-8 text-xs font-bold text-white cursor-pointer disabled:opacity-40"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Transfer</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
