"use client";

import React, { useEffect, useState } from "react";
import { Ban, Copy, Printer, RefreshCw, Share2, X } from "lucide-react";
import QRCode from "qrcode";
import type { QueueMatchRow } from "./CourtQueuePanel";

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

export const COURT_STATUS: Record<
  CourtAccessItem["status"],
  { label: string; dot: string; rowCls: string }
> = {
  MATCH_LIVE: {
    label: "Match live",
    dot: "bg-[var(--mint)] cb-livedot",
    rowCls: "",
  },
  SCORER_ACTIVE: {
    label: "Scorer connected",
    dot: "bg-[var(--mint)]",
    rowCls: "",
  },
  READY: {
    label: "Ready to scan",
    dot: "bg-[var(--mute)]",
    rowCls: "",
  },
  EXPIRED: {
    label: "QR expired",
    dot: "bg-amber-400",
    rowCls: "opacity-65",
  },
  REVOKED: {
    label: "QR revoked",
    dot: "bg-[var(--coral)]",
    rowCls: "opacity-65",
  },
};

/** Extract 2-digit court number (e.g. "Court 1" -> "01") or fallback. */
export function courtFlapLabel(courtNumber: string, fallbackIdx: number): string {
  const m = courtNumber.match(/\d+/);
  if (m) return m[0].padStart(2, "0");
  return String(fallbackIdx + 1).padStart(2, "0");
}

function formatExpiry(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(diff)) return "";
  if (diff <= 0) return "Expired";
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return "< 1 hour";
  if (hours < 48) return `${hours} hours`;
  return `${Math.floor(hours / 24)} days`;
}

export function SplitFlaps({
  value,
  className = "",
}: {
  value: string;
  className?: string;
}) {
  return (
    <span className={`cb-flaps ${className}`}>
      {value.split("").map((ch, i) =>
        ch === "-" || ch === "–" ? (
          <span key={`dash-${i}`} className="cb-dash">
            –
          </span>
        ) : (
          <span key={`${i}-${ch}`} className="cb-flap cb-flip">
            {ch}
          </span>
        )
      )}
    </span>
  );
}

function formatScoreFlaps(scoreStr: string): string {
  const nums = scoreStr.match(/\d+/g);
  if (!nums || nums.length < 2) return "";
  return `${nums[0].padStart(2, "0")}-${nums[1].padStart(2, "0")}`;
}

/* ------------------------------------------------------------------ */
/* Departure board row                                                 */
/* ------------------------------------------------------------------ */

