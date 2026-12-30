"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  ImagePlus,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { backendApi, pricingApi, profileApi, walletApi, type HostPlanQuote } from "@/lib/api";
import { HOST_PLANS, type HostPlanCode } from "@/features/host/hostPlans";
import { useAuthStore } from "@/store/auth-store";
import { openRazorpayCheckout } from "@/lib/razorpay";
import { useToast } from "@/components/ui/toast";
import {
  DashboardEyebrow,
  DashboardLead,
  DashboardTitle,
  HostPageShell,
} from "@/components/layout/DashboardTypography";

function compressKycImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const maxDim = 1000;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function HostVerifyContent() {
  const { showToast } = useToast();
  const { user, updateUser } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const planFromUrl = searchParams.get("plan") as HostPlanCode | null;
  const nextUrl = searchParams.get("next");
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [kycStatus, setKycStatus] = useState<string>("PENDING");
  const [paymentInfo, setPaymentInfo] = useState<{
    amount?: number;
    paymentId?: string;
    paidAt?: string;
    planCode?: HostPlanCode;
    planName?: string;
    maxTournaments?: number;
    tournamentsUsed?: number;
    expiresAt?: string;
  } | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<HostPlanCode>(
    planFromUrl && HOST_PLANS.some((p) => p.code === planFromUrl) ? planFromUrl : "MONTHLY_PRO"
  );
  const [showUpgradePlans, setShowUpgradePlans] = useState(Boolean(planFromUrl));

  useEffect(() => {
    if (planFromUrl && HOST_PLANS.some((p) => p.code === planFromUrl)) {
      setSelectedPlan(planFromUrl);
      setShowUpgradePlans(true);
    }
  }, [planFromUrl]);

  const [orgName, setOrgName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CARD" | "NETBANKING">("UPI");
  const [paying, setPaying] = useState(false);
  const [studioQuote, setStudioQuote] = useState<HostPlanQuote | null>(null);

  const [pan, setPan] = useState("");
  const [gstin, setGstin] = useState("");
  const [account, setAccount] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [beneficiaryName, setBeneficiaryName] = useState("");
  const [cityName, setCityName] = useState("");
  const [citySuggestions, setCitySuggestions] = useState<string[]>([]);
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [panDocImage, setPanDocImage] = useState("");
  const [bankDocImage, setBankDocImage] = useState("");
  const [savingKyc, setSavingKyc] = useState(false);
  const [kycSubmitted, setKycSubmitted] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    const [me, cityList] = await Promise.all([profileApi.getMe(), profileApi.listCities()]);
    if (me) {
      const hp = (me.host_profile ?? null) as {
        organization_name?: string;
        contact_phone?: string;
        city_id?: string;
        pan_number?: string;
        gstin?: string;
        bank_ifsc?: string;
        bank_beneficiary_name?: string;
        kyc_status?: string;
        is_verified?: boolean;
        kyc_documents?: {
          panDocImage?: string;
          bankDocImage?: string;
          activationPayment?: {
            paid?: boolean;
            amount?: number;
            paymentId?: string;
            paidAt?: string;
            planCode?: HostPlanCode;
            planName?: string;
            maxTournaments?: number;
            tournamentsUsed?: number;
            expiresAt?: string;
          };
        } | null;
      } | null;

      setOrgName(hp?.organization_name || (typeof me.name === "string" ? `${me.name} Club` : ""));
      setContactPhone(hp?.contact_phone || (typeof me.phone === "string" ? me.phone : ""));
      setPan(hp?.pan_number || "");
      setGstin(hp?.gstin || "");
      setIfsc(hp?.bank_ifsc || "");
      setBeneficiaryName(
        hp?.bank_beneficiary_name || (typeof me.name === "string" ? me.name : "")
      );
      if (hp?.city_id && Array.isArray(cityList)) {
        const matched = cityList.find((c) => c.id === hp.city_id);
        if (matched) setCityName(matched.name);
      }
      setKycStatus(hp?.kyc_status || "PENDING");
      setPanDocImage(hp?.kyc_documents?.panDocImage || "");
      setBankDocImage(hp?.kyc_documents?.bankDocImage || "");
      setKycSubmitted(Boolean(hp?.pan_number && hp?.bank_ifsc && hp?.kyc_documents?.panDocImage && hp?.kyc_documents?.bankDocImage));

      const act = hp?.kyc_documents?.activationPayment;
      const unlocked = Boolean(hp?.is_verified || act?.paid);
      setHasAccess(unlocked);
      if (act?.paid) setPaymentInfo(act);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadStatus();
    void pricingApi.hostQuote({ product: "HOST_STUDIO" }).then((quote) => {
      if (quote) setStudioQuote(quote);
    });
  }, [loadStatus]);

  const activePlan = HOST_PLANS.find((p) => p.code === selectedPlan) ?? HOST_PLANS[1];
  const payableAmount =
    selectedPlan === "STARTER_2" && studioQuote && studioQuote.discount > 0
      ? Math.min(activePlan.price, studioQuote.payable)
      : activePlan.price;

  const handleActivationPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !contactPhone.trim()) {
      showToast("Enter your academy/club name and contact phone.", "error");
      return;
    }
    setPaying(true);
    try {
      await openRazorpayCheckout({
        amount: Math.round(payableAmount * 100),
        currency: "INR",
        name: `Gelavu · ${activePlan.name}`,
        description: `${activePlan.name} (${activePlan.maxTournaments} tournaments)`,
        handler: async (response) => {
          const verified = await walletApi.verifyRazorpay({
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (!verified.ok || !verified.data?.verified) {
            setPaying(false);
            showToast(verified.error || "Payment verification failed.", "error");
            return;
          }
          const res = await profileApi.activateHostPayment({
            planCode: selectedPlan,
            organizationName: orgName.trim(),
            contactPhone: contactPhone.trim(),
            paymentMethod,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
            razorpaySignature: response.razorpay_signature,
          });
          setPaying(false);
          if (!res.ok) {
            showToast(res.error || "Payment succeeded, but Host Studio could not be unlocked.", "error");
            return;
          }
          setShowUpgradePlans(false);
          const nextRoles = Array.from(new Set([...(user?.roles || ["PLAYER"]), "HOST"])) as ("PLAYER" | "HOST" | "UMPIRE" | "ADMIN")[];
          updateUser({ role: "HOST", active_mode: "HOST", roles: nextRoles });
          showToast(`${activePlan.name} activated! Host role & ${activePlan.maxTournaments}-tournament quota assigned.`, "success");
          await loadStatus();
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
            showToast("Payment cancelled. No money was deducted.", "info");
          },
        },
      });
    } catch (err) {
      setPaying(false);
      showToast(err instanceof Error ? err.message : "Could not open Razorpay.", "error");
    }
  };

  useEffect(() => {
    const q = cityName.trim();
    if (q.length < 2) {
      setCitySuggestions([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          results?: Array<{ city?: string; name?: string; area?: string }>;
        };
        const list = Array.from(
          new Set(
            (data.results || [])
              .map((r) => r.city || r.name || "")
              .map((s) => s.trim())
              .filter(Boolean)
          )
        ).slice(0, 6);
        if (!cancelled) setCitySuggestions(list);
      } catch {
        // fallback to manual city input
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [cityName]);

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityName.trim() || cityName.trim().length < 2) {
      showToast("Please enter your city across India.", "error");
      return;
    }
    if (!panDocImage || !bankDocImage) {
      showToast("Please upload both PAN Card photo and Bank Passbook/Cheque photo.", "error");
      return;
    }
    setSavingKyc(true);
    const res = await profileApi.submitHostKyc({
      organization_name: orgName.trim() || "Gelavu Host",
      contact_phone: contactPhone.trim(),
      city_name: cityName.trim(),
      pan_number: pan.trim().toUpperCase(),
      gstin: gstin.trim() ? gstin.trim().toUpperCase() : null,
      bank_account_number: account.trim(),
      bank_ifsc: ifsc.trim().toUpperCase(),
      bank_beneficiary_name: beneficiaryName.trim() || orgName.trim(),
      pan_doc_image: panDocImage,
      bank_doc_image: bankDocImage,
    });
    setSavingKyc(false);
    if (!res.ok) {
      showToast(res.error || "Could not save Bank & PAN KYC details.", "error");
      return;
    }
    setKycSubmitted(true);
    showToast("Bank & PAN KYC saved for Boss verification!", "success");
    if (nextUrl && nextUrl.startsWith("/")) {
      router.push(nextUrl);
    }
  };

  return (
    <HostPageShell>
      {hasAccess && (
        <Link
          href="/host"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B6B70] hover:text-[#0A0A0A]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Host Studio
        </Link>
      )}

      <div>
        <DashboardEyebrow className="text-[#FF5A47]">
          Host Activation &amp; Verification
        </DashboardEyebrow>
        <DashboardTitle className="mt-1">
          {hasAccess ? "Host Studio Unlocked" : "Choose Your Host Plan"}
        </DashboardTitle>
        <DashboardLead>
          Pick a Starter Pass (2 tournaments max) or save up to 60% with Monthly Pro or Annual Ace plans.
        </DashboardLead>
      </div>

      {/* Step 1: Host Razorpay Activation Payment Gate */}
      <section className="rounded-[26px] border-2 border-[#E4E4E7] bg-white p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`grid h-11 w-11 place-items-center rounded-2xl ${
                hasAccess ? "bg-emerald-50 text-emerald-600" : "bg-[#FFF7F5] text-[#FF5A47]"
              }`}
            >
              {hasAccess ? <CheckCircle2 className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#6B6B70]">
                Step 1 · Host Subscription &amp; Quota
              </p>
              <h2 className="cb-display text-base sm:text-lg font-black text-[#0A0A0A]">
                {hasAccess
                  ? `${paymentInfo?.planName || "Starter Pass"} · ${paymentInfo?.tournamentsUsed ?? 0}/${paymentInfo?.maxTournaments ?? 2} Tournaments Used`
                  : planFromUrl
                    ? `${activePlan.name} · ₹${payableAmount.toLocaleString("en-IN")}`
                    : "Select a Plan on Gelavu for Hosts"}
              </h2>
            </div>
          </div>

          <span
            className={`rounded-full border px-3 py-1 text-xs font-extrabold ${
              hasAccess
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-[#FF5A47]/30 bg-[#FFF7F5] text-[#FF5A47]"
            }`}
          >
            {hasAccess ? "Paid & Active" : "Payment Required"}
          </span>
        </div>

        {loading ? (
          <p className="text-xs text-[#6B6B70]">Checking activation status...</p>
        ) : !hasAccess && !planFromUrl ? (
          <div className="rounded-2xl border border-[#FF5A47]/25 bg-[#FFF7F5] p-5 space-y-4">
            <p className="text-xs font-bold text-[#0A0A0A]">
              Choose your Host Studio plan (Starter Pass, Monthly Pro, or Annual Ace) on the public{" "}
              <strong>Gelavu for Hosts</strong> page to unlock Host Studio.
            </p>
            <Link
              href="/for-hosts#pricing"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#FF5A47] px-5 text-xs font-extrabold text-white hover:bg-[#e94b39]"
            >
              <span>View Plans on Gelavu for Hosts</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : hasAccess && !showUpgradePlans ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-emerald-900">
                Active for {orgName || "your organization"} ·{" "}
                <strong>{Math.max(0, (paymentInfo?.maxTournaments ?? 2) - (paymentInfo?.tournamentsUsed ?? 0))}</strong>{" "}
                tournament slots remaining
                {paymentInfo?.expiresAt
                  ? ` · Valid until ${new Date(paymentInfo.expiresAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`
                  : ""}
              </span>
              {paymentInfo?.paymentId && (
                <span className="font-mono text-[11px] text-emerald-700">
                  Razorpay Ref: {paymentInfo.paymentId}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/host/tournaments/new"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#FF5A47] px-5 text-xs font-extrabold text-white hover:bg-[#e94b39]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Create Tournament</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setShowUpgradePlans(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-[#0A0A0A] bg-white px-5 text-xs font-extrabold text-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
              >
                Upgrade / Renew Plan
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleActivationPay} className="space-y-5">
            {hasAccess && (
              <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs">
                <span className="font-semibold text-slate-700">
                  Upgrading resets your tournament quota for the new plan period.
                </span>
                <button
                  type="button"
                  onClick={() => setShowUpgradePlans(false)}
                  className="font-bold text-[#FF5A47] hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* 3-Tier Subscription Plan Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {HOST_PLANS.map((plan) => {
                const selected = selectedPlan === plan.code;
                const price =
                  plan.code === "STARTER_2" && studioQuote && studioQuote.discount > 0
                    ? Math.min(plan.price, studioQuote.payable)
                    : plan.price;
                return (
                  <button
                    key={plan.code}
                    type="button"
                    onClick={() => setSelectedPlan(plan.code)}
                    className={`relative rounded-2xl border-2 p-4 text-left transition-all cursor-pointer flex flex-col justify-between ${
                      selected
                        ? "border-[#0A0A0A] bg-[#FFF7F5] shadow-md"
                        : "border-[#E4E4E7] bg-white hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-black text-[#0A0A0A]">{plan.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                            plan.popular
                              ? "bg-[#FF5A47] text-white"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {plan.savingsBadge}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6B6B70] mt-0.5">{plan.tagline}</p>

                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-xl font-black text-[#0A0A0A]">
                          ₹{price.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs font-bold text-slate-400 line-through">
                          ₹{plan.listPrice.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <p className="text-[10px] font-bold text-slate-500">
                        {plan.billingCycle} · {plan.perEventText}
                      </p>

                      <ul className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-2.5">
                        {plan.features.map((f) => (
                          <li key={f} className="text-[11px] font-semibold text-slate-700 flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#0A0A0A]">Club / Academy Name *</span>
                <input
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Bengaluru Smash Academy"
                  required
                  className="h-11 w-full rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3.5 text-sm font-semibold text-[#0A0A0A] focus:border-[#0A0A0A] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#0A0A0A]">Contact Phone *</span>
                <input
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  required
                  className="h-11 w-full rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3.5 font-mono text-sm font-semibold text-[#0A0A0A] focus:border-[#0A0A0A] focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#0A0A0A] block">
                Gelavu Razorpay Method
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(["UPI", "CARD", "NETBANKING"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`h-10 rounded-xl border-2 text-xs font-bold transition cursor-pointer ${
                      paymentMethod === m
                        ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                        : "border-[#E4E4E7] bg-[#F4F4F5] text-[#0A0A0A]"
                    }`}
                  >
                    {m === "UPI" ? "Razorpay UPI" : m === "CARD" ? "Card" : "Netbanking"}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={paying}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FF5A47] px-6 text-sm font-extrabold text-white hover:bg-[#e94b39] disabled:opacity-50 cursor-pointer"
            >
              <CreditCard className="h-4 w-4" />
              <span>
                {paying
                  ? "Processing Razorpay Payment..."
                  : `Pay ₹${payableAmount.toLocaleString("en-IN")} (${activePlan.name}) via Gelavu Razorpay`}
              </span>
            </button>
          </form>
        )}
      </section>

      {/* Step 2: Bank & PAN KYC (for Escrow Payouts) */}
      <section className="rounded-[26px] border-2 border-[#E4E4E7] bg-white p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#F4F4F5] text-[#0A0A0A]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#6B6B70]">
                Step 2 · Required for Escrow Payouts
              </p>
              <h2 className="cb-display text-base font-black text-[#0A0A0A]">
                PAN &amp; Bank KYC ({kycStatus})
              </h2>
            </div>
          </div>
        </div>

        {kycSubmitted ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-emerald-800">
            <span>
              KYC details submitted (PAN: <strong>{pan}</strong> · IFSC: <strong>{ifsc}</strong>).
              Boss Ops will verify your bank details for escrow settlements.
            </span>
            <div className="flex items-center gap-2">
              {kycStatus !== "VERIFIED" && (
                <button
                  type="button"
                  onClick={() => setKycSubmitted(false)}
                  className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                >
                  Update Details
                </button>
              )}
              <Link
                href={nextUrl || "/host/tournaments/new"}
                className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                Continue to Create Tournament →
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleKycSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative">
              <input
                value={cityName}
                onChange={(e) => {
                  setCityName(e.target.value);
                  setShowCitySuggestions(true);
                }}
                onFocus={() => setShowCitySuggestions(true)}
                onBlur={() => setTimeout(() => setShowCitySuggestions(false), 160)}
                placeholder="City across India (e.g. Bengaluru, Kochi, Jaipur) *"
                required
                className="h-10 w-full rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-bold text-[#0A0A0A]"
              />
              {showCitySuggestions && citySuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-20 rounded-xl border border-[#E4E4E7] bg-white shadow-lg overflow-hidden">
                  {citySuggestions.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onMouseDown={() => {
                        setCityName(c);
                        setShowCitySuggestions(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-bold text-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <input
              value={pan}
              onChange={(e) => setPan(e.target.value)}
              placeholder="PAN (e.g. ABCDE1234F) *"
              maxLength={10}
              required
              className="h-10 rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-bold uppercase text-[#0A0A0A]"
            />
            <input
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              placeholder="GSTIN (optional)"
              maxLength={15}
              className="h-10 rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-bold uppercase text-[#0A0A0A]"
            />
            <input
              value={beneficiaryName}
              onChange={(e) => setBeneficiaryName(e.target.value)}
              placeholder="Account Holder / Beneficiary Name *"
              required
              className="h-10 rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-bold text-[#0A0A0A]"
            />
            <input
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              placeholder="Bank Account Number *"
              required
              className="h-10 rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-bold text-[#0A0A0A]"
            />
            <input
              value={ifsc}
              onChange={(e) => setIfsc(e.target.value)}
              placeholder="IFSC Code (e.g. HDFC0001234) *"
              required
              className="h-10 rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-bold uppercase text-[#0A0A0A]"
            />

            {/* Photo Proofs (PAN + Bank Passbook / Cancelled Cheque) */}
            <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {[
                {
                  label: "PAN Card Photo Proof *",
                  value: panDocImage,
                  onPick: async (file: File) => setPanDocImage(await compressKycImage(file)),
                },
                {
                  label: "Cancelled Cheque / Bank Passbook Photo *",
                  value: bankDocImage,
                  onPick: async (file: File) => setBankDocImage(await compressKycImage(file)),
                },
              ].map((doc) => (
                <label
                  key={doc.label}
                  className="flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-[#D4D4D8] bg-[#FAFAFA] p-3 hover:border-[#0A0A0A] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {doc.value ? (
                      <img
                        src={doc.value}
                        alt={doc.label}
                        className="h-12 w-16 shrink-0 rounded-lg object-cover border border-[#E4E4E7]"
                      />
                    ) : (
                      <div className="grid h-12 w-16 shrink-0 place-items-center rounded-lg bg-[#F4F4F5] text-[#6B6B70]">
                        <ImagePlus className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0A0A0A]">{doc.label}</p>
                      <p className="text-[11px] text-[#6B6B70]">
                        {doc.value ? "Photo attached · Click to replace" : "Upload clear JPG/PNG photo"}
                      </p>
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        await doc.onPick(f);
                      } catch {
                        showToast("Could not process image. Try another JPG/PNG.", "error");
                      }
                    }}
                  />
                </label>
              ))}
            </div>

            <div className="sm:col-span-3 flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingKyc}
                className="h-10 w-full sm:w-auto rounded-full bg-[#0A0A0A] px-6 text-xs font-extrabold text-white hover:bg-[#27272a] cursor-pointer disabled:opacity-50"
              >
                {savingKyc ? "Saving Bank & PAN KYC..." : "Save Bank & PAN for Boss KYC"}
              </button>
            </div>
          </form>
        )}
      </section>
    </HostPageShell>
  );
}

export default function HostVerifyAndActivatePage() {
  return (
    <Suspense fallback={<HostPageShell><div className="p-8 text-xs text-slate-500">Loading plans...</div></HostPageShell>}>
      <HostVerifyContent />
    </Suspense>
  );
}
