"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Lock, Timer } from "lucide-react";
import { LoungePanel } from "./LoungePanel";

export function LoungePage() {
  return (
    <div className="space-y-8">
      <Link
        href="/locker-room"
        className="inline-flex items-center gap-1.5 text-sm text-cream/50 hover:text-cream font-medium"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Locker Room
      </Link>

      <section className="rounded-[32px] border border-white/10 bg-[#0E1520] p-6 sm:p-10 space-y-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-coral/35 bg-coral/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-coral">
          <Lock className="w-3.5 h-3.5" />
          The Lounge · time-boxed
        </span>
        <h1 className="font-rogenz text-4xl sm:text-5xl font-bold tracking-wide text-white leading-tight max-w-3xl">
          Chat only while the tournament is alive.
        </h1>
        <p className="text-sm sm:text-base text-cream/65 max-w-2xl leading-relaxed">
          Opens when you are confirmed. Only confirmed players and the host are in
          it. Starts with quick phrases. Free text later — and only to your actual
          partner and opponents. Closes 48 hours after the event. No DMs outside.
        </p>
        <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-cream/50">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            <Timer className="w-3.5 h-3.5 text-coral" />
            Auto-closes +48h
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            Links & phone numbers blocked
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            Host can remove anyone
          </span>
        </div>
      </section>

      <LoungePanel />

      <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            title: "Who gets in",
            body: "Confirmed registration only. Strangers never see the Lounge.",
          },
          {
            title: "What you can say (v1)",
            body: "Quick phrases: late, warm-up, court, shuttles, ready.",
          },
          {
            title: "What never happens",
            body: "No open city chat. No cold DMs. No lasting inbox after the event.",
          },
        ].map((card) => (
          <div key={card.title} className="rounded-2xl border border-white/10 bg-[#121A24] p-4">
            <h3 className="text-sm font-black text-white">{card.title}</h3>
            <p className="text-xs text-cream/55 mt-1.5 leading-relaxed">{card.body}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/locker-room/respect" className="btn-cta px-5 py-2.5 text-xs font-black">
          Back to Respect
        </Link>
        <Link
          href="/locker-room"
          className="inline-flex items-center rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-5 py-2.5 text-xs font-bold text-white"
        >
          Locker Room hub
        </Link>
      </div>
    </div>
  );
}