export function CourtBoardRow({
  court,
  index,
  selected,
  queuedCount,
  onSelect,
}: {
  court: CourtAccessItem;
  index: number;
  selected: boolean;
  queuedCount: number;
  onSelect: () => void;
}) {
  const s = COURT_STATUS[court.status] ?? COURT_STATUS.READY;
  const numStr = courtFlapLabel(court.courtNumber, index);
  const scoreFlap = court.liveMatch?.score ? formatScoreFlaps(court.liveMatch.score) : "";

  let nowPlaying: React.ReactNode;
  if (court.liveMatch) {
    nowPlaying = (
      <>
        <b className="font-bold text-[var(--text)]">{court.liveMatch.team1}</b>{" "}
        <span className="text-[var(--mute)]">vs</span>{" "}
        <b className="font-bold text-[var(--text)]">{court.liveMatch.team2}</b>
      </>
    );
  } else if (court.status === "SCORER_ACTIVE") {
    nowPlaying = "Waiting for first serve";
  } else if (court.status === "EXPIRED" || court.status === "REVOKED") {
    nowPlaying = "Renew to reuse this court";
  } else if (queuedCount > 0) {
    nowPlaying = `${queuedCount} ${queuedCount === 1 ? "match" : "matches"} queued`;
  } else {
    nowPlaying = "No matches queued";
  }

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`${court.courtNumber}, ${s.label}`}
      className={`grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 rounded-2xl border-b border-[var(--rule)] px-4 py-3.5 text-left transition-colors last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--coral)] md:grid-cols-[130px_165px_1fr_140px_76px] md:px-5 ${
        s.rowCls
      } ${
        selected
          ? "bg-[var(--coral)]/10 ring-2 ring-inset ring-[var(--coral)]"
          : "hover:bg-[var(--text)]/[0.04]"
      }`}
    >
      {/* Court split-flap */}
      <div className="order-1 flex items-center">
        <SplitFlaps value={numStr} className="text-3xl sm:text-4xl" />
      </div>

      {/* Status */}
      <div className="order-2 flex min-w-0 items-center gap-2 text-xs font-bold text-[var(--text)] sm:text-sm">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${s.dot}`} />
        <span className="truncate">{s.label}</span>
      </div>

      {/* Pass pill (top-right on mobile, last col on desktop) */}
      <div className="order-3 flex justify-end md:order-5">
        <span className="inline-flex h-8 items-center rounded-full bg-[var(--coral)] px-3.5 text-xs font-extrabold text-white">
          Pass
        </span>
      </div>

      {/* Now playing */}
      <div className="order-4 col-span-3 min-w-0 text-xs font-medium leading-snug text-[var(--mute)] sm:text-sm md:order-3 md:col-span-1">
        {nowPlaying}
      </div>

      {/* Live score split-flap */}
      <div
        className={`order-5 col-span-3 items-center justify-center md:order-4 md:col-span-1 md:flex ${
          scoreFlap ? "flex" : "hidden"
        }`}
      >
        {scoreFlap ? (
          <SplitFlaps value={scoreFlap} className="text-2xl sm:text-3xl" />
        ) : (
          <span className="text-xs text-[var(--mute)]">—</span>
        )}
      </div>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Boarding-pass slide-over / bottom-sheet drawer                      */
/* ------------------------------------------------------------------ */

const btnBase =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--coral)] disabled:cursor-not-allowed disabled:opacity-40";

export function UmpirePassDrawer({
  open,
  court,
  courtIndex,
  matches,
  busy,
  onClose,
  onPrint,
  onShare,
  onRenew,
  onRevoke,
  onCopyCode,
}: {
  open: boolean;
  court: CourtAccessItem | undefined;
  courtIndex: number;
  matches: QueueMatchRow[];
  busy: boolean;
  onClose: () => void;
  onPrint: () => void;
  onShare: () => void;
  onRenew: () => void;
  onRevoke: () => void;
  onCopyCode: () => void;
}) {
  const [qrUrl, setQrUrl] = useState("");
  const [expiry, setExpiry] = useState("");

  const isDisabled = !court || court.status === "REVOKED" || court.status === "EXPIRED";

  useEffect(() => {
    setQrUrl("");
    if (!court || isDisabled) return;
    let cancelled = false;
    const path = `/umpire?code=${encodeURIComponent(court.shortCode)}`;
    const full = typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    QRCode.toDataURL(full, { width: 480, margin: 1, errorCorrectionLevel: "M" })
      .then((url) => !cancelled && setQrUrl(url))
      .catch(() => !cancelled && setQrUrl(""));
    return () => {
      cancelled = true;
    };
  }, [court?.shortCode, isDisabled, court]);

  useEffect(() => {
    if (!court) return;
    setExpiry(isDisabled ? "Expired" : formatExpiry(court.expiresAt));
  }, [court, isDisabled]);

  if (!court) return null;

  const s = COURT_STATUS[court.status] ?? COURT_STATUS.READY;
  const numStr = courtFlapLabel(court.courtNumber, courtIndex);
  const queued = matches
    .filter((m) => m.court === court.courtNumber && m.status !== "COMPLETED")
    .slice(0, 4);

  return (
    <>
      {/* Scrim */}
      <div
        className={`cb-scrim fixed inset-0 z-50 bg-black/60 transition-opacity duration-200 ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden
      />

      {/* Boarding pass drawer */}
      <aside
        aria-label="Umpire pass"
        className={`cb-pass fixed inset-x-0 bottom-0 z-50 max-h-[94vh] overflow-y-auto rounded-t-[26px] bg-[var(--card)] text-[var(--text)] shadow-2xl transition-transform duration-300 ease-out md:inset-y-0 md:left-auto md:right-0 md:w-[420px] md:max-h-none md:rounded-l-[26px] md:rounded-tr-none ${
          open
            ? "translate-y-0 md:translate-x-0"
            : "translate-y-full md:translate-y-0 md:translate-x-full"
        }`}
      >
        {/* Coral header */}
        <div className="flex items-center justify-between bg-[var(--coral)] px-5 py-3.5 text-white">
          <span className="text-sm font-extrabold tracking-tight">Umpire pass</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close umpire pass"
            className="cb-noprint flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Fields */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 px-5 pb-2 pt-5">
          <div className="col-span-2 flex items-center justify-between">
            <SplitFlaps value={numStr} className="text-5xl sm:text-6xl" />
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">
              {court.courtNumber}
            </span>
          </div>
          <div>
            <small className="block text-[11px] font-semibold text-[var(--mute)]">Status</small>
            <b className="text-sm font-bold text-[var(--text)]">{s.label}</b>
          </div>
          <div>
            <small className="block text-[11px] font-semibold text-[var(--mute)]">Surface</small>
            <b className="text-sm font-bold text-[var(--text)]">{court.surfaceType}</b>
          </div>
          <div>
            <small className="block text-[11px] font-semibold text-[var(--mute)]">Valid for</small>
            <b className="text-sm font-bold text-[var(--text)]">{expiry || "—"}</b>
          </div>
          <div>
            <small className="block text-[11px] font-semibold text-[var(--mute)]">Score link</small>
            <a
              href={`/umpire?code=${encodeURIComponent(court.shortCode)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm font-bold text-[var(--coral)] hover:underline"
            >
              Open Umpire ↗
            </a>
          </div>
        </div>

        {/* Perforated tear line */}
        <div className="cb-tear" aria-hidden />

        {/* QR + Code */}
        <div className="flex flex-col items-center px-5 pb-4 pt-2">
          {isDisabled ? (
            <p className="py-8 text-center text-xs font-medium text-[var(--mute)]">
              This pass is no longer valid.
              <br />
              Renew to create a new QR code.
            </p>
          ) : (
            <>
              <div className="rounded-2xl border-2 border-[var(--text)] bg-white p-2.5">
                {qrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrUrl}
                    alt={`QR code for ${court.courtNumber}`}
                    className="h-44 w-44 sm:h-48 sm:w-48"
                  />
                ) : (
                  <div className="h-44 w-44 animate-pulse rounded-lg bg-slate-100 sm:h-48 sm:w-48" />
                )}
              </div>
              <button
                type="button"
                onClick={onCopyCode}
                aria-label={`Copy code ${court.shortCode}`}
                className="group mt-3.5 inline-flex items-center gap-2 rounded-xl px-3 py-1.5 font-mono text-xl font-extrabold tracking-[0.2em] text-[var(--text)] hover:bg-[var(--board)]"
              >
                {court.shortCode}
                <Copy className="cb-noprint h-3.5 w-3.5 text-[var(--mute)] group-hover:text-[var(--text)]" />
              </button>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="cb-noprint grid grid-cols-2 gap-2 px-5 pb-5">
          {isDisabled ? (
            <button
              type="button"
              disabled={busy}
              onClick={onRenew}
              className={`${btnBase} col-span-2 bg-[var(--coral)] text-white hover:opacity-90`}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden />
              Renew QR code
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={onShare}
                className={`${btnBase} bg-[var(--text)] text-[var(--floor)] hover:opacity-90`}
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden />
                Share
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onPrint}
                className={`${btnBase} border-2 border-[var(--rule)] text-[var(--text)] hover:bg-[var(--board)]`}
              >
                <Printer className="h-3.5 w-3.5" aria-hidden />
                Print
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onRenew}
                className={`${btnBase} border-2 border-[var(--rule)] text-[var(--text)] hover:bg-[var(--board)]`}
              >
                <RefreshCw className="h-3.5 w-3.5 text-emerald-500" aria-hidden />
                Renew
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onRevoke}
                className={`${btnBase} text-[var(--coral)] hover:bg-[var(--coral)]/10`}
              >
                <Ban className="h-3.5 w-3.5" aria-hidden />
                Revoke
              </button>
            </>
          )}
        </div>

        {/* Queued matches on this court */}
        {queued.length > 0 && (
          <div className="cb-noprint border-t border-[var(--rule)] px-5 py-4">
            <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--mute)]">
              On this court
            </h4>
            <ul className="divide-y divide-[var(--rule)]">
              {queued.map((m) => (
                <li key={`${m.category}-${m.id}`} className="flex items-center gap-3 py-2">
                  <span className="cb-flapfont w-8 shrink-0 text-sm font-bold text-[var(--mute)]">
                    M{m.matchNumber ?? "-"}
                  </span>
                  <p className="min-w-0 flex-1 text-xs font-semibold leading-snug text-[var(--text)]">
                    {m.team1} <span className="font-normal text-[var(--mute)]">vs</span> {m.team2}
                  </p>
                  <span className="shrink-0 text-[11px] text-[var(--mute)]">{m.round}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </>
  );
}
