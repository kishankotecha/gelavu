"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Handshake, Sparkles } from "lucide-react";
import {
  DEMO_RESPECT_PROFILES,
  RESPECT_TAGS,
} from "@/data/locker-room";
import { RespectTapSheet } from "./RespectTapSheet";
import { cn } from "@/lib/utils";

export function RespectPage() {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="space-y-8">
      <Link
        href="/locker-room"
        className="inline-flex items-center gap-1.5 text-sm text-cream/50 hover:text-cream font-medium"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Locker Room
      </Link>

      <section className="rounded-[32px] border border-white/10 bg-[#0E1520] p-6 sm:p-10 space-y-5">
        <span className="inline-flex items-center gap-2 rounded-full border border-coral/35 bg-coral/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-coral">
          <Handshake className="w-3.5 h-3.5" />
          Respect · build first
        </span>
        <h1 className="font-rogenz text-4xl sm:text-5xl font-bold tracking-wide text-white leading-tight">
          Elo says how good you are.
          <br />
          <span className="text-coral">Respect says how good you are to play with.</span>
        </h1>
        <p className="text-sm sm:text-base text-cream/65 max-w-2xl leading-relaxed">
          After a match, tap up to two tags. Only people you actually played can
          rate you. A public badge unlocks after 5 ratings from 3 different
          opponents. Negatives stay private with the host and Gelavu.
        </p>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="btn-cta px-6 py-3 text-sm font-black"
        >
          Try the post-match Respect flow
        </button>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {RESPECT_TAGS.map((tag) => (
          <div
            key={tag.id}
            className="rounded-2xl border border-white/10 bg-[#121A24] p-4"
          >
            <p className="text-sm font-black text-white">{tag.label}</p>
            <p className="text-[11px] text-cream/50 mt-1 leading-relaxed">{tag.blurb}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-coral">
              Public badges
            </p>
            <h2 className="font-rogenz text-3xl font-bold tracking-wide text-white mt-1">
              Verified fair players
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DEMO_RESPECT_PROFILES.map((p) => (
            <div
              key={p.playerId}
              className="rounded-[24px] border border-white/10 bg-[#121A24] p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-black text-white">{p.playerName}</h3>
                  <p className="text-[11px] text-cream/45">{p.neighbourhood} · Elo {p.elo}</p>
                </div>
                {p.badgeUnlocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Verified fair
                  </span>
                ) : (
                  <span className="inline-flex rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-[10px] font-bold text-white/40">
                    {p.ratingCount}/5 toward badge
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.topTags.map((t) => {
                  const meta = RESPECT_TAGS.find((x) => x.id === t.id);
                  return (
                    <span
                      key={t.id}
                      className={cn(
                        "rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-cream/80"
                      )}
                    >
                      {meta?.label} · {t.count}
                    </span>
                  );
                })}
              </div>
              <p className="text-[11px] text-cream/40">
                {p.ratingCount} ratings from {p.uniqueOpponents} opponents
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-coral shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-black text-white">Why this spreads</h3>
            <p className="text-xs text-cream/55 mt-1 max-w-xl leading-relaxed">
              Amateurs worry about unpleasant opponents. A Verified fair badge is
              a reason to invite friends — and a reason to come back after every match.
            </p>
          </div>
        </div>
        <Link href="/locker-room/turf" className="btn-cta px-5 py-2.5 text-xs font-black shrink-0">
          Next: Turf Wars
        </Link>
      </section>

      <RespectTapSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        matchId="demo-respect-match"
        matchTitle="Demo · QF Court 2 · 21–18, 21–14"
        players={[
          { id: "p-arjun", name: "Arjun Mehta" },
          { id: "p-meera", name: "Meera Iyer" },
          { id: "p-nikhil", name: "Nikhil Rao" },
        ]}
      />
    </div>
  );
}