"use client";

import React, { useEffect, useState, use, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { TournamentCategory } from "@/types";
import { formatMoney } from "@/utils/formatters";
import { openRazorpayCheckout, getActiveRazorpayConfig } from "@/lib/razorpay";
import { backendApi, partnerFinderApi, pricingApi, walletApi, type PlayerPriceQuote } from "@/lib/api";
import { feeFor } from "@/lib/pricing";
import { useToast } from "@/components/ui/toast";
import { Wallet } from "lucide-react";
import {
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  RotateCcw,
  Users,
  Lock,
} from "lucide-react";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useAuth } from "@/hooks/useAuth";

function RegisterContent({ slug }: { slug: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const { user } = useAuth();

  const pairWithId = searchParams.get("pairWith");
  const queryPartnerName = searchParams.get("partnerName") || "";
  const queryPlayStyle = searchParams.get("playStyle") || "";
  const queryCategory = searchParams.get("category");

  const [category, setCategory] = useState<TournamentCategory>(
    queryCategory === "BLIND_DRAW_DOUBLES"
      ? "BLIND_DRAW_DOUBLES"
      : pairWithId
      ? "MEN_DOUBLES"
      : "MEN_DOUBLES"
  );

  const [byopMode, setByopMode] = useState<"HAVE_PARTNER" | "SEEKING_PARTNER">(
    pairWithId ? "HAVE_PARTNER" : "SEEKING_PARTNER"
  );

  const [partnerName, setPartnerName] = useState(queryPartnerName);
  const [partnerPhone, setPartnerPhone] = useState("");
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(pairWithId);
  const [selectedPlayStyle, setSelectedPlayStyle] = useState<string>(queryPlayStyle);
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [gatewayMode, setGatewayMode] = useState<"TEST" | "LIVE">("TEST");
  const [quote, setQuote] = useState<PlayerPriceQuote | null>(null);
  const [tournamentTitle, setTournamentTitle] = useState("Tournament");
  const [tournamentVenue, setTournamentVenue] = useState("");
  const [commercialMode, setCommercialMode] = useState("PUBLIC_CIRCUIT");
  const [liveCategories, setLiveCategories] = useState<Array<{ name: string; entry_fee: number }>>([]);
  const [selectedLiveName, setSelectedLiveName] = useState(queryCategory || "");

  useEffect(() => {
    walletApi.getMe().then((res) => {
      if (res.ok && res.data) setWalletBalance(res.data.balance);
    });
    getActiveRazorpayConfig().then((cfg) => setGatewayMode(cfg.mode));
    void backendApi.getTournament(slug).then((row) => {
      if (!row) return;
      setTournamentTitle(typeof row.title === "string" ? row.title : "Tournament");
      setTournamentVenue(
        [row.venue_name, row.address].filter((v) => typeof v === "string" && v).join(" · "),
      );
      setCommercialMode(typeof row.commercial_mode === "string" ? row.commercial_mode : "PUBLIC_CIRCUIT");
      const cats = Array.isArray(row.categories)
        ? (row.categories as Array<{ name?: string; entry_fee?: number }>)
            .filter((c) => c.name)
            .map((c) => ({ name: String(c.name), entry_fee: Number(c.entry_fee || 0) }))
        : [];
      setLiveCategories(cats);
      setSelectedLiveName((prev) => prev || queryCategory || cats[0]?.name || "");
    });
  }, [slug]);

  const [poolCandidates, setPoolCandidates] = useState<
    Array<{
      id: string;
      name: string;
      playStyle: string;
      rating: number;
      dominantHand: string;
      fit: number;
    }>
  >([]);

  useEffect(() => {
    if (!user) {
      setPoolCandidates([]);
      return;
    }
    const finderCategory =
      selectedLiveName || (category === "MIXED_DOUBLES" ? "Mixed Doubles" : "Men's Doubles");
    void partnerFinderApi.findMatches(undefined, finderCategory).then((res) => {
      const rows = Array.isArray(res?.matches)
        ? (res.matches as Array<Record<string, unknown>>)
        : [];
      setPoolCandidates(
        rows.slice(0, 5).map((row) => ({
          id: String(row.id ?? ""),
          name: String(row.name ?? "Player"),
          playStyle: String(row.playStyle || "Doubles"),
          rating: Number(row.rating ?? 1200),
          dominantHand: String(row.dominantHand || "RIGHT"),
          fit: Number(row.compatibilityScore ?? 0),
        })),
      );
    });
  }, [user, category, selectedLiveName]);

  const categoryOptions = [
    {
      value: "MEN_DOUBLES" as TournamentCategory,
      title: "Men's Doubles (BYOP)",
      sub: "Bring your own partner or pair up in pool",
      fee: 1200,
    },
    {
      value: "MIXED_DOUBLES" as TournamentCategory,
      title: "Mixed Doubles (BYOP)",
      sub: "Bring your own partner or pair up in pool",
      fee: 1200,
    },
    {
      value: "BLIND_DRAW_DOUBLES" as TournamentCategory,
      title: "Host Random Draw Doubles 🎯",
      sub: "Solo entry • Host draws random teams",
      fee: 1100,
    },
    {
      value: "MEN_SINGLES" as TournamentCategory,
      title: "Men's Singles",
      sub: "Individual knockout tournament",
      fee: 800,
    },
  ];

  const currentOption = categoryOptions.find((c) => c.value === category) || categoryOptions[0];
  const selectedLiveCategory =
    liveCategories.find((c) => c.name === selectedLiveName) || liveCategories[0];
  const categoryName = selectedLiveCategory?.name || currentOption.title;
  const liveIsBlind = /blind|random|wheel/i.test(categoryName);
  const liveIsDoubles = /double|mixed|byop/i.test(categoryName);
  const entryFee = quote?.total ?? (selectedLiveCategory?.entry_fee ?? currentOption.fee) + feeFor(selectedLiveCategory?.entry_fee ?? currentOption.fee);

  useEffect(() => {
    let cancelled = false;
    void pricingApi.quote({ slug, category: categoryName }).then((next) => {
      if (!cancelled && next) setQuote(next);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, categoryName]);

  const handleSelectPoolPartner = (cand: { id: string; name: string; playStyle: string }) => {
    setSelectedCandidateId(cand.id);
    setPartnerName(cand.name);
    setSelectedPlayStyle(cand.playStyle);
    setPartnerPhone("");
    setByopMode("HAVE_PARTNER");
  };

  const handleClearPartner = () => {
    setSelectedCandidateId(null);
    setPartnerName("");
    setSelectedPlayStyle("");
    setPartnerPhone("");
  };

  const finishRegistration = (registrationId?: string | null) => {
    if (category === "BLIND_DRAW_DOUBLES" || categoryName.toLowerCase().includes("blind") || categoryName.toLowerCase().includes("random")) {
      router.push(`/partner-draw/${registrationId || "confirmed"}`);
    } else {
      router.push(`/my-games?registered=true&partner=${encodeURIComponent(partnerName || "Seeking Partner")}`);
    }
  };

  const handlePayment = async () => {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/tournaments/${slug}/register`)}`);
      return;
    }
    if (commercialMode === "PRIVATE_ROOM") {
      setCheckoutError("This is a Private Room. Ask the host to add you.");
      return;
    }
    if (!quote) {
      setCheckoutError("Live price is still loading. Please wait a moment.");
      return;
    }
    setCheckoutError(null);
    setIsProcessing(true);
    try {
      await openRazorpayCheckout({
        amount: Math.round(entryFee * 100),
        currency: "INR",
        name: "Gelavu Tournaments",
        description: `Entry Fee for ${tournamentTitle}`,
        handler: async (response) => {
          const verified = await walletApi.verifyRazorpay({
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (!verified.ok || !verified.data?.verified) {
            setIsProcessing(false);
            const msg =
              verified.error ||
              "Payment verification failed. If money was deducted, contact Support Bot with your Payment ID.";
            setCheckoutError(msg);
            showToast(msg, "error");
            return;
          }
          const confirmed = await backendApi.confirmPlayerRegistration(slug, {
            category: categoryName,
            partnerName: partnerName || undefined,
            partnerPhone: partnerPhone || undefined,
            paymentMethod: "RAZORPAY",
            razorpayPaymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
            razorpaySignature: response.razorpay_signature,
          });
          setIsProcessing(false);
          if (!confirmed.ok || !confirmed.data?.registered) {
            const msg =
              confirmed.error ||
              "Payment succeeded, but the entry could not be confirmed. Contact support with your Payment ID.";
            setCheckoutError(msg);
            showToast(msg, "error");
            return;
          }
          showToast(
            confirmed.data.status === "WAITLISTED"
              ? "Payment received. You are on the waitlist."
              : "Payment verified. Entry confirmed.",
            "success",
          );
          finishRegistration(confirmed.data.registrationId);
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
            showToast("Payment cancelled — no money was deducted.", "info");
          },
        },
      });
    } catch (err) {
      setIsProcessing(false);
      const msg =
        err instanceof Error
          ? err.message
          : "Razorpay checkout could not open. Disable adblockers or try again.";
      setCheckoutError(msg);
      showToast(msg, "error");
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5F0] pb-20 text-gray-900">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link
            href={`/tournaments/${slug}`}
            className="flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Tournament</span>
          </Link>

          <GelavuLogo variant="light" size="md" href="/" />

          <div className="flex items-center gap-1.5 text-xs text-gray-500 font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Secure Entry</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-8">
        <div className="rounded-3xl border border-gray-200 bg-white p-6 sm:p-9 space-y-7 shadow-md">
          {/* Card Header */}
          <div className="border-b border-gray-100 pb-5">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-600 block">
              Official Registration
            </span>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-900">
              Tournament Entry
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              {tournamentTitle}{tournamentVenue ? ` · ${tournamentVenue}` : ""}
            </p>
          </div>

          {commercialMode === "PRIVATE_ROOM" && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
              This is a Private Room. Public checkout is closed. Ask the host to add you after the Room Pass is paid.
            </div>
          )}

          {/* 1. Category Selection */}
          <div className="space-y-3">
            <label className="text-xs font-black uppercase tracking-wider text-gray-400 block">
              1. Select Category
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(liveCategories.length
                ? liveCategories.map((opt) => ({
                    key: opt.name,
                    title: opt.name,
                    fee: opt.entry_fee,
                    sub: /blind|random|wheel/i.test(opt.name)
                      ? "Solo entry • Host draws random teams"
                      : /single/i.test(opt.name)
                        ? "Individual knockout tournament"
                        : "Bring your own partner or pair up in pool",
                  }))
                : categoryOptions.map((opt) => ({
                    key: opt.value,
                    title: opt.title,
                    fee: opt.fee,
                    sub: opt.sub,
                  }))
              ).map((opt) => {
                const isSelected = liveCategories.length
                  ? selectedLiveName === opt.key
                  : category === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      if (liveCategories.length) {
                        setSelectedLiveName(opt.key);
                        setCategory(
                          /blind|random|wheel/i.test(opt.key)
                            ? "BLIND_DRAW_DOUBLES"
                            : /mixed/i.test(opt.key)
                              ? "MIXED_DOUBLES"
                              : /single/i.test(opt.key)
                                ? "MEN_SINGLES"
                                : "MEN_DOUBLES",
                        );
                      } else {
                        setCategory(opt.key as TournamentCategory);
                      }
                    }}
                    className={`rounded-2xl p-4 text-left transition-all cursor-pointer border ${
                      isSelected
                        ? "border-coral bg-coral/10"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-bold text-gray-900">
                        {opt.title}
                      </span>
                      <span className="text-xs font-black text-gray-900">
                        {formatMoney(opt.fee)}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1 leading-snug">
                      {opt.sub}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Partner Configuration */}
          {(liveCategories.length ? liveIsDoubles && !liveIsBlind : category === "MEN_DOUBLES" || category === "MIXED_DOUBLES") && (
            <div className="rounded-2xl border border-gray-200 bg-[#F8F5EF] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-gray-700" />
                  2. BYOP Partner Arrangement
                </span>
                <span className="text-[11px] text-gray-500 font-medium">Bring partner or pair up</span>
              </div>

              {/* State A: Partner Already Selected */}
              {selectedCandidateId && partnerName ? (
                <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-xs">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block">
                          Paired Partner Selected
                        </span>
                        <h4 className="text-sm font-bold text-gray-900">{partnerName}</h4>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleClearPartner}
                      className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-black transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Change
                    </button>
                  </div>

                  {selectedPlayStyle && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                      <span className="rounded-lg bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        {selectedPlayStyle}
                      </span>
                      <Link
                        href={`/players/${selectedCandidateId}`}
                        target="_blank"
                        className="text-[11px] font-semibold text-gray-600 underline hover:text-black"
                      >
                        Inspect Full Profile ↗
                      </Link>
                    </div>
                  )}

                  <p className="text-[11px] text-gray-600 leading-relaxed pt-0.5">
                    You chose this partner. They still need to accept before the pair is locked for the draw.
                  </p>
                </div>
              ) : (
                /* State B: No partner selected yet - choose Bring or Find in Pool */
                <div className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setByopMode("HAVE_PARTNER")}
                      className={`rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${
                        byopMode === "HAVE_PARTNER"
                          ? "bg-black text-white shadow-xs"
                          : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      I Have a Partner
                    </button>
                    <button
                      type="button"
                      onClick={() => setByopMode("SEEKING_PARTNER")}
                      className={`rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${
                        byopMode === "SEEKING_PARTNER"
                          ? "bg-black text-white shadow-xs"
                          : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      Find in BYOP Pool ({poolCandidates.length})
                    </button>
                  </div>

                  {byopMode === "HAVE_PARTNER" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                          Partner Full Name
                        </label>
                        <Input
                          placeholder="e.g. Karthik Rao"
                          value={partnerName}
                          onChange={(e) => setPartnerName(e.target.value)}
                          className="bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                          Partner Mobile Number
                        </label>
                        <Input
                          placeholder="98765 43210"
                          value={partnerPhone}
                          onChange={(e) => setPartnerPhone(e.target.value)}
                          className="bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {byopMode === "SEEKING_PARTNER" && (
                    <div className="space-y-2.5 pt-1">
                      <p className="text-xs text-gray-600">
                        These are suggested career-matched partners. You choose one, then confirm with them before the draw.
                      </p>
                      {!user ? (
                        <Link href="/login" className="text-xs font-bold text-black underline">
                          Sign in to see suggested partners
                        </Link>
                      ) : poolCandidates.length === 0 ? (
                        <p className="text-xs text-gray-500">
                          No career-matched partners in your band yet. Invite a partner you know, or wait for more rated players.
                        </p>
                      ) : (
                      <div className="space-y-2">
                        {poolCandidates.map((cand) => (
                          <div
                            key={cand.id}
                            className="rounded-xl border border-gray-200 bg-white p-3 flex items-center justify-between gap-3 hover:border-gray-400 transition"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-gray-900">{cand.name}</span>
                                <span className="rounded-md bg-emerald-50 text-[10px] font-semibold text-emerald-700 px-1.5 py-0.5">
                                  {cand.playStyle}
                                </span>
                              </div>
                              <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                {cand.fit}% fit • Rating: {cand.rating} • {cand.dominantHand}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSelectPoolPartner(cand)}
                              className="rounded-lg bg-black text-white px-3 py-1.5 text-xs font-bold shrink-0 hover:bg-gray-800 transition cursor-pointer"
                            >
                              Choose
                            </button>
                          </div>
                        ))}
                      </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Host Random Draw Notice */}
          {(liveCategories.length ? liveIsBlind : category === "BLIND_DRAW_DOUBLES") && (
            <div className="rounded-2xl border border-coral/30 bg-coral/10/80 p-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-coral" />
                <h3 className="text-xs font-black uppercase tracking-wider text-navy">
                  Host Random Team Draw (Solo Entry)
                </h3>
              </div>
              <p className="text-xs text-navy/90 leading-relaxed">
                You are registering as a <strong>solo participant</strong>. No partner is required at checkout.
              </p>
              <p className="text-xs text-navy/80 leading-relaxed">
                When registrations close, the <strong>Tournament Host</strong> will spin the official Picker Wheel to pair solo players into balanced teams for the knockout draw.
              </p>
            </div>
          )}

          {/* 3. Fee Breakdown */}
          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 space-y-2 text-xs text-gray-600 font-medium">
            {quote?.offer && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-coral/10 px-3 py-2">
                <span className="rounded-full bg-coral px-2 py-0.5 text-[10px] font-black uppercase text-navy">
                  {quote.offer.badgeLabel}
                </span>
                <span className="text-[11px] font-bold text-navy">
                  Offer period till {new Date(quote.offer.endsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Entry Fee ({currentOption.title}):</span>
              <span className="font-bold text-gray-900">{formatMoney(quote?.entryFee ?? currentOption.fee)}</span>
            </div>
            <div className="flex justify-between">
              <span>Gelavu convenience fee:</span>
              <span className="font-bold text-gray-900">{formatMoney(quote?.platformFee ?? feeFor(quote?.entryFee ?? currentOption.fee))}</span>
            </div>
            {quote && quote.discount > 0 && (
              <div className="flex justify-between">
                <span>Offer savings:</span>
                <span className="font-bold text-emerald-700">-{formatMoney(quote.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Court Surcharge & Shuttles:</span>
              <span className="font-bold text-emerald-700">INCLUDED</span>
            </div>
            <div className="pt-2 border-t border-gray-200 flex justify-between text-sm font-black text-gray-900">
              <span>Total Payable:</span>
              <span className="text-base text-gray-900 font-mono">{formatMoney(entryFee)}</span>
            </div>
          </div>

          {/* CTA Payment */}
          <div className="space-y-3 pt-1">
            {checkoutError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                {checkoutError}
              </div>
            )}

            {walletBalance >= entryFee && (
              <button
                type="button"
                onClick={async () => {
                  setCheckoutError(null);
                  setIsProcessing(true);
                  if (!user) {
                    setIsProcessing(false);
                    router.push(`/login?next=${encodeURIComponent(`/tournaments/${slug}/register`)}`);
                    return;
                  }
                  const res = await walletApi.payEntry({
                    amount: entryFee,
                    tournamentSlug: slug,
                    category: categoryName,
                    partnerName: partnerName || undefined,
                    partnerPhone: partnerPhone || undefined,
                    idempotencyKey: `WALLET-${slug}-${categoryName}-${Math.floor(Date.now() / 15000)}`,
                  });
                  setIsProcessing(false);
                  if (!res.ok || !res.data?.debited) {
                    const msg = res.error || "Could not complete Wallet payment.";
                    setCheckoutError(msg);
                    showToast(msg, "error");
                    return;
                  }
                  setWalletBalance(res.data.balance);
                  showToast("Paid via Gelavu Wallet. Entry confirmed.", "success");
                  finishRegistration(res.data.registrationId);
                }}
                disabled={isProcessing}
                className="w-full rounded-2xl bg-[#087A58] hover:bg-emerald-700 text-white py-3.5 px-6 text-sm font-black flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-60"
              >
                <Wallet className="w-4 h-4 text-[#3BF0B0]" />
                <span>
                  Pay {formatMoney(entryFee)} via Gelavu Wallet (0% Fee · Bal: ₹{walletBalance.toLocaleString("en-IN")})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePayment}
              disabled={isProcessing}
              className="w-full rounded-2xl bg-coral hover:bg-[#f05648] text-white py-4 px-6 text-sm font-black flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              <Lock className="w-4 h-4 text-[#D4FF00]" />
              <span>
                {isProcessing ? "Opening Razorpay..." : `Pay ${formatMoney(entryFee)} via Razorpay (${gatewayMode === "LIVE" ? "Live UPI / Card" : "Test / Demo"})`}
              </span>
            </button>

            <p className="text-center text-[11px] text-gray-500 font-medium flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              100% Secure Payment • Razorpay India ({gatewayMode === "LIVE" ? "LIVE" : "TEST MODE"})
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function TournamentRegisterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F5F0] flex items-center justify-center text-xs font-bold text-gray-500">
          Loading checkout...
        </div>
      }
    >
      <RegisterContent slug={slug} />
    </Suspense>
  );
}
