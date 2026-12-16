"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Camera, LogOut, QrCode } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { getStoredUser } from "@/lib/auth";
import { backendApi } from "@/lib/api";

function getDeviceId() {
  if (typeof window === "undefined") return "dev-ssr";
  const existing = localStorage.getItem("gelavu_umpire_device_id");
  if (existing) return existing;
  const created = `dev-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem("gelavu_umpire_device_id", created);
  return created;
}

function UmpireScannerInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") || "";
  const { showToast } = useToast();
  const [showCodeInput, setShowCodeInput] = useState(Boolean(initialCode));
  const [courtCode, setCourtCode] = useState(initialCode);
  const [verifying, setVerifying] = useState(false);
  const autoVerifiedCodeRef = useRef("");

  const verifyAndRoute = async (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    setVerifying(true);
    const res = await backendApi.verifyUmpireQr(clean, getDeviceId());
    setVerifying(false);

    if (!res?.valid || !res.match) {
      showToast(res?.reason || "Invalid, revoked, or expired QR code.", "error");
      return;
    }

    const m = res.match as { id?: string; qrToken?: string; court?: string };
    showToast(`Verified (${m.court || "Court"})! Opening assignment...`, "success");
    router.push(
      `/umpire/matches/${encodeURIComponent(String(m.id || "m-1"))}?tournamentId=${encodeURIComponent(
        res.tournamentId || "tour-1"
      )}&category=${encodeURIComponent(res.category || "")}&token=${encodeURIComponent(
        String(m.qrToken || "")
      )}`
    );
  };

  useEffect(() => {
    if (initialCode && autoVerifiedCodeRef.current !== initialCode) {
      autoVerifiedCodeRef.current = initialCode;
      void verifyAndRoute(initialCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCode]);

  const handleSimulateScan = () => {
    setShowCodeInput(true);
    showToast("Enter the Court Code (e.g. CRT-...) or Match Code (e.g. M1-...)", "info");
  };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await verifyAndRoute(courtCode);
  };

  const handleExit = () => {
    if (typeof window !== "undefined" && window.opener) {
      window.close();
    }
    const user = getStoredUser();
    if (user?.role === "HOST") {
      router.push("/host/tournaments");
    } else if (user) {
      router.push("/my-games");
    } else {
      router.push("/login");
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0A0A0A] flex flex-col justify-between items-center px-4 py-6 sm:py-8 select-none">
      {/* Top Header: Gelavu Logo + Exit */}
      <header className="w-full max-w-lg flex items-center justify-between gap-3">
        <GelavuLogo variant="light" badge="UMPIRE" href="/umpire" />
        <button
          type="button"
          onClick={handleExit}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-[#E4E4E7] bg-white px-3.5 text-xs font-bold text-[#0A0A0A] transition hover:border-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Exit</span>
        </button>
      </header>

      {/* Center Viewfinder & Instructions */}
      <div className="flex flex-col items-center max-w-sm w-full my-auto py-6">
        <p className="text-[10px] font-black uppercase tracking-[.22em] text-[#FF5A47]">
          Umpire access
        </p>
        <h1 className="mt-1.5 text-2xl sm:text-3xl font-black text-[#0A0A0A] text-center tracking-tight">
          Scan your court QR
        </h1>
        <p className="text-xs text-[#6B6B70] text-center mt-2 px-4 leading-relaxed">
          Point your camera at the QR on your court, or enter the code from the umpire pass.
        </p>

        {/* Viewfinder Container */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 my-7 rounded-[28px] bg-[#F4F4F5] border-2 border-[#E4E4E7] flex items-center justify-center overflow-hidden">
          {/* Coral Corner Brackets */}
          <div className="absolute top-4 left-4 w-9 h-9 border-t-4 border-l-4 border-[#FF5A47] rounded-tl-xl" />
          <div className="absolute top-4 right-4 w-9 h-9 border-t-4 border-r-4 border-[#FF5A47] rounded-tr-xl" />
          <div className="absolute bottom-4 left-4 w-9 h-9 border-b-4 border-l-4 border-[#FF5A47] rounded-bl-xl" />
          <div className="absolute bottom-4 right-4 w-9 h-9 border-b-4 border-r-4 border-[#FF5A47] rounded-br-xl" />

          {/* Coral Animated Scan Beam */}
          <div className="absolute inset-x-5 h-0.5 bg-[#FF5A47] shadow-[0_0_12px_rgba(255,90,71,0.7)] animate-bounce" />

          {/* Faint QR graphic */}
          <QrCode className="w-24 h-24 text-[#0A0A0A]/15" />
        </div>

        {/* Primary Action Button */}
        <button
          type="button"
          onClick={handleSimulateScan}
          className="w-full max-w-xs rounded-2xl bg-[#FF5A47] hover:bg-[#e94b39] text-white py-3.5 px-6 text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          <span>Scan court QR</span>
        </button>

        {/* Fallback Court Code Option */}
        <div className="mt-5 text-center w-full">
          {!showCodeInput ? (
            <button
              type="button"
              onClick={() => setShowCodeInput(true)}
              className="text-xs text-[#6B6B70] hover:text-[#0A0A0A] transition-colors font-semibold cursor-pointer"
            >
              Or enter the 6-digit court code instead
            </button>
          ) : (
            <form onSubmit={handleCodeSubmit} className="mt-2 flex gap-2 justify-center max-w-xs mx-auto">
              <input
                type="text"
                value={courtCode}
                onChange={(e) => setCourtCode(e.target.value)}
                placeholder="e.g. CRT-204"
                className="h-11 w-full rounded-xl bg-[#F4F4F5] border-2 border-[#E4E4E7] px-3.5 text-xs text-[#0A0A0A] placeholder:text-[#6B6B70] font-mono font-bold uppercase focus:outline-none focus:border-[#0A0A0A]"
                autoFocus
              />
              <button
                type="submit"
                disabled={verifying}
                className="h-11 rounded-xl bg-[#0A0A0A] text-white px-5 text-xs font-extrabold hover:bg-[#27272a] disabled:opacity-50 cursor-pointer shrink-0"
              >
                {verifying ? "..." : "Enter"}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Bottom Footer Note */}
      <footer className="text-center text-[11px] text-[#6B6B70] font-medium">
        Access expires when the match completes or Host revokes QR
      </footer>
    </div>
  );
}

export default function UmpireQRSignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <UmpireScannerInner />
    </Suspense>
  );
}
