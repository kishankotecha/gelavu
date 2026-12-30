"use client";

import React from "react";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { SportIcon } from "@/components/common/SportIcon";
import { SPORT_LIST, SPORT_CATALOG } from "@/config/sports";
import type { SportType } from "@/types";
import { TIER_OPTIONS } from "./constants";
import {
  addDaysIso,
  DatePickerField,
  formatShortRegDate,
  getTodayIso,
  parseRegDateToIso,
  RegistrationDeadlineField,
  TimeSlotField,
} from "./SchedulePickers";

interface StepDetailsProps {
  sport: SportType;
  handleSportChange: (s: SportType) => void;
  title: string;
  setTitle: (v: string) => void;
  hostName: string;
  setHostName: (v: string) => void;
  tier: string;
  setTier: (v: string) => void;
  customTier: string;
  setCustomTier: (v: string) => void;
  extraTiers: string[];
  setExtraTiers: React.Dispatch<React.SetStateAction<string[]>>;
  isMultiDay: boolean;
  setIsMultiDay: (v: boolean) => void;
  startDate: string;
  setStartDate: (v: string) => void;
  endDate: string;
  setEndDate: (v: string) => void;
  registrationDeadline: string;
  setRegistrationDeadline: (v: string) => void;
  playerCheckIn: string;
  setPlayerCheckIn: (v: string) => void;
  firstMatch: string;
  setFirstMatch: (v: string) => void;
  commercialMode?: "PUBLIC_CIRCUIT" | "PRIVATE_ROOM";
  setCommercialMode?: (v: "PUBLIC_CIRCUIT" | "PRIVATE_ROOM") => void;
}

