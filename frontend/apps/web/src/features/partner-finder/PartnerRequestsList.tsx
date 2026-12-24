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

function CountdownBadge({ expiresAt }: { expiresAt?: string | null }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!expiresAt) return null;
  const diff = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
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
  onPayShare,
  onRefundOrRematch,
}: {
  currentUserId: string;
  incoming: PartnerRequestRow[];
  outgoing: PartnerRequestRow[];
  busyId: string | null;
  onRespond: (id: string, action: "ACCEPTED" | "DECLINED") => void;
  onPayShare: (id: string, mode: "HALF" | "COVER_REMAINING") => void;
  onRefundOrRematch: (id: string, choice: "REMATCH_CREDIT" | "INSTANT_REFUND") => void;
}) {
  const all = [
    ...incoming.map((r) => ({ ...r, direction: "IN" as const })),
    ...outgoing.map((r) => ({ ...r, direction: "OUT" as const })),
  ].sort((a, b) => (a.status === "ACCEPTED" ? -1 : 1) - (b.status === "ACCEPTED" ? -1 : 1));

  if (all.length === 0) {
    return (
      <div className="rounded-3xl bg-white border border-[#E8E2D8] p-8 text-center text-xs text-slate-500">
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

        return (
          <div
            key={r.id}
            className="rounded-3xl bg-white border border-[#E8E2D8] p-4 sm:p-5 space-y-3 shadow-2xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-coral">
                  {r.direction === "IN" ? "Incoming Challenge" : "Sent Challenge"} • {r.court_role || "FRONT_NET"}
                </span>
                <p className="text-sm font-black text-slate-900 truncate mt-0.5">
                  {partnerName || "Player"}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {r.category}
                  {r.tournament ? ` • ${r.tournament.title}` : ""}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-black text-emerald-700">
                  <Sparkles className="w-3 h-3" />
                  {r.compatibility_score}%
                </span>
                {r.status !== "DECLINED" && r.split_status !== "BOTH_PAID" && (
                  <CountdownBadge expiresAt={r.expires_at} />
                )}
              </div>
            </div>

            {r.status === "PENDING" && r.direction === "IN" && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => onRespond(r.id, "DECLINED")}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Decline</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => onRespond(r.id, "ACCEPTED")}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Accept &amp; Split-Pay</span>
                </button>
              </div>
            )}

            {r.status === "ACCEPTED" && r.split_status !== "BOTH_PAID" && (
              <div className="rounded-2xl bg-[#FAF8F4] border border-[#E8E2D8] p-3 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                  <span>Your 50%: {myPaid > 0 ? `Paid ₹${myPaid}` : `Due ₹${half}`}</span>
                  <span>Partner: {partnerPaid > 0 ? `Paid ₹${partnerPaid}` : "Pending"}</span>
                </div>

                {myPaid === 0 ? (
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => onPayShare(r.id, "HALF")}
                    className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-coral hover:bg-[#f05648] text-white text-xs font-extrabold cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Pay My 50% (₹{half})</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => onPayShare(r.id, "COVER_REMAINING")}
                      className="min-h-[38px] rounded-full bg-slate-900 text-white text-[11px] font-bold cursor-pointer px-2"
                    >
                      Cover Rest (₹{total - myPaid})
                    </button>
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => onRefundOrRematch(r.id, "REMATCH_CREDIT")}
                      className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-full border border-slate-300 bg-white text-[11px] font-bold text-slate-700 cursor-pointer px-2"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Rematch / Refund</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {r.split_status === "BOTH_PAID" && (
              <div className="flex items-center justify-between rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Duo Locked &amp; Registered!</span>
                </span>
                {r.tournament && (
                  <Link
                    href={`/tournaments/${r.tournament.slug}`}
                    className="text-xs font-extrabold text-coral hover:underline"
                  >
                    View Event →
                  </Link>
                )}
              </div>
            )}

            {(r.status === "DECLINED" || r.status === "CANCELLED") && (
              <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-500">
                {r.split_status === "REFUNDED_CREDIT" ? "Refunded / Rematch Credit Issued" : r.status}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
