"use client";

import React, { useMemo, useState } from "react";
import { Crown, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TurfNeighbourhood } from "@/types/locker-room";

interface Props {
  neighbourhoods: TurfNeighbourhood[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  homeTurf?: string;
  className?: string;
}

export function TurfWarsMap({
  neighbourhoods,
  selectedId,
  onSelect,
  homeTurf,
  className,
}: Props) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const activeId = selectedId || hoverId || neighbourhoods.find((n) => n.crown)?.id;

  const bounds = useMemo(() => {
    const lats = neighbourhoods.map((n) => n.lat);
    const lngs = neighbourhoods.map((n) => n.lng);
    return {
      minLat: Math.min(...lats) - 0.02,
      maxLat: Math.max(...lats) + 0.02,
      minLng: Math.min(...lngs) - 0.02,
      maxLng: Math.max(...lngs) + 0.02,
    };
  }, [neighbourhoods]);

  const project = (lat: number, lng: number) => {
    const x =
      ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng || 1)) * 100;
    const y =
      (1 - (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat || 1)) * 100;
    return { x, y };
  };

  const maxPoints = Math.max(...neighbourhoods.map((n) => n.points), 1);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[24px] border border-[#E4E4E7] bg-white shadow-xs",
        className
      )}
    >
      <div className="relative z-10 p-4 sm:p-5 flex items-center justify-between gap-3 border-b border-[#E4E4E7] bg-[#0A0A0A] text-white">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#3BF0B0]">
            Turf Wars · Live City Map
          </p>
          <h3 className="text-lg sm:text-xl font-black text-white mt-0.5">
            Who holds the city
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-bold text-white">
          <MapPin className="w-3.5 h-3.5 text-[#FF5A47]" />
          {homeTurf ? `Home: ${homeTurf}` : "Pick a home turf"}
        </span>
      </div>

      <div className="relative z-10 h-[300px] sm:h-[360px] m-3 sm:m-4 rounded-2xl border border-[#E4E4E7] bg-[#0E1520] overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,90,71,0.22),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(59,240,176,0.14),transparent_40%)]" />
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.35) 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />
        {neighbourhoods.map((n) => {
          const { x, y } = project(n.lat, n.lng);
          const size = 56 + (n.points / maxPoints) * 52;
          const active = activeId === n.id;
          return (
            <button
              key={n.id}
              type="button"
              onMouseEnter={() => setHoverId(n.id)}
              onMouseLeave={() => setHoverId(null)}
              onClick={() => onSelect?.(n.id)}
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 hover:scale-105 focus:outline-none"
              style={{ left: `${x}%`, top: `${y}%` }}
              aria-label={`${n.name} · ${n.points} turf points`}
            >
              <span
                className={cn(
                  "relative flex items-center justify-center rounded-full border-2 shadow-lg",
                  active ? "ring-4 ring-white/20" : "opacity-90"
                )}
                style={{
                  width: size,
                  height: size,
                  backgroundColor: `${n.color}33`,
                  borderColor: n.color,
                  boxShadow: `0 0 28px ${n.color}55`,
                }}
              >
                <span className="text-center px-1">
                  <span className="block text-[10px] sm:text-[11px] font-black text-white leading-tight">
                    {n.name.split(" ")[0]}
                  </span>
                  <span className="block text-[10px] font-mono font-bold text-white/80">
                    {n.points}
                  </span>
                </span>
                {n.crown && (
                  <span className="absolute -top-2 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-coral text-navy shadow-md">
                    <Crown className="w-3.5 h-3.5" />
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative z-10 px-4 pb-4 grid grid-cols-1 sm:grid-cols-5 gap-2">
        {neighbourhoods
          .slice()
          .sort((a, b) => b.points - a.points)
          .map((n, idx) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onSelect?.(n.id)}
              className={cn(
                "rounded-xl border px-3 py-2 text-left transition-colors",
                activeId === n.id
                  ? "border-coral/50 bg-coral/10"
                  : "border-white/10 bg-white/5 hover:bg-white/8"
              )}
            >
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/50">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: n.color }}
                />
                #{idx + 1}
                {n.crown ? " · Crown" : ""}
              </span>
              <span className="block text-xs font-black text-white mt-0.5 truncate">
                {n.name}
              </span>
              <span className="block text-[11px] font-mono text-cream/70">
                {n.points.toLocaleString("en-IN")} pts
              </span>
            </button>
          ))}
      </div>
    </div>
  );
}