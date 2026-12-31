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
    <section className="rounded-3xl border border-white/15 bg-gradient-to-br from-[#131726] to-[#090b10] p-5 sm:p-6 shadow-[0_20px_55px_rgba(0,0,0,0.45)] space-y-4 text-[#eef0f3]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#6dff9c]/15 border border-[#6dff9c]/30 text-[#6dff9c] shrink-0">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#9aa0a9]">
              Gelavu Wallet · 0% Fee Re-Entry
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums mt-0.5">
              {loading ? "—" : `₹${balance.toLocaleString("en-IN")}`}
            </p>
          </div>
        </div>

        <span className="rounded-full bg-[#6dff9c]/15 border border-[#6dff9c]/35 px-3.5 py-1 text-xs font-bold text-[#6dff9c]">
          Instant Refund Credits
        </span>
      </div>

      <p className="text-sm text-[#c7dad9] leading-relaxed">
        Partner cancellations and rainout refunds land here instantly. Use your Wallet balance for 1-tap tournament re-entry with zero Razorpay convenience fee.
      </p>

      {txs.length > 0 && (
        <div className="divide-y divide-white/10 rounded-2xl border border-white/12 bg-[#06070a]">
          {txs.slice(0, 4).map((tx) => {
            const isCredit = tx.type === "REFUND_CREDIT" || tx.type === "BOSS_CREDIT";
            return (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isCredit ? (
                    <ArrowDownLeft className="h-4 w-4 text-[#6dff9c] shrink-0" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4 text-[#ff5c7a] shrink-0" />
                  )}
                  <span className="truncate font-semibold text-[#eef0f3]">
                    {tx.description}
                  </span>
                </div>
                <span
                  className={`shrink-0 font-bold tabular-nums ${
                    isCredit ? "text-[#6dff9c]" : "text-white"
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
