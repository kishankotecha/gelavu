"use client";

import React from "react";
import { VenuePicker } from "@/features/host/VenuePicker";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import type { VenueSelection } from "@/types/venue";
import { AMENITY_OPTIONS } from "./constants";

interface StepVenueProps {
  city: Parameters<typeof VenuePicker>[0]["city"];
  venue: VenueSelection | null;
  setVenue: (v: VenueSelection | null) => void;
  courtsBooked: string;
  setCourtsBooked: (v: string) => void;
  amenities: string[];
  toggleAmenity: (item: string) => void;
}

export function StepVenue({
  city,
  venue,
  setVenue,
  courtsBooked,
  setCourtsBooked,
  amenities,
  toggleAmenity,
}: StepVenueProps) {
  return (
    <div className="space-y-5 animate-[fade-up_0.25s_ease-out]">
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-slate-950 text-white font-bold text-xs flex items-center justify-center shrink-0">
            3
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 leading-tight inline-flex items-center gap-1.5">
              <span>Venue &amp; courts</span>
              <InfoTooltip
                title="Venue & Courts"
                text="Search your arena so players get accurate Google Maps directions. The court count generates QR codes for each court's umpire."
              />
            </h2>
            <p className="text-[11px] text-slate-400">City, arena and reserved courts</p>
          </div>
        </div>

        <div className="space-y-4 pt-1">
          <div>
            <span className="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-slate-500">
              VENUE *
            </span>
            <VenuePicker city={city} value={venue} onChange={setVenue} />
          </div>

          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">
              COURTS RESERVED
            </span>
            <div className="flex items-center gap-2">
              {["2", "4", "6", "8", "12"].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCourtsBooked(n)}
                  className={`w-8 h-8 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                    courtsBooked === n
                      ? "bg-slate-950 text-white shadow-xs"
                      : "bg-white hover:bg-slate-50 border border-slate-200 text-slate-700"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {AMENITY_OPTIONS.map((item) => {
              const isChecked = amenities.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleAmenity(item)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1 ${
                    isChecked
                      ? "bg-slate-100 border border-slate-300 text-slate-900 font-semibold"
                      : "bg-white hover:bg-slate-50 border border-slate-200 text-slate-500"
                  }`}
                >
                  <span>{isChecked ? "✓" : "+"}</span>
                  <span>{item}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
