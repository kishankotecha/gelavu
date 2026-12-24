"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { X, Users, ArrowRight, Sparkles } from "lucide-react";
import type { NearbyTournament } from "@/types/nearby";

interface PartnerPoolModalProps {
  tournament: NearbyTournament | null;
  isOpen: boolean;
  onClose: () => void;
}

export function PartnerPoolModal({ tournament, isOpen, onClose }: PartnerPoolModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !tournament) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-line bg-surface shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-ink"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-line p-5 sm:p-6 bg-paper">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent-strong">
              <Users className="h-4 w-4" />
              <span>Suggested doubles partners</span>
            </div>
            <h2 className="mt-1 font-rogenz text-2xl sm:text-3xl font-normal text-ink">
              {tournament.title}
            </h2>
            <p className="mt-1 text-xs text-muted">
              {tournament.dateLabel} · {tournament.venue}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2.5 -mr-1 text-muted hover:bg-black/5 hover:text-ink transition cursor-pointer flex items-center justify-center shrink-0"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          <p className="text-xs text-muted leading-relaxed">
            Gelavu suggests career-matched partners for this event. You choose a player, send an invite, and they must accept. Nobody is auto-assigned.
          </p>
          <Link
            href="/partner-finder"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-bold text-white"
          >
            See suggested partners
          </Link>

          <div className="rounded-2xl border border-dashed border-line bg-paper p-4 text-center sm:text-left sm:flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-bold text-ink">
                <Sparkles className="h-3.5 w-3.5 text-coral" />
                <span>Prefer a host skill-banded draw?</span>
              </div>
              <p className="text-[11px] text-muted">
                Register solo for Host Random Draw Doubles. The host pairs leftover players inside genuine skill bands.
              </p>
            </div>
            <Link
              href={`/tournaments/${tournament.slug}/register?category=BLIND_DRAW_DOUBLES`}
              className="mt-2.5 sm:mt-0 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-paper transition cursor-pointer"
            >
              <span>Host Random Draw</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
