"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Ban,
  Crown,
  Handshake,
  Lock,
  MapPinned,
  MessageCircleOff,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import {
  LOCKER_PILLARS,
  LOCKER_RULE,
  SAFETY_ROWS,
  TURF_NEIGHBOURHOODS,
} from "@/data/locker-room";
import { TurfWarsMap } from "./TurfWarsMap";
import { cn } from "@/lib/utils";

const STATUS_STYLES = {
  live: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  next: "bg-coral/15 text-coral border-coral/30",
  later: "bg-white/5 text-white/50 border-white/10",
};

export function LockerRoomHub() {
  const crown = TURF_NEIGHBOURHOODS.find((n) => n.crown);

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#0E1520] p-6 sm:p-10 lg:p-12">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-coral/20 blur-[100px]" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-64 w-64 rounded-full bg-blue-500/10 blur-[90px]" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-coral/35 bg-coral/10 px-3.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-coral">
              <Lock className="w-3.5 h-3.5" />
              The Locker Room
            </span>
            <h1 className="font-rogenz text-4xl sm:text-5xl lg:text-6xl font-bold tracking-wide text-white leading-[1.05]">
              A community you{" "}
              <span className="text-coral">earn</span>, not join.
            </h1>
            <p className="text-base sm:text-lg text-cream/70 max-w-xl leading-relaxed">
              People connect through what they do on court — results, reputation,
              and rivalry. Strangers never get a chat box.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/locker-room/respect" className="btn-cta px-6 py-3 text-sm font-black">
                Start with Respect
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/locker-room/turf"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 px-6 py-3 text-sm font-bold text-white transition-colors"
              >
                See Turf Wars
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl border border-coral/30 bg-coral/10 p-5 sm:p-6">
            <div className="flex items-center gap-2 text-coral mb-2">
              <MessageCircleOff className="w-5 h-5" />
              <span className="text-[11px] font-black uppercase tracking-wider">
                The rule that solves it
              </span>
            </div>
            <p className="text-sm sm:text-[15px] text-cream leading-relaxed font-medium">
              {LOCKER_RULE}
            </p>
          </div>
        </div>
      </section>

      {/* Flow strip */}
      <section className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 sm:p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/40 mb-4">
          Crystal-clear player flow
        </p>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {[
            {
              step: "01",
              title: "Play a verified match",
              body: "Host or umpire confirms the result. Walkovers earn nothing.",
            },
            {
              step: "02",
              title: "Tap Respect",
              body: "Up to 2 tags for people you actually played. No free text.",
            },
            {
              step: "03",
              title: "Paint your turf",
              body: "Wins add points to your home neighbourhood on the city map.",
            },
            {
              step: "04",
              title: "Lounge, then leave",
              body: "Phrase chat with confirmed players only. Closes 48h later.",
            },
          ].map((s) => (
            <div
              key={s.step}
              className="rounded-2xl border border-white/10 bg-navy/40 p-4"
            >
              <span className="font-mono text-xs font-bold text-coral">{s.step}</span>
              <h3 className="text-sm font-black text-white mt-1">{s.title}</h3>
              <p className="text-[12px] text-cream/55 mt-1 leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Five pillars */}
      <section className="space-y-4" id="pillars">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-coral">
              Five features
            </p>
            <h2 className="font-rogenz text-3xl sm:text-4xl font-bold tracking-wide text-white mt-1">
              What the Locker Room is made of
            </h2>
          </div>
          <p className="text-xs text-cream/50 max-w-sm">
            Build Respect first while the city grows. Turf Wars needs ~200 active
            players per city to feel competitive.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {LOCKER_PILLARS.map((p) => {
            const Icon =
              p.id === "respect"
                ? Handshake
                : p.id === "turf"
                  ? MapPinned
                  : p.id === "lounge"
                    ? Lock
                    : p.id === "crews"
                      ? Users
                      : Sparkles;
            const locked = p.status === "later";
            return (
              <Link
                key={p.id}
                href={p.href}
                id={p.id}
                className={cn(
                  "group rounded-[24px] border p-5 sm:p-6 transition-all",
                  locked
                    ? "border-white/10 bg-white/[0.03] opacity-90"
                    : "border-white/10 bg-[#121A24] hover:border-coral/40 hover:bg-[#161F2B]"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-coral">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                          STATUS_STYLES[p.status]
                        )}
                      >
                        {p.status === "live"
                          ? "Live now"
                          : p.status === "next"
                            ? "Next"
                            : "Later"}
                      </span>
                      <h3 className="font-rogenz text-2xl font-bold tracking-wide text-white mt-1">
                        {p.title}
                      </h3>
                    </div>
                  </div>
                  {!locked && (
                    <ArrowRight className="w-5 h-5 text-white/30 group-hover:text-coral group-hover:translate-x-0.5 transition-all" />
                  )}
                </div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/35 mt-4">
                  {p.eyebrow}
                </p>
                <p className="text-sm text-cream/75 mt-1 leading-relaxed">{p.summary}</p>
                <p className="text-xs text-cream/45 mt-3 leading-relaxed">{p.why}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Map preview */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-coral">
              Centrepiece
            </p>
            <h2 className="font-rogenz text-3xl font-bold tracking-wide text-white mt-1">
              Turf of the month
            </h2>
            <p className="text-sm text-cream/55 mt-1">
              {crown
                ? `${crown.name} currently holds Bengaluru with ${crown.points.toLocaleString("en-IN")} verified turf points.`
                : "Verified wins paint the neighbourhood map."}
            </p>
          </div>
          <Link
            href="/locker-room/turf"
            className="inline-flex items-center gap-2 text-sm font-bold text-coral hover:underline"
          >
            Open full Turf Wars
            <Crown className="w-4 h-4" />
          </Link>
        </div>
        <TurfWarsMap neighbourhoods={TURF_NEIGHBOURHOODS} homeTurf="Indiranagar" />
      </section>

      {/* Why not like other apps */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[
          {
            title: "Who you play for",
            body: "Your crew — invite-only, derby weekends, combined standing.",
            icon: Users,
          },
          {
            title: "Where you play for",
            body: "Your turf — neighbourhood pride painted by verified results.",
            icon: MapPinned,
          },
          {
            title: "What people think on court",
            body: "Your Respect — fair lines, energy, partnership. Not a chat opinion.",
            icon: ShieldCheck,
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-[24px] border border-white/10 bg-[#121A24] p-5"
          >
            <card.icon className="w-5 h-5 text-coral mb-3" />
            <h3 className="font-rogenz text-xl font-bold tracking-wide text-white">
              {card.title}
            </h3>
            <p className="text-sm text-cream/55 mt-2 leading-relaxed">{card.body}</p>
          </div>
        ))}
      </section>

      {/* Safety */}
      <section className="rounded-[28px] border border-white/10 bg-[#0E1520] p-5 sm:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <Ban className="w-5 h-5 text-coral" />
          <h2 className="font-rogenz text-2xl sm:text-3xl font-bold tracking-wide text-white">
            Safety built in from day one
          </h2>
        </div>
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <div className="grid grid-cols-12 gap-0 bg-white/5 px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-white/45">
            <div className="col-span-5">Risk</div>
            <div className="col-span-7">Control</div>
          </div>
          {SAFETY_ROWS.map((row) => (
            <div
              key={row.risk}
              className="grid grid-cols-12 gap-2 px-4 py-3 border-t border-white/10 text-sm"
            >
              <div className="col-span-5 font-semibold text-cream/80">{row.risk}</div>
              <div className="col-span-7 text-cream/55">{row.control}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}