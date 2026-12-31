"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Clock, CreditCard, RefreshCw, ShieldCheck, Sparkles, X } from "lucide-react";

interface PartnerRequestRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  category: string;
  court_role?: string;
  message?: string | null;
  compatibility_score: number;
  ai_reason?: string | null;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "CANCELLED";
  split_status?: string;
  entry_fee_total?: number;
  sender_paid_amount?: number;
  recipient_paid_amount?: number;
  expires_at?: string | null;
  sender?: { id: string; name: string };
  recipient?: { id: string; name: string };
  tournament?: { id: string; title: string; slug: string } | null;
}

const ROLE_LABELS: Record<string, string> = {
  FRONT_NET: "Net / Front",
  BACK_SMASH: "Back / Baseline",
  LEFT_COURT: "Left Side (Ad)",
  RIGHT_COURT: "Right Side (Deuce)",
};

function CountdownBadge({ expiresAt }: { expiresAt?: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!expiresAt) return null;
  const diff = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#ffc300]/15 border border-[#ffc300]/30 px-2.5 py-0.5 text-[11px] font-bold text-[#ffc300]">
      <Clock className="w-3 h-3" />
      <span>{diff > 0 ? `${m}:${String(s).padStart(2, "0")}` : "Expired"}</span>
    </span>
  );
}

