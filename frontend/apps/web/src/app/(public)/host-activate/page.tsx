"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, CreditCard, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { authApi, profileApi, walletApi } from "@/lib/api";
import { HOST_PLANS, type HostPlanCode } from "@/features/host/hostPlans";
import { useAuthStore } from "@/store/auth-store";
import { openRazorpayCheckout } from "@/lib/razorpay";
import { useToast } from "@/components/ui/toast";

function HostActivateInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const { user, login, updateUser } = useAuthStore();

  const planFromUrl = searchParams.get("plan") as HostPlanCode | null;
  const [selectedPlan, setSelectedPlan] = useState<HostPlanCode>(
    planFromUrl && HOST_PLANS.some((p) => p.code === planFromUrl) ? planFromUrl : "MONTHLY_PRO"
  );

  // Account step (Sign up / Login / Gmail + optional password)
  const [authTab, setAuthTab] = useState<"signup" | "login">("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // If user is already logged in & already paid, redirect straight into Host Studio
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    profileApi.getMe().then((me) => {
      if (cancelled || !me) return;
      const hp = (me.host_profile ?? null) as {
        organization_name?: string;
        contact_phone?: string;
        is_verified?: boolean;
        kyc_documents?: { activationPayment?: { paid?: boolean } } | null;
      } | null;
      if (hp?.organization_name && !orgName) setOrgName(hp.organization_name);
      if (hp?.contact_phone && !contactPhone) setContactPhone(hp.contact_phone);
      const paid = Boolean(hp?.is_verified || hp?.kyc_documents?.activationPayment?.paid);
      if (paid && !planFromUrl) {
        router.replace("/host");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user, planFromUrl, router, orgName, contactPhone]);

  const activePlan = HOST_PLANS.find((p) => p.code === selectedPlan) || HOST_PLANS[1];

  const ensureHostAuthenticated = async (): Promise<boolean> => {
    if (user) return true;

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      showToast("Please enter a valid Gmail or email address.", "error");
      return false;
    }
    if (!password || password.length < 6) {
      showToast("Please enter a password (minimum 6 characters).", "error");
      return false;
    }

    if (authTab === "signup") {
      if (!fullName.trim()) {
        showToast("Please enter your full name.", "error");
        return false;
      }
      const res = await authApi.register({
        email: cleanEmail,
        name: fullName.trim(),
        password,
        mode: "HOST",
      });
      if (!res.ok || !res.data?.accessToken) {
        showToast(res.error || "Could not create host account.", "error");
        return false;
      }
      localStorage.setItem("gelavu_auth_token", res.data.accessToken);
      if (res.data.refreshToken) localStorage.setItem("gelavu_refresh_token", res.data.refreshToken);
      const u = res.data.user as { id: string; name: string; email?: string; phone?: string };
      login({
        id: u.id,
        name: u.name || fullName.trim(),
        email: u.email || cleanEmail,
        phone: u.phone || contactPhone.trim(),
        role: "HOST",
        roles: ["PLAYER", "HOST"],
        active_mode: "HOST",
      });
      return true;
    }

    const res = await authApi.login({ email: cleanEmail, password });
    if (!res.ok || !res.data?.accessToken) {
      showToast(res.error || "Invalid email or password.", "error");
      return false;
    }
    localStorage.setItem("gelavu_auth_token", res.data.accessToken);
    if (res.data.refreshToken) localStorage.setItem("gelavu_refresh_token", res.data.refreshToken);
    const u = res.data.user as { id: string; name: string; email?: string; phone?: string };
    login({
      id: u.id,
      name: u.name,
      email: u.email || cleanEmail,
      phone: u.phone || contactPhone.trim(),
      role: "HOST",
      roles: ["PLAYER", "HOST"],
      active_mode: "HOST",
    });
    return true;
  };

  const handlePayAndActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) {
      showToast("Please enter your Club / Academy / Turf name.", "error");
      return;
    }
    if (!contactPhone.trim() || contactPhone.trim().length < 10) {
      showToast("Please enter a valid 10-digit contact phone.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const authed = await ensureHostAuthenticated();
      if (!authed) {
        setSubmitting(false);
        return;
      }

      await openRazorpayCheckout({
        amount: Math.round(activePlan.price * 100),
        currency: "INR",
        name: `Gelavu · ${activePlan.name}`,
        description: `${activePlan.maxTournaments} tournaments · ${activePlan.billingCycle}`,
        prefill: {
          name: user?.name || fullName || orgName,
          email: user?.email || email,
          contact: contactPhone,
        },
        handler: async (response) => {
          const verified = await walletApi.verifyRazorpay({
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (!verified.ok || !verified.data?.verified) {
            setSubmitting(false);
            showToast(verified.error || "Payment verification failed.", "error");
            return;
          }

          const actRes = await profileApi.activateHostPayment({
            planCode: activePlan.code,
            organizationName: orgName.trim(),
            contactPhone: contactPhone.trim(),
            paymentMethod: "UPI",
            razorpayPaymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
            razorpaySignature: response.razorpay_signature,
          });

          setSubmitting(false);
          if (!actRes.ok) {
            showToast(actRes.error || "Payment captured, but activation failed.", "error");
            return;
          }

          const nextRoles = Array.from(new Set([...(user?.roles || ["PLAYER"]), "HOST"])) as (
            | "PLAYER"
            | "HOST"
            | "UMPIRE"
            | "ADMIN"
          )[];
          updateUser({ role: "HOST", active_mode: "HOST", roles: nextRoles });
          showToast(`${activePlan.name} activated! Welcome to Host Studio.`, "success");
          router.replace("/host");
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            showToast("Payment cancelled. No money was deducted.", "info");
          },
        },
      });
    } catch (err) {
      setSubmitting(false);
      showToast(err instanceof Error ? err.message : "Could not open Razorpay.", "error");
    }
  };

  return (
    <main className="min-h-screen px-4 sm:px-8 py-10 sm:py-16 text-[#eef0f3]">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffc300]">
            Host Studio Onboarding
          </p>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
            Activate your Host Plan &amp; start hosting.
          </h1>
          <p className="text-sm sm:text-base text-[#b4bac3] max-w-2xl">
            Pick your tournament pass, sign up or sign in with your Gmail/email, and
            complete Razorpay checkout to unlock your Host Studio dashboard.
          </p>
        </div>

        {/* Plan Selector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {HOST_PLANS.map((plan) => {
            const active = selectedPlan === plan.code;
            return (
              <button
                key={plan.code}
                type="button"
                onClick={() => setSelectedPlan(plan.code)}
                className={`relative rounded-2xl border p-5 text-left transition-all cursor-pointer flex flex-col justify-between ${
                  active
                    ? "border-[#ffc300] bg-[#ffc300]/[0.08] shadow-[0_0_30px_rgba(255,195,0,0.12)]"
                    : "border-white/10 bg-[#0d1016]/90 hover:border-white/25"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8b929c]">
                      {plan.billingCycle}
                    </span>
                    <span className="rounded-full bg-[#6dff9c]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#6dff9c]">
                      {plan.savingsBadge}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold text-white">{plan.name}</h2>
                  <p className="text-xs text-[#b4bac3] mt-0.5">{plan.tagline}</p>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-3xl font-black text-white">
                      ₹{plan.price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-sm text-[#7c828c] line-through">
                      ₹{plan.listPrice.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-[#ffc300] mt-1">
                    {plan.maxTournaments} tournaments max · {plan.perEventText}
                  </p>
                </div>
                <ul className="mt-4 pt-3 border-t border-white/10 space-y-1.5 text-xs text-[#d6dae0]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#6dff9c] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        {/* Account + Razorpay Checkout Form */}
        <form
          onSubmit={handlePayAndActivate}
          className="rounded-3xl border border-white/15 bg-[#0d1016]/95 p-6 sm:p-8 space-y-6"
        >
          {user ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#6dff9c]/30 bg-[#6dff9c]/[0.07] p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6dff9c]">
                  Signed In Account
                </p>
                <p className="text-sm font-bold text-white mt-0.5">
                  {user.name} {user.email ? `(${user.email})` : ""}
                </p>
              </div>
              <span className="text-xs text-[#b4bac3]">Ready for Host Studio activation</span>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">
                    {authTab === "signup" ? "1. Create Host Account" : "1. Sign In to Your Host Account"}
                  </h3>
                  <p className="text-xs text-[#b4bac3]">
                    {authTab === "signup"
                      ? "Enter your name, email, and a password to create your Host Studio login."
                      : "Sign in with your existing email and password to link this plan."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthTab(authTab === "signup" ? "login" : "signup")}
                  className="text-xs font-semibold text-[#ffc300] hover:underline cursor-pointer"
                >
                  {authTab === "signup" ? "Already have an account? Sign in" : "New host? Create account"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {authTab === "signup" && (
                  <input
                    type="text"
                    placeholder="Your Full Name *"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-11 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none"
                  />
                )}
                <input
                  type="email"
                  placeholder="Gmail or Email Address *"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none"
                />
                <div className="space-y-1">
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder={authTab === "signup" ? "Set Password *" : "Enter Password *"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11 w-full rounded-xl border border-white/15 bg-white/[0.04] pl-3.5 pr-10 text-sm text-white placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9aa0a9] hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {authTab === "signup" && (
                    <p
                      className={`text-[11px] font-medium px-1 ${
                        password.length >= 6 ? "text-[#6dff9c]" : "text-[#9aa0a9]"
                      }`}
                    >
                      {password.length >= 6
                        ? "Password length looks good (6+ chars)"
                        : "Minimum 6 characters required"}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4 pt-2 border-t border-white/10">
            <h3 className="text-base font-bold text-white">2. Host Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Event / Host Name *"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="h-11 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none"
              />
              <input
                type="tel"
                placeholder="Contact Phone (10 digits) *"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="h-11 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <span className="inline-flex items-center gap-2 text-xs text-[#b4bac3]">
              <ShieldCheck className="h-4 w-4 text-[#6dff9c]" />
              <span>Instant activation · Host Studio unlocks immediately after payment</span>
            </span>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-[#ffc300] hover:bg-white text-[#06070a] px-7 py-3.5 text-sm font-black shadow-lg cursor-pointer disabled:opacity-50"
            >
              <CreditCard className="h-4 w-4" />
              <span>
                {submitting
                  ? "Processing..."
                  : `Pay ₹${activePlan.price.toLocaleString("en-IN")} (${activePlan.name}) & Enter Studio`}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="text-center text-xs text-[#7c828c]">
          <Lock className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
          Already activated?{" "}
          <Link href="/host" className="text-[#ffc300] font-semibold hover:underline">
            Go to Host Studio
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function HostActivatePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-transparent" />}>
      <HostActivateInner />
    </Suspense>
  );
}
