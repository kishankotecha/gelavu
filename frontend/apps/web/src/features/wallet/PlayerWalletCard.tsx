"use client";

import React, { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import { walletApi, type WalletMeResponse } from "@/lib/api";

export function PlayerWalletCard() {
  const [wallet, setWallet] = useState<WalletMeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    walletApi.getMe().then((res) => {
      if (!active) return;
      if (res.ok && res.data) setWallet(res.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const balance = wallet?.balance ?? 0;
  const txs = wallet?.transactions ?? [];

  return (
    <section className="rounded-[24px] border border-[#E8E2D8] bg-white p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#0A0A0A] text-[#3BF0B0]">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Gelavu Wallet · 0% Fee Re-Entry
            </p>
            <p className="text-2xl font-black text-slate-900 tabular-nums">
              {loading ? "—" : `₹${balance.toLocaleString("en-IN")}`}
            </p>
          </div>
        </div>

        <span className="rounded-full bg-[#E9FFF7] border border-[#3BF0B0]/50 px-3 py-1 text-[11px] font-extrabold text-[#087A58]">
          Instant Refund Credits
        </span>
      </div>

      <p className="text-xs text-slate-600 leading-relaxed">
        Partner cancellations and rainout refunds land here instantly. Use your Wallet balance for 1-tap tournament re-entry with zero Razorpay convenience fee.
      </p>

      {txs.length > 0 && (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-[#FAF8F4]">
          {txs.slice(0, 4).map((tx) => {
            const isCredit = tx.type === "REFUND_CREDIT" || tx.type === "BOSS_CREDIT";
            return (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isCredit ? (
                    <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#FF5A47] shrink-0" />
                  )}
                  <span className="truncate font-bold text-slate-800">
                    {tx.description}
                  </span>
                </div>
                <span
                  className={`shrink-0 font-black tabular-nums ${
                    isCredit ? "text-emerald-700" : "text-slate-900"
                  }`}
                >
                  {isCredit ? "+" : "-"}₹{tx.amount.toLocaleString("en-IN")}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