export function PartnerRequestsList({
  currentUserId,
  incoming,
  outgoing,
  busyId,
  onRespond,
  onCancel,
  onPayShare,
  onRefundOrRematch,
}: {
  currentUserId: string;
  incoming: PartnerRequestRow[];
  outgoing: PartnerRequestRow[];
  busyId: string | null;
  onRespond: (id: string, action: "ACCEPTED" | "DECLINED") => void;
  onCancel: (id: string) => void;
  onPayShare: (id: string, mode: "HALF" | "COVER_REMAINING") => void;
  onRefundOrRematch: (id: string, choice: "REMATCH_CREDIT" | "INSTANT_REFUND") => void;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const all = [
    ...incoming.map((r) => ({ ...r, direction: "IN" as const })),
    ...outgoing.map((r) => ({ ...r, direction: "OUT" as const })),
  ].sort((a, b) => (a.status === "ACCEPTED" ? -1 : 1) - (b.status === "ACCEPTED" ? -1 : 1));

  if (all.length === 0) {
    return (
      <div className="rounded-3xl bg-[#0d1016] border border-white/10 p-8 text-center text-sm text-[#9aa0a9]">
        No partner challenges yet. Send a Court Formation challenge from skill matches.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {all.map((r) => {
        const isSender = r.sender_id === currentUserId;
        const partnerName = isSender ? r.recipient?.name : r.sender?.name;
        const myPaid = isSender ? r.sender_paid_amount || 0 : r.recipient_paid_amount || 0;
        const partnerPaid = isSender ? r.recipient_paid_amount || 0 : r.sender_paid_amount || 0;
        const total = r.entry_fee_total || 1200;
        const half = Math.ceil(total / 2);
        const isExpired =
          Boolean(r.expires_at) && new Date(r.expires_at!).getTime() < nowMs;
        const roleLabel = ROLE_LABELS[r.court_role || "FRONT_NET"] || r.court_role || "Net / Front";

        return (
          <div
            key={r.id}
            className="rounded-3xl bg-gradient-to-br from-[#13161f] to-[#090b10] border border-white/15 p-5 space-y-3.5 shadow-[0_16px_45px_rgba(0,0,0,0.45)]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs font-bold uppercase tracking-wider text-[#ffc300]">
                  {r.direction === "IN" ? "Incoming Invite" : "Sent Invite"} · {roleLabel}
                </span>
                <p className="text-lg font-bold text-white truncate mt-0.5">
                  {partnerName || "Player"}
                </p>
                <p className="text-sm text-[#c7dad9]/85 truncate">
                  {r.category}
                  {r.tournament ? ` · ${r.tournament.title}` : ""}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#6dff9c]/10 border border-[#6dff9c]/30 px-3 py-0.5 text-xs font-bold text-[#6dff9c]">
                  <Sparkles className="w-3.5 h-3.5" />
                  {r.compatibility_score}%
                </span>
                {r.status !== "DECLINED" &&
                  r.status !== "CANCELLED" &&
                  r.split_status !== "BOTH_PAID" && (
                    <CountdownBadge expiresAt={r.expires_at} />
                  )}
              </div>
            </div>

            {r.message && (
              <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-[#eef0f3] leading-relaxed">
                &ldquo;{r.message}&rdquo;
              </p>
            )}

            {r.status === "PENDING" && r.direction === "OUT" && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
                <span className="text-sm text-[#c7dad9]">
                  {isExpired ? (
                    "Invite expired — send a new one from Suggestions."
                  ) : (
                    <>
                      Waiting for <strong className="text-white">{partnerName || "partner"}</strong> to accept · Split-Pay opens next
                    </>
                  )}
                </span>
                {!isExpired && (
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => onCancel(r.id)}
                    className="shrink-0 rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-[#eef0f3] hover:border-[#ff5c7a]/60 hover:text-[#ff5c7a] transition cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            )}

            {r.status === "PENDING" && r.direction === "IN" && (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => onRespond(r.id, "DECLINED")}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 text-sm font-bold text-[#c7dad9] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Decline</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => onRespond(r.id, "ACCEPTED")}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#6dff9c] hover:bg-white text-[#06070a] text-sm font-bold cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Accept &amp; Split-Pay</span>
                </button>
              </div>
            )}

            {r.status === "ACCEPTED" && r.split_status !== "BOTH_PAID" && (
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between text-sm font-semibold text-[#c7dad9]">
                  <span>Your 50%: {myPaid > 0 ? `Paid ₹${myPaid}` : `Due ₹${half}`}</span>
                  <span>Partner: {partnerPaid > 0 ? `Paid ₹${partnerPaid}` : "Pending"}</span>
                </div>

                {isExpired && myPaid === 0 ? (
                  <p className="text-xs text-[#ffc300] font-semibold">
                    15-minute split-pay hold expired. Send a fresh invite to pair up.
                  </p>
                ) : myPaid === 0 ? (
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => onPayShare(r.id, "HALF")}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00] hover:brightness-110 text-[#06070a] text-xs font-bold cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Pay My 50% (₹{half})</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => onPayShare(r.id, "COVER_REMAINING")}
                      className="min-h-[38px] rounded-full bg-[#ffc300] hover:bg-white text-[#06070a] text-xs font-bold cursor-pointer px-2 transition-colors"
                    >
                      Cover Rest (₹{total - myPaid})
                    </button>
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => onRefundOrRematch(r.id, "REMATCH_CREDIT")}
                      className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-full border border-white/15 bg-white/[0.04] hover:border-[#ffc300] text-xs font-semibold text-[#eef0f3] cursor-pointer px-2 transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Wallet Credit</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => onRefundOrRematch(r.id, "INSTANT_REFUND")}
                      className="min-h-[38px] inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.04] hover:border-[#6dff9c] text-xs font-semibold text-[#eef0f3] cursor-pointer px-2 transition-colors"
                    >
                      Instant Refund
                    </button>
                  </div>
                )}
              </div>
            )}

            {r.split_status === "BOTH_PAID" && (
              <div className="flex items-center justify-between rounded-2xl bg-[#6dff9c]/10 border border-[#6dff9c]/30 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6dff9c]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Duo Locked &amp; Registered!</span>
                </span>
                {r.tournament && (
                  <Link
                    href={`/tournaments/${r.tournament.slug}`}
                    className="text-xs font-bold text-[#ffc300] hover:underline"
                  >
                    View Event →
                  </Link>
                )}
              </div>
            )}

            {(r.status === "DECLINED" || r.status === "CANCELLED") && (
              <span className="inline-block rounded-full bg-white/[0.06] px-3 py-1 text-xs font-semibold text-[#9aa0a9]">
                {r.split_status === "REFUNDED_CREDIT" ? "Refunded / Rematch Credit Issued" : r.status}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
