"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  MapPin,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Avatar } from "@/components/common/Avatar";
import type { PartnerMatchCandidate } from "./types";

interface PartnerSwipeDeckProps {
  candidates: PartnerMatchCandidate[];
  sport?: string;
  sendingId: string | null;
  onInvite: (candidate: PartnerMatchCandidate) => void;
}

const SWIPE_THRESHOLD = 105;

/**
 * Interactive Bumble-style swipe card stack for doubles partner discovery.
 * Supports pointer/touch dragging, action buttons, rewind, and keyboard arrows.
 */
export function PartnerSwipeDeck({
  candidates,
  sport = "BADMINTON",
  sendingId,
  onInvite,
}: PartnerSwipeDeckProps) {
  const isTeam = ["FUTSAL", "FOOTBALL", "BOX_CRICKET", "BASKETBALL_3X3", "VOLLEYBALL"].includes(sport);
  const [passedIds, setPassedIds] = useState<string[]>([]);
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDir, setExitDir] = useState<"left" | "right" | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);

  const remaining = candidates.filter((c) => !passedIds.includes(c.id));
  const current = remaining[0];
  const nextOne = remaining[1];
  const nextTwo = remaining[2];

  const triggerPass = useCallback(() => {
    if (!current || exitDir) return;
    setExitDir("left");
    window.setTimeout(() => {
      setPassedIds((prev) => [...prev, current.id]);
      setExitDir(null);
      setDragX(0);
      setDragY(0);
    }, 220);
  }, [current, exitDir]);

  const triggerInvite = useCallback(() => {
    if (!current || exitDir) return;
    if (current.pendingRequestId) return;
    setExitDir("right");
    window.setTimeout(() => {
      setExitDir(null);
      setDragX(0);
      setDragY(0);
      onInvite(current);
    }, 180);
  }, [current, exitDir, onInvite]);

  const handleRewind = useCallback(() => {
    setPassedIds((prev) => prev.slice(0, -1));
    setDragX(0);
    setDragY(0);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === "ArrowLeft") triggerPass();
      else if (e.key === "ArrowRight") triggerInvite();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [triggerPass, triggerInvite]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !startRef.current) return;
    setDragX(e.clientX - startRef.current.x);
    setDragY((e.clientY - startRef.current.y) * 0.25);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    startRef.current = null;
    if (dragX <= -SWIPE_THRESHOLD) {
      triggerPass();
    } else if (dragX >= SWIPE_THRESHOLD) {
      triggerInvite();
    } else {
      setDragX(0);
      setDragY(0);
    }
  };

  if (!current) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-white/15 bg-[#0d1016] p-8 text-center space-y-4 shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#ffc300]/15 border border-[#ffc300]/30 text-[#ffc300]">
          <Sparkles className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-bold text-white">You&apos;ve seen all matches</h3>
        <p className="text-sm text-[#b4bac3]">
          Rewind to review players again or switch category/tournament above.
        </p>
        {passedIds.length > 0 && (
          <button
            type="button"
            onClick={() => setPassedIds([])}
            className="inline-flex items-center gap-2 rounded-full bg-[#ffc300] hover:bg-white text-[#06070a] px-6 py-3 text-sm font-bold transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart Stack ({candidates.length})</span>
          </button>
        )}
      </div>
    );
  }

  const inviteRatio = Math.max(0, Math.min(1, dragX / SWIPE_THRESHOLD));
  const passRatio = Math.max(0, Math.min(1, -dragX / SWIPE_THRESHOLD));
  const activeTransform =
    exitDir === "left"
      ? "translate3d(-135%, 24px, 0) rotate(-14deg)"
      : exitDir === "right"
        ? "translate3d(135%, -16px, 0) rotate(14deg)"
        : `translate3d(${dragX}px, ${dragY}px, 0) rotate(${dragX * 0.045}deg)`;

  const sent = Boolean(current.pendingRequestId);
  const isSending = sendingId === current.id;

  return (
    <div className="mx-auto w-full max-w-[440px] select-none">
      {/* Progress indicator */}
      <div className="mb-4 flex items-center justify-between px-1 text-xs font-semibold text-[#9aa0a9]">
        <span>
          Player {candidates.length - remaining.length + 1} of {candidates.length}
        </span>
        <span className="text-[#ffc300]">{remaining.length} in stack</span>
      </div>

      {/* Stacked Card Deck */}
      <div className="relative min-h-[510px]">
        {/* Ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-[36px] bg-gradient-to-b from-[#ffc300]/10 via-[#192b88]/10 to-transparent blur-2xl"
        />

        {/* 3rd card */}
        {nextTwo && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-10 rounded-[28px] border border-white/10 bg-[#0b0e14] scale-[0.91] translate-y-6 opacity-45 transition-transform duration-300"
          />
        )}

        {/* 2nd card */}
        {nextOne && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-20 rounded-[28px] border border-white/12 bg-[#0d1016] scale-[0.955] translate-y-3 opacity-80 transition-transform duration-300"
          />
        )}

        {/* Active front card */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            transform: activeTransform,
            transition: isDragging
              ? "none"
              : "transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease",
            opacity: exitDir ? 0 : 1,
            touchAction: "pan-y",
          }}
          className="relative z-30 min-h-[510px] w-full rounded-[28px] border border-white/20 bg-gradient-to-b from-[#151b2e] via-[#0e121d] to-[#080a10] shadow-[0_28px_80px_rgba(0,0,0,0.72)] overflow-hidden flex flex-col justify-between cursor-grab active:cursor-grabbing"
        >
          {/* Directional swipe stamps */}
          {inviteRatio > 0.12 && (
            <div
              style={{ opacity: inviteRatio }}
              className="pointer-events-none absolute top-6 left-6 z-40 rounded-xl border-2 border-[#6dff9c] bg-[#06070a]/85 px-4 py-1.5 text-sm font-black uppercase tracking-widest text-[#6dff9c] -rotate-12"
            >
              INVITE ✓
            </div>
          )}
          {passRatio > 0.12 && (
            <div
              style={{ opacity: passRatio }}
              className="pointer-events-none absolute top-6 right-6 z-40 rounded-xl border-2 border-[#ff5c7a] bg-[#06070a]/85 px-4 py-1.5 text-sm font-black uppercase tracking-widest text-[#ff5c7a] rotate-12"
            >
              PASS ✕
            </div>
          )}

          {/* Top Profile Header */}
          <div className="p-6 pb-4 bg-gradient-to-b from-[#192b88]/30 to-transparent border-b border-white/10">
            <div className="flex items-start justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6dff9c]/15 border border-[#6dff9c]/35 px-3 py-1 text-xs font-bold text-[#6dff9c]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{current.compatibilityScore}% Match</span>
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-semibold text-[#eef0f3]">
                {isTeam
                  ? sport.replace(/_/g, " ")
                  : current.dominantHand === "LEFT"
                    ? "Left-hand"
                    : "Right-hand"}
              </span>
            </div>

            <div className="mt-5 flex items-center gap-4">
              <Avatar
                url={current.avatarUrl || undefined}
                name={current.name}
                size="lg"
                variant="monogram"
                className="shrink-0 ring-2 ring-[#ffc300]/70 shadow-[0_0_24px_rgba(255,195,0,0.2)]"
              />
              <div className="min-w-0">
                <h3 className="text-2xl font-bold tracking-tight text-white truncate">
                  {current.name}
                </h3>
                <p className="mt-1 text-sm text-[#c7dad9] flex items-center gap-1.5 truncate">
                  <MapPin className="w-4 h-4 text-[#ffc300] shrink-0" />
                  <span className="truncate">
                    {current.area
                      ? `${current.area}, ${current.cityName}`
                      : current.cityName}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Middle Skill & Fit Reasons */}
          <div className="flex-1 p-6 space-y-4">
            {current.hostSkillCount &&
            current.hostSkillCount > 0 &&
            current.hostSkillAvg != null ? (
              <div className="flex items-center gap-2.5 rounded-2xl bg-[#6dff9c]/10 border border-[#6dff9c]/25 px-4 py-3 text-sm font-semibold text-[#6dff9c]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  Host rated {Number(current.hostSkillAvg).toFixed(1)} / 5 ·{" "}
                  {current.genuineSkillLabel || current.verifiedTier}
                </span>
              </div>
            ) : current.genuineSkillSource && current.genuineSkillSource !== "SELF" ? (
              <div className="flex items-center gap-2.5 rounded-2xl bg-[#6dff9c]/10 border border-[#6dff9c]/25 px-4 py-3 text-sm font-semibold text-[#6dff9c]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  Career rated · {current.genuineSkillLabel || current.verifiedTier}
                </span>
              </div>
            ) : current.isRatingVerified ? (
              <div className="flex items-center gap-2.5 rounded-2xl bg-[#6dff9c]/10 border border-[#6dff9c]/25 px-4 py-3 text-sm font-semibold text-[#6dff9c]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {current.verifiedTier} · {current.rating} ELO ({current.matchesPlayed}{" "}
                  matches)
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-2xl bg-[#ffc300]/10 border border-[#ffc300]/25 px-4 py-3 text-sm font-semibold text-[#ffc300]">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Unrated · 0 platform matches</span>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9aa0a9]">
                Why you pair well
              </p>
              <div className="flex flex-wrap gap-2">
                {current.aiReasons.map((reason) => (
                  <span
                    key={reason}
                    className="rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-semibold text-[#eef0f3]"
                  >
                    {reason}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Bumble-Style Action Dock */}
          <div className="p-5 pt-3 border-t border-white/10 bg-[#07090e]/85 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleRewind}
              disabled={passedIds.length === 0}
              aria-label="Rewind previous player"
              className="grid h-12 w-12 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-[#b4bac3] hover:border-[#ffc300] hover:text-[#ffc300] disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={triggerPass}
              aria-label="Pass player"
              className="grid h-14 w-14 place-items-center rounded-full border border-[#ff5c7a]/40 bg-[#ff5c7a]/10 text-[#ff5c7a] hover:bg-[#ff5c7a] hover:text-white transition-all hover:scale-105 cursor-pointer"
            >
              <X className="h-6 w-6" />
            </button>

            <button
              type="button"
              onClick={triggerInvite}
              disabled={sent || isSending}
              className={`h-14 px-7 inline-flex items-center justify-center gap-2 rounded-full text-sm font-bold transition-all cursor-pointer ${
                sent
                  ? "bg-[#6dff9c]/15 text-[#6dff9c] border border-[#6dff9c]/35 cursor-default"
                  : "bg-gradient-to-r from-[#ffc300] to-[#ff9f00] hover:brightness-110 text-[#06070a] shadow-[0_10px_28px_rgba(255,180,0,0.3)] hover:scale-105 disabled:opacity-50"
              }`}
            >
              {sent ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Invite Sent</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>{isSending ? "Sending..." : "Invite"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <p className="mt-8 text-center text-xs text-[#7c828c]">
        Drag card left to pass · right to invite · or use ← / → arrow keys
      </p>
    </div>
  );
}
