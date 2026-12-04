"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Crown,
  Info,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { TURF_NEIGHBOURHOODS } from "@/data/locker-room";
import { TurfWarsMap } from "./TurfWarsMap";
import { getHomeTurf, setHomeTurf } from "@/lib/lockerRoomStore";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export function TurfWarsPage() {
  const { showToast } = useToast();
  const [home, setHome] = useState("Indiranagar");
  const [selectedId, setSelectedId] = useState(
    TURF_NEIGHBOURHOODS.find((n) => n.crown)?.id ?? TURF_NEIGHBOURHOODS[0].id
  );
  const selected =
    TURF_NEIGHBOURHOODS.find((n) => n.id === selectedId) ?? TURF_NEIGHBOURHOODS[0];

  useEffect(() => {
    setHome(getHomeTurf());
  }, []);

  const pickHome = (name: string) => {
    setHomeTurf(name);
    setHome(name);
    showToast(`Home turf set to ${name} (1 change per season)`, "success");
  };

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
          <Crown className="w-3.5 h-3.5" />
          Turf Wars · hero
        </span>
        <h1 className="font-rogenz text-4xl sm:text-5xl font-bold tracking-wide text-white leading-tight max-w-3xl">
          Your neighbourhood vs the city.
        </h1>
        <p className="text-sm sm:text-base text-cream/65 max-w-2xl leading-relaxed">
          Wins at verified tournaments earn turf points. Only host/umpire-confirmed
          results count. Beating a higher-rated player is worth more. Walkovers give
          nothing. Change home turf once per season.
        </p>
      </section>

      <TurfWarsMap
        neighbourhoods={TURF_NEIGHBOURHOODS}
        selectedId={selectedId}
        onSelect={setSelectedId}
        homeTurf={home}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-[24px] border border-white/10 bg-[#121A24] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-rogenz text-2xl font-bold tracking-wide text-white">
              {selected.name}
            </h2>
            {selected.crown && (
              <span className="inline-flex items-center gap-1 rounded-full bg-coral text-navy px-3 py-1 text-[10px] font-black uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5" /> Turf of the month
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Turf points", value: selected.points.toLocaleString("en-IN") },
              { label: "Active players", value: String(selected.players) },
              { label: "Verified wins", value: String(selected.verifiedWins) },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-white/5 p-3"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                  {stat.label}
                </p>
                <p className="font-rogenz text-xl font-bold text-white mt-1">{stat.value}</p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              showToast("Share card ready — Turf of the month (demo)", "success")
            }
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-white"
          >
            <Share2 className="w-3.5 h-3.5 text-coral" />
            Share Turf card
          </button>
        </div>

        <div className="lg:col-span-5 rounded-[24px] border border-white/10 bg-[#121A24] p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-black text-white">Pick your home turf</h3>
          <p className="text-[11px] text-cream/50 leading-relaxed">
            One change per season — stops teams hopping neighbourhoods to farm the crown.
          </p>
          <div className="flex flex-wrap gap-2">
            {TURF_NEIGHBOURHOODS.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => pickHome(n.name)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors",
                  home === n.name
                    ? "border-coral bg-coral text-navy"
                    : "border-white/15 bg-white/5 text-cream hover:bg-white/10"
                )}
              >
                {n.name}
              </button>
            ))}
          </div>
          <div className="rounded-2xl border border-white/10 bg-navy/50 p-3 text-[11px] text-cream/55 flex items-start gap-2 mt-2">
            <Info className="w-4 h-4 text-coral shrink-0 mt-0.5" />
            Needs ~200 active players in a city before the map feels competitive.
            Grow Respect while the city fills.
          </div>
        </div>
      </div>

      <section className="rounded-[24px] border border-emerald-500/20 bg-emerald-500/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-black text-white">Only verified results count</h3>
            <p className="text-xs text-cream/55 mt-1 max-w-xl">
              Host or umpire confirmation required. Caps per opponent. No points for
              walkovers. That keeps Turf Wars honest.
            </p>
          </div>
        </div>
        <Link href="/locker-room/lounge" className="btn-cta px-5 py-2.5 text-xs font-black shrink-0">
          Next: The Lounge
        </Link>
      </section>
    </div>
  );
}