"use client";

import React, { use } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import { GelavuLogo } from "@/components/common/GelavuLogo";

export default function PartnerDrawPage({
  params,
}: {
  params: Promise<{ registrationId: string }>;
}) {
  const { registrationId } = use(params);

  return (
    <div className="min-h-screen bg-[#F8F5EF] text-navy pb-20">
      <header className="sticky top-0 z-40 border-b border-navy/10 bg-white/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/my-games" className="flex items-center gap-1.5 text-xs font-bold text-navy/70 hover:text-navy">
            <ArrowLeft className="w-4 h-4" />
            Back to My Games
          </Link>
          <GelavuLogo variant="light" size="md" href="/" />
          <span className="text-xs font-mono text-navy/50 bg-cream border border-navy/10 px-2.5 py-0.5 rounded-full">
            Entry {registrationId.slice(0, 8)}
          </span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="rounded-3xl border border-navy/10 bg-white p-6 sm:p-8 space-y-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-coral">
            <CheckCircle2 className="w-4 h-4" />
            Solo entry confirmed
          </div>
          <h1 className="text-3xl font-black tracking-tight text-navy">The host will draw teams later</h1>
          <p className="text-sm text-navy/65 leading-relaxed">
            You are registered as a solo player. Nobody is auto-assigned. When registration closes, the tournament host
            runs the official picker wheel and publishes the pairs. You can follow that in My Games.
          </p>
          <div className="rounded-2xl border border-coral/30 bg-coral/10 p-4 text-xs text-navy/80 leading-relaxed flex gap-2">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
            <span>You do not need to spin anything yourself. Wait for the host draw, then check your partner and court time.</span>
          </div>
          <Link
            href="/my-games"
            className="inline-flex items-center justify-center rounded-full bg-coral text-white px-6 py-3 text-xs font-black"
          >
            Go to My Games
          </Link>
        </div>
      </main>
    </div>
  );
}
