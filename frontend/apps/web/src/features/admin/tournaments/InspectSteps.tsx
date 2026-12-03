"use client";

import React from "react";
import { Calendar, Clock, ExternalLink, Users } from "lucide-react";
import {
  ChampionIcon,
  RunnerUpIcon,
  SemiFinalIcon,
} from "@/components/common/DivisionBadge";
import { AdminTournamentRecord, getPrizeSplits } from "./types";

interface InspectStepsProps {
  step: 1 | 2 | 3;
  data: AdminTournamentRecord;
}

export function InspectSteps({ step, data }: InspectStepsProps) {
  if (step === 1) {
    return (
      <div className="space-y-5">
        <section className="rounded-2xl border border-white/10 bg-[#121D2B] p-5 sm:p-6 space-y-4">
          <StepHeading num={1} title="Tournament Information" sub="Title, organiser, competitive tier & status" accent />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <FieldBox label="Tournament Title" value={data.title} span2 large />
            <FieldBox label="Host / Organiser" value={data.hostName} />
            <FieldBox label="Competitive Tier" value={data.tier} accent />
            <FieldBox label="URL Slug" value={`/${data.slug || data.id}`} mono />
            <FieldBox label="Approval Status" value={data.status} />
          </div>
          {data.suspensionReason && (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-300 block mb-1">
                Rejection / Cancellation Message
              </span>
              {data.suspensionReason}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#121D2B] p-5 sm:p-6 space-y-4">
          <StepHeading num={2} title="Dates & Schedule" sub="Event days, registration cutoff & submission date" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <FieldBox
              label="Event Format"
              value={
                data.endDate && data.endDate !== data.startDate
                  ? "Multi-day tournament"
                  : "Single-day tournament"
              }
            />
            <FieldBox
              label="Event Dates"
              value={
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-coral" />
                  {data.startDate || "TBD"}
                  {data.endDate && data.endDate !== data.startDate ? ` → ${data.endDate}` : ""}
                </span>
              }
            />
            <FieldBox
              label="Registration Closes"
              value={
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-coral" />
                  {data.registrationClosesAt || data.startDate || "TBD"}
                </span>
              }
            />
            <FieldBox label="Submitted On" value={data.createdAt || "—"} />
          </div>
        </section>
      </div>
    );
  }

  if (step === 2) {
    const mapsQuery = encodeURIComponent(
      `${data.venueName}${data.address ? `, ${data.address}` : `, ${data.city}`}`
    );
    const embedSrc = `https://maps.google.com/maps?q=${mapsQuery}&z=16&output=embed`;
    const mapsLink = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;

    return (
      <section className="rounded-2xl border border-white/10 bg-[#121D2B] p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <StepHeading num={3} title="Venue & Courts" sub="City, arena address, coordinates & live map verification" accent />
          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-coral underline underline-offset-2 shrink-0"
          >
            Open Google Maps <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <FieldBox label="Venue / Arena Name" value={data.venueName} />
          <FieldBox
            label="City & Area"
            value={`${data.city}${data.area && data.area !== data.city ? ` · ${data.area}` : ""}`}
          />
          <FieldBox label="Full Address" value={data.address || `${data.venueName}, ${data.city}`} span2 />
          <FieldBox label="Coordinates (Lat, Lng)" value={`${data.lat.toFixed(5)}, ${data.lng.toFixed(5)}`} mono />
          <FieldBox label="Google Place ID" value={data.placeId || "Custom / Manual pin"} mono />
        </div>

        <div className="h-72 w-full overflow-hidden rounded-xl border border-white/15 bg-black/30">
          <iframe
            title={`Venue map for ${data.venueName}`}
            src={embedSrc}
            className="h-full w-full border-0"
            loading="lazy"
          />
        </div>
      </section>
    );
  }

  const { champion, runnerUp, semiFinalists } = getPrizeSplits(data);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-white/10 bg-[#121D2B] p-5 sm:p-6 space-y-4">
        <StepHeading num={4} title="Divisions & Rules" sub="Entry fees, team limits & match rules" accent />
        {data.categories.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.categories.map((cat) => (
              <div
                key={cat.id}
                className="rounded-xl bg-white/5 border border-white/10 p-3.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-white truncate">{cat.name}</p>
                  <p className="text-[11px] text-white/55 inline-flex items-center gap-1 mt-0.5">
                    <Users className="w-3 h-3 text-coral" />
                    Max {cat.maxTeams} entries{cat.format ? ` · ${cat.format}` : ""}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-coral/15 border border-coral/30 px-2.5 py-1 font-mono text-xs font-black text-coral">
                  ₹{cat.entryFee.toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 text-xs text-white/60">
            Open / standard tournament divisions configured by host.
          </div>
        )}
        <div className="rounded-xl bg-white/5 border border-white/10 p-4 text-xs text-white/80">
          <span className="text-[10px] font-bold uppercase tracking-wider text-white/50 block mb-1">
            Rules &amp; Format
          </span>
          {data.rulesSummary || "Standard BWF rules & scoring format."}
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#121D2B] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <StepHeading num={5} title="Cash Prize & Payouts" sub="Total pool & winner payout distribution" />
          <span className="rounded-full bg-coral/20 border border-coral/35 px-3 py-1 font-mono text-xs font-black text-coral">
            Total: ₹{data.prizePool.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <PrizeTile icon={<ChampionIcon />} label="Champion" amount={champion} tone="coral" />
          <PrizeTile icon={<RunnerUpIcon />} label="Runner-up" amount={runnerUp} tone="neutral" />
          <PrizeTile icon={<SemiFinalIcon />} label="Semi-finalists" amount={semiFinalists} tone="amber" />
        </div>
      </section>
    </div>
  );
}

function StepHeading({ num, title, sub, accent }: { num: number; title: string; sub: string; accent?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`w-7 h-7 rounded-lg font-black text-xs flex items-center justify-center shrink-0 ${
          accent ? "bg-coral text-navy" : "bg-white/10 text-white"
        }`}
      >
        {num}
      </div>
      <div>
        <h2 className="text-sm font-black text-white">{title}</h2>
        <p className="text-[11px] text-white/55">{sub}</p>
      </div>
    </div>
  );
}

function FieldBox({
  label,
  value,
  span2,
  large,
  accent,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  span2?: boolean;
  large?: boolean;
  accent?: boolean;
  mono?: boolean;
}) {
  return (
    <div className={`${span2 ? "sm:col-span-2" : ""} rounded-xl bg-white/5 border border-white/10 p-3.5`}>
      <span className="text-[10px] font-bold uppercase tracking-wider text-white/50 block">
        {label}
      </span>
      <div
        className={`mt-1 truncate ${large ? "text-sm font-bold text-white" : accent ? "font-bold text-coral" : mono ? "font-mono text-[11px] text-white/80" : "font-bold text-white"}`}
      >
        {value}
      </div>
    </div>
  );
}

function PrizeTile({
  icon,
  label,
  amount,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  amount: number;
  tone: "coral" | "neutral" | "amber";
}) {
  const styles =
    tone === "coral"
      ? "bg-coral/15 border-coral/35 text-coral"
      : tone === "amber"
      ? "bg-amber-500/10 border-amber-400/25 text-amber-300"
      : "bg-white/5 border-white/10 text-white/60";
  return (
    <div className={`rounded-xl border p-4 space-y-1.5 ${styles}`}>
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-[10px] font-black uppercase">{label}</span>
      </div>
      <span className="text-lg font-black font-mono text-white block">
        ₹{amount.toLocaleString("en-IN")}
      </span>
    </div>
  );
}
