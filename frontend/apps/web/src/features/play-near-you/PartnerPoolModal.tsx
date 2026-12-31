"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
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

  if (!isOpen || !tournament || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/75 backdrop-blur-md animate-[fade-up_0.2s_ease_both]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-white/15 bg-gradient-to-br from-[#13161f] to-[#090b10] shadow-[0_32px_90px_rgba(0,0,0,0.75)] overflow-hidden text-[#eef0f3]"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-white/10 p-5 sm:p-6 bg-white/[0.02]">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#ffc300]">
              <Users className="h-4 w-4" />
              <span>Suggested doubles partners</span>
            </div>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {tournament.title}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#9aa0a9]">
              {tournament.dateLabel} · {tournament.venue}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2.5 -mr-1 text-[#9aa0a9] hover:bg-white/10 hover:text-white transition cursor-pointer flex items-center justify-center shrink-0"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <p className="text-sm text-[#b4bac3] leading-relaxed">
            Gelavu suggests career-matched partners for this event. You choose a player, send an invite, and they must accept. Nobody is auto-assigned.
          </p>

          <div>
            <Link
              href="/partner-finder"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#ffc300] hover:bg-white px-6 text-sm font-bold text-[#06070a] transition-colors"
            >
              <span>See suggested partners</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-4 sm:p-5 text-center sm:text-left sm:flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm font-bold text-white">
                <Sparkles className="h-4 w-4 text-[#ffc300]" />
                <span>Prefer a host skill-banded draw?</span>
              </div>
              <p className="text-xs text-[#9aa0a9] leading-relaxed">
                Register solo for Host Random Draw Doubles. The host pairs leftover players inside genuine skill bands.
              </p>
            </div>
            <Link
              href={`/tournaments/${tournament.slug}/register?category=BLIND_DRAW_DOUBLES`}
              className="mt-3 sm:mt-0 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.05] px-4 py-2.5 text-xs font-bold text-[#eef0f3] hover:border-[#ffc300] hover:text-[#ffc300] transition cursor-pointer"
            >
              <span>Host Random Draw</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
