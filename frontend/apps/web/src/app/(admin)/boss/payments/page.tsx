"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import {
  bossApi,
  type BossPaymentsData,
  type BossSettlementItem,
  type BossWalletsOverview,
} from "@/lib/api";
import { getActiveRazorpayConfig } from "@/lib/razorpay";
import { useToast } from "@/components/ui/toast";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { AdminPageShell } from "@/components/layout/DashboardTypography";
import { BossCommandHeader } from "@/features/admin/BossCommandHeader";

function formatInr(val: number) {
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

const STAGE_BADGE: Record<
  BossSettlementItem["stage"],
  { label: string; cls: string }
> = {
  READY_TO_SETTLE: {
    label: "Ready to Settle",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  COLLECTING: {
    label: "Collecting in Escrow",
    cls: "bg-sky-50 text-sky-700 border-sky-200",
  },
  KYC_BLOCKED: {
    label: "KYC Blocked",
    cls: "bg-rose-50 text-rose-700 border-rose-200",
  },
  SETTLED: {
    label: "Fully Settled",
    cls: "bg-[#F4F4F5] text-[#6B6B70] border-[#E4E4E7]",
  },
};

export default function AdminPaymentsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<BossPaymentsData | null>(null);
  const [walletsData, setWalletsData] = useState<BossWalletsOverview | null>(null);
  const [gatewayMode, setGatewayMode] = useState<"TEST" | "LIVE">("TEST");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"PIPELINE" | "PAYMENTS" | "PAYOUTS" | "WALLETS">("PIPELINE");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [activeSettle, setActiveSettle] = useState<BossSettlementItem | null>(null);
  const [settleAmount, setSettleAmount] = useState("");
  const [settleRef, setSettleRef] = useState("");
  const [settleError, setSettleError] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    const [res, wRes, cfg] = await Promise.all([
      bossApi.listPayments(),
      bossApi.getWallets(),
      getActiveRazorpayConfig(),
    ]);
    if (res) setData(res);
    if (wRes.ok && wRes.data) setWalletsData(wRes.data);
    setGatewayMode(cfg.mode);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const openSettleModal = (s: BossSettlementItem) => {
    setActiveSettle(s);
    setSettleAmount(String(s.remainingToSettle));
    setSettleRef("");
    setSettleError(null);
  };

  const parsedAmount = Number(settleAmount);
  const amountInvalid =
    !activeSettle ||
    !Number.isFinite(parsedAmount) ||
    parsedAmount <= 0 ||
    parsedAmount > activeSettle.remainingToSettle;
  const refInvalid = settleRef.trim().length < 4;

  const handleConfirmSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSettle) return;

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setSettleError("Enter a valid settlement amount greater than ₹0.");
      return;
    }
    if (parsedAmount > activeSettle.remainingToSettle) {
      setSettleError(
        `Cannot send ${formatInr(parsedAmount)} — exceeds remaining payable balance of ${formatInr(activeSettle.remainingToSettle)}.`
      );
      return;
    }
    if (refInvalid) {
      setSettleError("Enter a valid UTR / Bank Reference ID (at least 4 characters).");
      return;
    }

    setSettleError(null);
    setBusyId(activeSettle.tournamentId);
    const res = await bossApi.settleTournamentEscrow(activeSettle.tournamentId, {
      amount: parsedAmount,
      referenceId: settleRef.trim(),
    });
    setBusyId(null);

    if (!res.ok) {
      const msg = res.error || "Settlement blocked by server validation.";
      setSettleError(msg);
      showToast(msg, "error");
      return;
    }

    showToast(
      `Settled ${formatInr(parsedAmount)} to ${activeSettle.hostName} (UTR: ${settleRef.trim()})`,
      "success"
    );
    setActiveSettle(null);
    await loadPayments();
  };

  const settlements = data?.settlements ?? [];
  const payments = data?.payments ?? [];
  const payouts = data?.payouts ?? [];

  return (
    <AdminPageShell>
      <BossCommandHeader
        eyebrow="Razorpay Treasury & Escrow"
        title="Escrow & Settlements"
        subtitle="Track collected Razorpay funds, platform fee deductions, and settle remaining host balances with strict over-payout guards."
        icon={<CreditCard className="h-5 w-5" />}
        metrics={[
          { label: "Gross Collected", value: formatInr(data?.summary.grossCollected ?? 0) },
          { label: "Pending Escrow", value: formatInr(data?.summary.escrowHeld ?? 0), accent: "coral" },
          { label: "Platform Fees", value: formatInr(data?.summary.platformFees ?? 0), accent: "mint" },
        ]}
        actions={
          <span
            className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-black uppercase tracking-wider ${
              gatewayMode === "LIVE"
                ? "border-[#3BF0B0]/40 bg-[#3BF0B0]/15 text-[#3BF0B0]"
                : "border-amber-400/40 bg-amber-400/15 text-amber-300"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                gatewayMode === "LIVE" ? "bg-[#3BF0B0]" : "bg-amber-400"
              }`}
            />
            Razorpay: {gatewayMode === "LIVE" ? "LIVE" : "TEST / DEMO"}
          </span>
        }
        onRefresh={() => void loadPayments()}
        refreshing={loading}
      />

      {/* 4-Step Money Flow Pipeline */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            step: "1 · Collected (Razorpay)",
            value: formatInr(data?.summary.grossCollected ?? 0),
            sub: "Total paid by players",
            tip: "Gross entry fees and room pass payments captured via Razorpay before platform fee deduction.",
            cls: "text-[#0A0A0A]",
          },
          {
            step: "2 · Gelavu Fee",
            value: formatInr(data?.summary.platformFees ?? 0),
            sub: "Platform commission",
            tip: "Gelavu's platform fee retained from each paid registration or room pass.",
            cls: "text-sky-600",
          },
          {
            step: "3 · Escrow Remaining",
            value: formatInr(data?.summary.escrowHeld ?? 0),
            sub: "Pending to settle hosts",
            tip: "Net balance held in escrow that is owed to hosts. Settlement is blocked from exceeding this balance.",
            cls: "text-[#FF5A47]",
          },
          {
            step: "4 · Settled to Hosts",
            value: formatInr(data?.summary.payoutsReleased ?? 0),
            sub: "Paid out with UTR",
            tip: "Total amount already transferred to hosts with recorded UTR / bank reference numbers.",
            cls: "text-emerald-600",
          },
        ].map((s) => (
          <div key={s.step} className="rounded-[20px] border-2 border-[#E4E4E7] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6B70] inline-flex items-center gap-1">
              <span>{s.step}</span>
              <InfoTooltip title={s.step} text={s.tip} />
            </p>
            <p className={`mt-1.5 text-xl font-black tabular-nums ${s.cls}`}>{s.value}</p>
            <p className="mt-0.5 text-[11px] text-[#6B6B70]">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("PIPELINE")}
          className={`rounded-full border-2 px-4 py-2 text-xs font-bold cursor-pointer ${
            tab === "PIPELINE"
              ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
              : "border-[#E4E4E7] bg-white text-[#0A0A0A]"
          }`}
        >
          Settlement Pipeline ({settlements.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("PAYMENTS")}
          className={`rounded-full border-2 px-4 py-2 text-xs font-bold cursor-pointer ${
            tab === "PAYMENTS"
              ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
              : "border-[#E4E4E7] bg-white text-[#0A0A0A]"
          }`}
        >
          Razorpay Collections ({payments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("PAYOUTS")}
          className={`rounded-full border-2 px-4 py-2 text-xs font-bold cursor-pointer ${
            tab === "PAYOUTS"
              ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
              : "border-[#E4E4E7] bg-white text-[#0A0A0A]"
          }`}
        >
          Settlement History ({payouts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("WALLETS")}
          className={`inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-xs font-bold cursor-pointer ${
            tab === "WALLETS"
              ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
              : "border-[#E4E4E7] bg-white text-[#0A0A0A]"
          }`}
        >
          <Wallet className="h-3.5 w-3.5 text-[#FF5A47]" />
          Gelavu Wallets ({walletsData?.summary.activeWallets ?? 0})
        </button>
      </div>

      {/* Tab 1: Per-Tournament Settlement Pipeline */}
      {tab === "PIPELINE" && (
        <div className="space-y-3">
          {loading ? (
            <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-8 text-center text-xs text-[#6B6B70]">
              Calculating tournament escrow balances...
            </div>
          ) : settlements.length === 0 ? (
            <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-8 text-center text-xs text-[#6B6B70]">
              No tournament Razorpay collections to settle yet.
            </div>
          ) : (
            settlements.map((s) => {
              const badge = STAGE_BADGE[s.stage];
              const canSettle =
                s.remainingToSettle > 0 && s.hostKycStatus === "VERIFIED";
              return (
                <div
                  key={s.tournamentId}
                  className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-black text-[#0A0A0A]">{s.tournamentTitle}</h3>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6B6B70]">
                        Host: <strong className="text-[#0A0A0A]">{s.hostName}</strong> · KYC:{" "}
                        <span
                          className={
                            s.hostKycStatus === "VERIFIED"
                              ? "font-bold text-emerald-600"
                              : "font-bold text-rose-600"
                          }
                        >
                          {s.hostKycStatus}
                        </span>{" "}
                        · Event: {s.tournamentStatus} · {s.paymentsCount} payments
                      </p>
                    </div>

                    <div className="shrink-0">
                      {s.remainingToSettle <= 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Settled
                        </span>
                      ) : !canSettle ? (
                        <Link
                          href="/boss/hosts"
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <Lock className="h-3.5 w-3.5" /> Verify Host KYC First
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openSettleModal(s)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-500 px-4 text-xs font-extrabold text-white hover:bg-emerald-600 cursor-pointer"
                        >
                          <span>Settle {formatInr(s.remainingToSettle)}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Pipeline breakdown */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <div className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
                      <p className="text-[10px] font-semibold text-[#6B6B70]">Collected</p>
                      <p className="mt-0.5 text-sm font-black text-[#0A0A0A]">
                        {formatInr(s.grossCollected)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
                      <p className="text-[10px] font-semibold text-[#6B6B70]">Platform Fee</p>
                      <p className="mt-0.5 text-sm font-black text-sky-600">
                        − {formatInr(s.platformFeeTotal)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
                      <p className="text-[10px] font-semibold text-[#6B6B70]">Host Payable</p>
                      <p className="mt-0.5 text-sm font-black text-[#0A0A0A]">
                        {formatInr(s.netPayableToHost)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
                      <p className="text-[10px] font-semibold text-[#6B6B70]">Already Settled</p>
                      <p className="mt-0.5 text-sm font-black text-emerald-600">
                        {formatInr(s.alreadySettled)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#FF5A47]/30 bg-[#FFF7F5] p-3 col-span-2 sm:col-span-1">
                      <p className="text-[10px] font-bold text-[#FF5A47]">Remaining to Settle</p>
                      <p className="mt-0.5 text-sm font-black text-[#0A0A0A]">
                        {formatInr(s.remainingToSettle)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Razorpay Collections */}
      {tab === "PAYMENTS" && (
        <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-[24px] border-2 border-[#E4E4E7] bg-white">
          {loading ? (
            <div className="p-8 text-center text-xs text-[#6B6B70]">Loading payments...</div>
          ) : payments.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B6B70]">
              No Razorpay transactions recorded yet.
            </div>
          ) : (
            payments.map((p) => (
              <div
                key={p.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0A0A0A]">
                    {p.payerName} · <span className="text-[#FF5A47]">{formatInr(p.amount)}</span>
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#6B6B70]">
                    {p.tournamentTitle} · {p.gateway} ({p.share}) · Order {p.orderId}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-[#6B6B70]">
                    Fee {formatInr(p.platformFee)} · Host {formatInr(p.hostShare)}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      p.status === "SUCCESS"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : p.status === "FAILED"
                        ? "bg-rose-50 border-rose-200 text-rose-700"
                        : "bg-amber-50 border-amber-200 text-amber-700"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Settlement History */}
      {tab === "PAYOUTS" && (
        <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-[24px] border-2 border-[#E4E4E7] bg-white">
          {loading ? (
            <div className="p-8 text-center text-xs text-[#6B6B70]">Loading payouts...</div>
          ) : payouts.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B6B70]">
              No host settlements processed yet.
            </div>
          ) : (
            payouts.map((po) => (
              <div
                key={po.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0A0A0A]">
                    {po.hostName} · {formatInr(po.netAmount)}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#6B6B70]">
                    {po.tournamentTitle} · Gross {formatInr(po.grossAmount)} − Fee{" "}
                    {formatInr(po.platformFeeTotal)}
                    {po.referenceId ? ` · UTR ${po.referenceId}` : ""}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[10px] font-bold text-emerald-700 shrink-0">
                  {po.status}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Gelavu Wallet Treasury */}
      {tab === "WALLETS" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border-2 border-[#E4E4E7] bg-white p-4">
              <p className="text-xs font-black uppercase tracking-wider text-[#6B6B70]">
                Total Wallet Float
              </p>
              <p className="cb-flapfont text-3xl font-black text-[#0A0A0A] mt-1">
                {formatInr(walletsData?.summary.totalFloat ?? 0)}
              </p>
              <p className="text-xs text-[#6B6B70] mt-1">
                Held for instant 0%-fee re-entries
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#E4E4E7] bg-white p-4">
              <p className="text-xs font-black uppercase tracking-wider text-[#087A58]">
                Refunds Credited
              </p>
              <p className="cb-flapfont text-3xl font-black text-[#087A58] mt-1">
                {formatInr(walletsData?.summary.totalRefundedToWallets ?? 0)}
              </p>
              <p className="text-xs text-[#6B6B70] mt-1">
                Instant partner/rainout refunds
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#E4E4E7] bg-white p-4">
              <p className="text-xs font-black uppercase tracking-wider text-[#FF5A47]">
                Re-Entered via Wallet
              </p>
              <p className="cb-flapfont text-3xl font-black text-[#FF5A47] mt-1">
                {formatInr(walletsData?.summary.totalSpentViaWallets ?? 0)}
              </p>
              <p className="text-xs text-[#6B6B70] mt-1">
                Zero gateway fee retention
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-[24px] border-2 border-[#E4E4E7] bg-white">
            {(walletsData?.wallets ?? []).length === 0 ? (
              <div className="p-8 text-center text-xs text-[#6B6B70]">
                No player wallet credits or transactions yet.
              </div>
            ) : (
              (walletsData?.wallets ?? []).map((w) => (
                <div
                  key={w.userId}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <p className="text-sm font-black text-[#0A0A0A]">{w.name}</p>
                    <p className="text-xs text-[#6B6B70]">
                      {w.email} · Credited {formatInr(w.credited)} · Spent {formatInr(w.spent)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-base font-black text-[#0A0A0A] tabular-nums">
                      {formatInr(w.balance)}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await bossApi.adjustWallet(w.userId, {
                          action: "CREDIT",
                          amount: 250,
                          reason: "Boss Goodwill / Rainout Credit",
                        });
                        if (res.ok && res.data?.credited) {
                          showToast(`Credited ₹250 to ${w.name}`, "success");
                          await loadPayments();
                        }
                      }}
                      className="rounded-xl bg-[#0A0A0A] hover:bg-zinc-800 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                    >
                      + ₹250 Credit
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Strict Settlement Confirmation Modal */}
      {activeSettle && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
          onClick={() => setActiveSettle(null)}
        >
          <form
            onSubmit={handleConfirmSettle}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border-2 border-[#E4E4E7] bg-white p-6 space-y-4 shadow-2xl"
          >
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                Settle Host Escrow
              </p>
              <h3 className="mt-1 text-lg font-black text-[#0A0A0A]">
                {activeSettle.tournamentTitle}
              </h3>
              <p className="text-xs text-[#6B6B70]">
                Paying <strong className="text-[#0A0A0A]">{activeSettle.hostName}</strong> · Max
                allowed:{" "}
                <strong className="text-emerald-600">
                  {formatInr(activeSettle.remainingToSettle)}
                </strong>
              </p>
            </div>

            <label className="block space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B6B70]">
                Settlement Amount (₹)
              </span>
              <input
                type="number"
                step="0.01"
                value={settleAmount}
                onChange={(e) => {
                  setSettleAmount(e.target.value);
                  setSettleError(null);
                }}
                className="h-11 w-full rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3.5 text-sm font-bold text-[#0A0A0A] focus:border-[#0A0A0A] focus:bg-white focus:outline-none"
              />
              {parsedAmount > activeSettle.remainingToSettle && (
                <p className="flex items-center gap-1 text-[11px] font-bold text-rose-600">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Cannot exceed remaining payable balance of{" "}
                  {formatInr(activeSettle.remainingToSettle)}
                </p>
              )}
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B6B70]">
                Bank UTR / Razorpay Payout Reference
              </span>
              <input
                type="text"
                value={settleRef}
                onChange={(e) => {
                  setSettleRef(e.target.value);
                  setSettleError(null);
                }}
                placeholder="e.g. UTR4092817365"
                className="h-11 w-full rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3.5 font-mono text-sm font-bold text-[#0A0A0A] placeholder:text-[#6B6B70]/50 focus:border-[#0A0A0A] focus:bg-white focus:outline-none"
              />
            </label>

            {settleError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{settleError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setActiveSettle(null)}
                className="h-11 rounded-xl border-2 border-[#E4E4E7] text-xs font-bold text-[#6B6B70] hover:bg-[#F4F4F5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  busyId === activeSettle.tournamentId || amountInvalid || refInvalid
                }
                className="h-11 rounded-xl bg-emerald-500 text-xs font-extrabold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                {busyId === activeSettle.tournamentId
                  ? "Settling..."
                  : `Confirm ${Number.isFinite(parsedAmount) && parsedAmount > 0 ? formatInr(parsedAmount) : ""}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminPageShell>
  );
}
