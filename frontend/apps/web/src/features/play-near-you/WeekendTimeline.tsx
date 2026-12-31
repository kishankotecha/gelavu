"use client";

import React from "react";
import type { NearbyTournament, WeekendInfo } from "@/types/nearby";
import { formatHour } from "@/utils/format";
import { Sparkles, Calendar } from "lucide-react";

const START = 6;
const END = 24;
const SPAN = END - START;
const TICKS = [6, 9, 12, 15, 18, 21];
const LANE_H = 42;
const pct = (h: number) => Math.max(0, Math.min(100, ((h - START) / SPAN) * 100));
const tick = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;

function assignLanes(items: NearbyTournament[]) {
  const ends: number[] = [];
  const lane = new Map<string, number>();
  [...items]
    .sort((a, b) => a.startHour - b.startHour)
    .forEach((t) => {
      let i = ends.findIndex((e) => e <= t.startHour);
      if (i === -1) {
        i = ends.length;
        ends.push(0);
      }
      ends[i] = t.endHour;
      lane.set(t.id, i);
    });
  return { lane, count: Math.max(ends.length, 1) };
}

function hint(sel: NearbyTournament | undefined, all: NearbyTournament[]) {
  if (!sel) return "";
  const same = all.filter((t) => t.id !== sel.id && t.day === sel.day);
  const clash = same.find((t) => t.startHour < sel.endHour && t.endHour > sel.startHour);
  if (clash) return `This overlaps with ${clash.series}, so you would have to pick one.`;
  const after = same.find((t) => t.startHour >= sel.endHour);
  if (after) return `Finishes at ${formatHour(sel.endHour)}. You could also play ${after.series} at ${formatHour(after.startHour)}.`;
  const other = all.find((t) => t.day !== sel.day);
  return other ? `Also on ${other.day === "Sat" ? "Saturday" : "Sunday"}: ${other.series} in ${other.area}.` : "";
}

interface Props {
  tournaments: NearbyTournament[];
  selectedId: string;
  onSelect: (id: string) => void;
  weekend: WeekendInfo;
}

export function WeekendTimeline({ tournaments, selectedId, onSelect, weekend }: Props) {
  const days = [
    { key: "Sat" as const, name: "Saturday", label: weekend.satLabel },
    { key: "Sun" as const, name: "Sunday", label: weekend.sunLabel },
  ];
  const selected = tournaments.find((t) => t.id === selectedId);
  const tip = hint(selected, tournaments);

  return (
    <section
      aria-labelledby="plan-title"
      className="rounded-3xl border border-white/15 bg-[#0d1016]/90 p-5 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.45)] text-[#eef0f3] transition-all duration-300 hover:border-white/25"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h3 id="plan-title" className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#ffc300]" />
            <span>Weekend Match Schedule Matrix</span>
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#9aa0a9]">
            Timeline spans 6:00 AM to Midnight. Click any match block to view venue location above.
          </p>
        </div>
        <span className="self-start sm:self-center rounded-full bg-[#ffc300]/15 border border-[#ffc300]/35 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#ffc300]">
          {weekend.rangeLabel}
        </span>
      </div>

      {/* Timeline Matrix */}
      <div className="mt-4 overflow-x-auto">
        <div className="min-w-[640px]">
          {/* Time scale ruler */}
          <div className="grid grid-cols-[105px_1fr] sm:grid-cols-[120px_1fr] gap-x-4">
            <span />
            <div className="relative h-6" aria-hidden="true">
              {TICKS.map((h) => (
                <span
                  key={h}
                  className="absolute -translate-x-1/2 font-mono text-[10.5px] font-bold text-[#c7dad9]/70 uppercase tracking-wider"
                  style={{ left: `${pct(h)}%` }}
                >
                  {tick(h)}
                </span>
              ))}
            </div>
          </div>

          {/* Day Rows */}
          {days.map((day) => {
            const items = tournaments.filter((t) => t.day === day.key);
            const { lane, count } = assignLanes(items);
            return (
              <div
                key={day.key}
                className="grid grid-cols-[105px_1fr] sm:grid-cols-[120px_1fr] gap-x-4 border-t border-white/10 py-3 items-start"
              >
                <div className="space-y-1 pt-0.5 pr-2">
                  <p className="text-sm font-bold text-white">{day.name}</p>
                  <p className="font-mono text-[10.5px] font-semibold text-[#c7dad9]/80 bg-white/[0.04] px-2 py-0.5 rounded border border-white/10 inline-block">
                    {day.label}
                  </p>
                </div>

                <div className="relative overflow-hidden" style={{ height: count * LANE_H }}>
                  {/* Vertical hour guidelines */}
                  {TICKS.map((h) => (
                    <span
                      key={h}
                      aria-hidden="true"
                      className="absolute inset-y-0 w-px bg-white/10"
                      style={{ left: `${pct(h)}%` }}
                    />
                  ))}

                  {items.length === 0 && (
                    <p className="absolute inset-0 grid place-items-center font-mono text-xs text-[#c7dad9]/55">
                      No matches scheduled
                    </p>
                  )}

                  {items.map((t) => {
                    const on = t.id === selectedId;
                    const clampedStart = Math.max(START, Math.min(END - 0.5, t.startHour));
                    const clampedEnd = Math.max(clampedStart + 0.5, Math.min(END, t.endHour));
                    const leftPct = pct(clampedStart);
                    const widthPct = Math.max(8, pct(clampedEnd) - leftPct);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onSelect(t.id)}
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          top: (lane.get(t.id) ?? 0) * LANE_H,
                          height: LANE_H - 4,
                        }}
                        className={`absolute flex flex-col justify-center overflow-hidden rounded-xl px-3 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffc300] cursor-pointer ${
                          on
                            ? "bg-[#ffc300] text-[#0f1320] ring-1 ring-[#ffc300] shadow-[0_0_20px_rgba(255,195,0,0.3)] z-10 font-bold"
                            : "border border-white/15 bg-white/[0.04] text-[#ebebeb] hover:border-[#ffc300]/60 hover:bg-[#192b88]/30 hover:text-white"
                        }`}
                      >
                        <span className="truncate text-xs font-bold flex items-center gap-1.5 leading-tight">
                          {on && <span className="h-1.5 w-1.5 rounded-full bg-[#06070a] shrink-0" />}
                          {t.series}
                        </span>
                        <span className={`truncate text-[11px] leading-tight ${on ? "text-[#06070a]/80 font-bold" : "text-[#9aa0a9]"}`}>
                          {t.area} · {formatHour(t.startHour)} – {formatHour(t.endHour)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Smart Concierge Insight */}
      {tip && (
        <div
          className="mt-4 rounded-xl bg-[#192b88]/20 border border-[#ffc300]/25 p-3 sm:p-3.5 flex items-start gap-2.5 text-xs text-[#c7dad9]"
          aria-live="polite"
        >
          <span className="p-1.5 rounded-lg bg-[#ffc300]/15 text-[#ffc300] shrink-0 mt-0.5">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div className="space-y-0.5">
            <strong className="block font-mono text-[10.5px] uppercase tracking-wider text-[#ffc300] font-bold">
              Weekend Match Tip
            </strong>
            <p className="text-[#ebebeb]/90 leading-snug">{tip}</p>
          </div>
        </div>
      )}
    </section>
  );
}
