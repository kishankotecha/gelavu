"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Flame,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { ShareButton } from "@/components/common/ShareButton";
import type { NearbyTournament } from "@/types/nearby";
import { PartnerPoolModal } from "./PartnerPoolModal";

function SlotDots({
  total,
  filled,
  partners,
}: {
  total: number;
  filled: number;
  partners: number;
}) {
  return (
    <div
      role="img"
      aria-label={`${filled} of ${total} spots taken, ${partners} players looking for a partner, ${
        total - filled
      } spots open`}
      className="flex flex-wrap gap-1.5"
    >
      {Array.from({ length: total }, (_, i) => {
        const kind =
          i < filled - partners ? "in" : i < filled ? "partner" : "open";
        return (
          <span
            key={i}
            aria-hidden="true"
            className={`h-2.5 w-2.5 rounded-full transition-all duration-200 ${
              kind === "in"
                ? "bg-[#ffc300] shadow-[0_0_8px_rgba(255,195,0,0.55)]"
                : kind === "partner"
                ? "bg-[#6dff9c] shadow-[0_0_8px_rgba(109,255,156,0.55)]"
                : "border border-white/25 bg-white/[0.04]"
            }`}
          />
        );
      })}
    </div>
  );
}

interface Props {
  tournament?: NearbyTournament;
  t?: NearbyTournament;
  siblings: NearbyTournament[];
  onSelect: (id: string) => void;
}