export function StepDetails(props: StepDetailsProps) {
  const {
    sport, handleSportChange,
    title, setTitle, hostName, setHostName, tier, setTier, customTier, setCustomTier,
    extraTiers, setExtraTiers, isMultiDay, setIsMultiDay, startDate, setStartDate,
    endDate, setEndDate, registrationDeadline, setRegistrationDeadline,
    playerCheckIn, setPlayerCheckIn, firstMatch, setFirstMatch,
    commercialMode = "PUBLIC_CIRCUIT", setCommercialMode,
  } = props;

  const commitCustomTier = () => {
    const trimmed = customTier.trim();
    if (!trimmed) return;
    if (!extraTiers.includes(trimmed)) setExtraTiers((prev) => [...prev, trimmed]);
    setTier(trimmed);
    setCustomTier("");
  };

  return (
    <div className="space-y-5 animate-[fade-up_0.25s_ease-out]">
      {setCommercialMode && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 leading-tight inline-flex items-center gap-1.5">
              <span>Event product</span>
              <InfoTooltip
                title="Event Product"
                text="Public Circuit lists your tournament on Gelavu with online Razorpay checkout. Private Room gives you an invite-only lobby where you add players and collect cash directly."
              />
            </h2>
            <p className="text-[11px] text-slate-400">Choose how this event collects players and money.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setCommercialMode("PUBLIC_CIRCUIT")}
              className={`rounded-2xl border-2 p-4 text-left transition ${
                commercialMode === "PUBLIC_CIRCUIT"
                  ? "border-navy bg-slate-950 text-white"
                  : "border-slate-200 bg-white text-slate-800 hover:border-slate-300"
              }`}
            >
              <p className="text-xs font-black uppercase tracking-wider">Public Circuit</p>
              <p className={`mt-1 text-[11px] leading-relaxed ${commercialMode === "PUBLIC_CIRCUIT" ? "text-white/75" : "text-slate-500"}`}>
                Listed for nearby players. Online checkout. Host keeps 100% of entry fees. Cash host-adds stay locked.
              </p>
              <p className="mt-3 text-sm font-black">Included</p>
            </button>
            <button
              type="button"
              onClick={() => setCommercialMode("PRIVATE_ROOM")}
              className={`rounded-2xl border-2 p-4 text-left transition ${
                commercialMode === "PRIVATE_ROOM"
                  ? "border-coral bg-[#FFF7F5] text-slate-900"
                  : "border-slate-200 bg-white text-slate-800 hover:border-slate-300"
              }`}
            >
              <p className="text-xs font-black uppercase tracking-wider">Private Room</p>
              <p className={`mt-1 text-[11px] leading-relaxed ${commercialMode === "PRIVATE_ROOM" ? "text-slate-600" : "text-slate-500"}`}>
                Invite-only lobby. You add players and collect cash after buying the Room Pass.
              </p>
              <p className="mt-3 text-sm font-black">₹1,499 / event</p>
            </button>
          </div>
        </section>
      )}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-slate-950 text-white font-bold text-xs flex items-center justify-center shrink-0">
            1
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 leading-tight inline-flex items-center gap-1.5">
              <span>Tournament Information</span>
              <InfoTooltip
                title="Tournament Information"
                text="Shown on the public tournament page, share cards, and umpire scoreboards. Tier helps players gauge competition level."
              />
            </h2>
            <p className="text-[11px] text-slate-400">Title, organiser and circuit tier</p>
          </div>
        </div>

        <div className="space-y-3.5 pt-1">
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">
              SELECT SPORT (ALL 10 SUPPORTED) *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {SPORT_LIST.map((sp) => {
                const active = sport === sp.code;
                return (
                  <button
                    key={sp.code}
                    type="button"
                    onClick={() => handleSportChange(sp.code)}
                    className={`rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                      active
                        ? "border-slate-950 bg-slate-950 text-white shadow-xs"
                        : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-400 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <SportIcon sport={sp.code} className="w-[18px] h-[18px] shrink-0" />
                      <span className="text-xs font-bold leading-tight">{sp.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Auto-configures: <strong className="text-slate-700">{SPORT_CATALOG[sport].scoringSummary}</strong> · Divisions &amp; {SPORT_CATALOG[sport].venueUnitLabel.toLowerCase()}.
            </p>
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
              TITLE *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Bengaluru City Badminton Grand Slam 2026"
              required
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-coral/30 focus:ring-1 focus:ring-coral/40 focus:outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                ORGANISER *
              </label>
              <input
                type="text"
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="Apex Badminton Academy"
                required
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-coral/30 focus:ring-1 focus:ring-coral/40 focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                COMPETITIVE TIER *
              </label>
              <CustomDropdown
                value={tier}
                onChange={(val) => setTier(val)}
                options={[
                  ...TIER_OPTIONS,
                  ...extraTiers.map((t) => ({ value: t, label: t, badge: "Custom" })),
                  { value: "Custom", label: "+ Add custom tier", badge: "New" },
                ]}
              />
              {tier === "Custom" && (
                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={customTier}
                    onChange={(e) => setCustomTier(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitCustomTier();
                      }
                    }}
                    placeholder="e.g. Advance+, Women's Open, B-Grade"
                    className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-coral focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!customTier.trim()}
                    onClick={commitCustomTier}
                    className="h-10 px-4 rounded-xl bg-navy hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    Add
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-slate-950 text-white font-bold text-xs flex items-center justify-center shrink-0">
              2
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight inline-flex items-center gap-1.5">
                <span>Dates &amp; schedule</span>
                <InfoTooltip
                  title="Dates & Schedule"
                  text="Set match days, when online registrations close, and check-in / first match times so players know when to arrive at the venue."
                />
              </h2>
              <p className="text-[11px] text-slate-400">Event days, check-in and registration cut-off</p>
            </div>
          </div>

          <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200/80 shrink-0 self-start sm:self-auto">
            {[
              { label: "Single day", value: false },
              { label: "Multi-day", value: true },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setIsMultiDay(opt.value)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isMultiDay === opt.value
                    ? "bg-slate-950 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-950">
          <strong className="font-extrabold">Date Edit Rule (Max 2 Edits):</strong>{" "}
          Once created, you can edit tournament dates at most{" "}
          <strong className="font-extrabold">2 times</strong> (up to +7 days before start). After 2 date edits or once the tournament starts/expires, dates{" "}
          <strong className="font-extrabold">freeze permanently</strong>.
        </div>

        <div className="space-y-3.5 pt-1">
          {(() => {
            const todayIso = getTodayIso();
            const minFinals = startDate >= todayIso ? startDate : todayIso;
            const handleStartChange = (nextStart: string) => {
              const clampedStart = nextStart < todayIso ? todayIso : nextStart;
              setStartDate(clampedStart);
              if (!isMultiDay || endDate < clampedStart) {
                setEndDate(clampedStart);
              }
              const regIso = parseRegDateToIso(
                registrationDeadline,
                Number(clampedStart.slice(0, 4))
              );
              if (!regIso || regIso < todayIso || regIso > clampedStart) {
                const timePart = registrationDeadline.split(" - ")[1]?.trim() || "11:59 PM";
                const suggested = addDaysIso(clampedStart, -1);
                setRegistrationDeadline(
                  formatShortRegDate(suggested < todayIso ? todayIso : suggested, timePart)
                );
              }
            };
            return (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <DatePickerField
                  label="START DATE"
                  value={startDate}
                  minDate={todayIso}
                  onChange={handleStartChange}
                />
                <DatePickerField
                  label="FINALS DATE"
                  value={isMultiDay ? endDate : startDate}
                  onChange={setEndDate}
                  minDate={minFinals}
                  disabled={!isMultiDay}
                />
                <RegistrationDeadlineField
                  label="REGISTRATION CLOSES"
                  value={registrationDeadline}
                  minDate={todayIso}
                  maxDate={startDate >= todayIso ? startDate : todayIso}
                  onChange={setRegistrationDeadline}
                />
              </div>
            );
          })()}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <TimeSlotField
              label="PLAYER CHECK-IN"
              value={playerCheckIn}
              onChange={setPlayerCheckIn}
            />
            <TimeSlotField
              label="FIRST MATCH"
              value={firstMatch}
              onChange={setFirstMatch}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