export function MatchTicket({
  tournament,
  t: propT,
  siblings,
  onSelect,
}: Props) {
  const t = (tournament || propT)!;
  const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
  const [weekday, dayNum, month] = t.dateLabel.replace(",", "").split(" ");
  const open = t.slotsTotal - t.slotsFilled;

  return (
    <>
      <article
        aria-labelledby={`ticket-${t.id}`}
        className="relative h-full flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#13161f]/95 to-[#090b10] text-[#eef0f3] shadow-[0_24px_70px_rgba(0,0,0,0.55)] transition-all duration-300 hover:border-[#ffc300]/45 animate-[fade-up_0.35s_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        <div className="grid h-full md:grid-cols-[1fr_auto]">
          {/* Main Ticket Content */}
          <div className="flex flex-col justify-between space-y-4 p-5 sm:p-6">
            <div>
              {/* Category, Distance & Trust Badges */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffc300]/15 border border-[#ffc300]/35 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#ffc300]">
                  <Flame className="w-3.5 h-3.5 text-[#ffc300]" />
                  {t.series} · {t.distanceLabel}
                </span>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6dff9c] bg-[#6dff9c]/10 border border-[#6dff9c]/25 px-3 py-1 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#6dff9c]" />
                  100% Escrow Protected
                </span>
              </div>

              {/* Tournament Title */}
              <h3
                id={`ticket-${t.id}`}
                className="mt-3 text-2xl sm:text-[26px] font-bold tracking-tight text-white leading-[1.15]"
              >
                {t.title}
              </h3>

              {/* Venue & Time */}
              <ul className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#b4bac3]">
                <li className="flex items-center gap-1.5 font-semibold text-[#eef0f3]">
                  <MapPin className="h-4 w-4 shrink-0 text-[#ffc300]" aria-hidden="true" />
                  <span>
                    {t.venue}, {t.area}
                  </span>
                </li>
                <li className="flex items-center gap-1.5 text-[#b4bac3]">
                  <Clock className="h-4 w-4 shrink-0 text-[#9aa0a9]" aria-hidden="true" />
                  <span>{t.timeLabel}</span>
                </li>
              </ul>
            </div>

            {/* Format Pills */}
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#d6dae0]">
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1">
                {t.format}
              </span>
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1">
                Everyone plays at least {t.guaranteedMatches} matches
              </span>
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1">
                {t.courts}
              </span>
            </div>

            {/* Who's In & Live SlotDots Meter */}
            <div className="space-y-2.5 rounded-2xl bg-[#06070a]/70 p-3.5 border border-white/10">
              <div className="flex items-baseline justify-between gap-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#ffc300]" />
                  <span>Who&apos;s in</span>
                </h4>
                <p className="text-xs text-[#b4bac3]">
                  {t.slotsFilled} of {t.slotsTotal} ·{" "}
                  <strong className="text-[#ffc300] font-bold">
                    {open} {open === 1 ? "spot" : "spots"} open
                  </strong>
                </p>
              </div>

              <SlotDots
                total={t.slotsTotal}
                filled={t.slotsFilled}
                partners={t.partnersWanted}
              />

              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9aa0a9] pt-0.5">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#ffc300]" />
                  Registered
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#6dff9c]" />
                  Looking for partner
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full border border-white/30" />
                  Open
                </span>
              </p>
            </div>

            {/* Verified Host Note */}
            <div className="flex items-start gap-2.5 rounded-xl bg-white/[0.03] border border-white/10 p-3 text-xs sm:text-[13px]">
              {t.verified && (
                <BadgeCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#ffc300]"
                  aria-label="Verified host"
                />
              )}
              <p className="text-[#c7dad9] leading-snug">
                <strong className="text-white">{t.organizer}:</strong>{" "}
                {t.organizerNote}
              </p>
            </div>

            {/* Partner Matching Request Banner */}
            {t.partnersWanted > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ffc300]/30 bg-[#ffc300]/10 px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-1.5 font-mono font-bold text-[#ffc300]">
                  <Users className="h-3.5 w-3.5 text-[#ffc300]" />
                  {t.partnersWanted}{" "}
                  {t.partnersWanted === 1 ? "player is" : "players are"} looking for a partner
                </span>
                <button
                  type="button"
                  onClick={() => setIsPartnerModalOpen(true)}
                  className="font-mono font-bold text-[#0f1320] bg-[#ffc300] hover:bg-[#ebebeb] px-3 py-1 rounded-full text-[11px] transition-colors cursor-pointer"
                >
                  Pair up
                </button>
              </div>
            )}

            {/* Action Buttons: 1-Tap Entry, Details & Share */}
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <Link
                href={`/tournaments/${t.slug}/register`}
                className="group bg-[#ffc300] hover:bg-[#ebebeb] text-[#0f1320] h-10 px-6 text-xs sm:text-sm font-bold rounded-full transition-all duration-200 hover:-translate-y-0.5 shadow-md inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Enter · {t.entryLabel}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                href={`/tournaments/${t.slug}`}
                className="inline-flex h-10 items-center rounded-full border border-white/20 bg-white/[0.04] px-5 text-xs sm:text-sm font-semibold text-[#ebebeb] transition-colors hover:border-[#ffc300]/60 hover:bg-white/[0.08] cursor-pointer"
              >
                Details
              </Link>
              <ShareButton
                variant="pill"
                tone="light"
                title={t.title}
                text={`${t.title} · ${t.dateLabel} · ${t.venue}. Join me on Gelavu:`}
                path={`/tournaments/${t.slug}`}
              />
            </div>

            {/* Sibling Area Tournaments */}
            {siblings.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-xs">
                <span className="font-mono text-[#c7dad9]/70">Also in {t.area}:</span>
                {siblings.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelect(s.id)}
                    className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 font-mono text-[11px] font-semibold text-[#c7dad9] transition hover:border-[#ffc300] hover:text-[#ffc300] cursor-pointer"
                  >
                    {s.series} · {s.day}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Iconic Perforated Date Stub */}
          <div className="relative h-full flex flex-row items-center justify-center gap-3 border-t-2 border-dashed border-white/15 bg-[#06070a] px-5 py-4 md:w-32 md:flex-col md:justify-center md:gap-0.5 md:border-l-2 md:border-t-0 md:py-0 select-none">
            <span
              aria-hidden="true"
              className="absolute -top-3 hidden h-6 w-6 rounded-full border border-white/10 bg-[#06070a] md:block md:-left-3"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-3 hidden h-6 w-6 rounded-full border border-white/10 bg-[#06070a] md:block md:-left-3"
            />
            <p className="text-xs font-bold uppercase tracking-widest text-[#ffc300]">
              {weekday}
            </p>
            <p className="text-4xl sm:text-5xl font-extrabold tracking-tighter text-white leading-none my-1">
              {dayNum}
            </p>
            <p className="text-xs font-bold uppercase tracking-widest text-[#9aa0a9]">
              {month}
            </p>
          </div>
        </div>
      </article>

      {/* Partner Matching Pool Modal */}
      <PartnerPoolModal
        tournament={t}
        isOpen={isPartnerModalOpen}
        onClose={() => setIsPartnerModalOpen(false)}
      />
    </>
  );
}
