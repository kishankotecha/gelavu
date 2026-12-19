"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, MessageSquareHeart, ShieldCheck, Star, X } from "lucide-react";
import { feedbackApi, type FeedbackProblemCategory } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { CourtLines } from "@/features/host/courts/MiniCourt";

const MOOD_REACTIONS: Record<
  number,
  { emoji: string; label: string; sub: string; badgeCls: string }
> = {
  1: {
    emoji: "😤",
    label: "Rough Day",
    sub: "Ouch — tell us what threw off the vibe.",
    badgeCls: "bg-rose-50 text-rose-600 border-rose-200",
  },
  2: {
    emoji: "😬",
    label: "Off the Mark",
    sub: "Close, but something held the day back.",
    badgeCls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  3: {
    emoji: "😐",
    label: "Fair Play",
    sub: "Decent run! A few tweaks would make it ace.",
    badgeCls: "bg-[#F4F4F5] text-[#0A0A0A] border-[#E4E4E7]",
  },
  4: {
    emoji: "🔥",
    label: "Clutch Run!",
    sub: "Strong event! Almost 5-star perfection.",
    badgeCls: "bg-[#E9FFF7] text-[#087A58] border-[#3BF0B0]/50",
  },
  5: {
    emoji: "🏆",
    label: "MVP Vibes!",
    sub: "Pure championship energy. Everything clicked!",
    badgeCls: "bg-[#E9FFF7] text-[#087A58] border-[#3BF0B0]/50",
  },
};

const PLAYER_ISSUES: Array<{ value: FeedbackProblemCategory; label: string }> = [
  { value: "COURTS_SCHEDULING", label: "Venues & Wait Times" },
  { value: "UMPIRING_SCORING", label: "Officiating & Live Score" },
  { value: "PAYMENTS_REFUNDS", label: "Payments & Split UPI" },
  { value: "MATCHMAKING_PARTNERS", label: "Partner Matchmaking" },
  { value: "REGISTRATION_UX", label: "App & Check-In Flow" },
];

const HOST_ISSUES: Array<{ value: FeedbackProblemCategory; label: string }> = [
  { value: "COURTS_SCHEDULING", label: "Venue Queue & Fixtures" },
  { value: "UMPIRING_SCORING", label: "QR Scorers & Voice AI" },
  { value: "PAYMENTS_REFUNDS", label: "Razorpay & Escrow Payouts" },
  { value: "REGISTRATION_UX", label: "Entries, Draws & Slots" },
];

const TAGS_BY_CONTEXT: Record<"PLAYER" | "HOST", { positive: string[]; critical: string[] }> = {
  PLAYER: {
    positive: [
      "Split UPI Was Clutch",
      "Zero-Wait Matches",
      "Live Scoreboard Rocked",
      "Fair Skill Pairing",
      "Breezy Check-In",
    ],
    critical: [
      "Long Match Delays",
      "Confusing Venue Call",
      "Score Sync Lagged",
      "Refund Timeline Unclear",
      "Partner No-Show",
    ],
  },
  HOST: {
    positive: [
      "Zero-Paper QR Scorers",
      "Instant Auto Brackets",
      "Smooth Venue Consolidation",
      "Fast Player Checkouts",
      "Quick Slot Approvals",
    ],
    critical: [
      "Venue Noise Hurt Voice AI",
      "Settlement ETA Unclear",
      "Bracket Edits Felt Tricky",
      "Late Player Check-Ins",
      "Schedule Bottleneck",
    ],
  },
};

export interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
  roleSource: "PLAYER" | "HOST";
  scope: "TOURNAMENT" | "PLATFORM";
  tournamentId?: string | null;
  tournamentTitle?: string | null;
  initialRating?: number;
  onSubmitted?: (tournamentId?: string | null) => void;
}

export function FeedbackSheetModal({
  open,
  onClose,
  roleSource,
  scope,
  tournamentId = null,
  tournamentTitle = null,
  initialRating = 5,
  onSubmitted,
}: FeedbackModalProps) {
  const { showToast } = useToast();
  const [rating, setRating] = useState(initialRating);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [category, setCategory] = useState<FeedbackProblemCategory>(
    initialRating >= 4 ? "PRAISE_NONE" : "COURTS_SCHEDULING"
  );
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setRating(initialRating);
      setCategory(initialRating >= 4 ? "PRAISE_NONE" : "COURTS_SCHEDULING");
      setSelectedTags([]);
      setComment("");
      setDone(false);
    }
  }, [open, initialRating]);

  if (!open) return null;

  const activeStar = hoveredStar ?? rating;
  const isPositive = rating >= 4;
  const mood = MOOD_REACTIONS[activeStar] || MOOD_REACTIONS[5];
  const issueOptions = roleSource === "HOST" ? HOST_ISSUES : PLAYER_ISSUES;
  const tagPool = isPositive
    ? TAGS_BY_CONTEXT[roleSource].positive
    : TAGS_BY_CONTEXT[roleSource].critical;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 4 ? [...prev, tag] : prev
    );
  };

  const handleSelectRating = (star: number) => {
    setRating(star);
    setSelectedTags([]);
    if (star >= 4) {
      setCategory("PRAISE_NONE");
    } else if (category === "PRAISE_NONE") {
      setCategory("COURTS_SCHEDULING");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await feedbackApi.submit({
      tournamentId,
      roleSource,
      scope,
      rating,
      problemCategory: isPositive ? "PRAISE_NONE" : category,
      tags: selectedTags,
      comment: comment.trim(),
    });
    setSubmitting(false);

    if (!res.ok || !res.data?.submitted) {
      showToast(res.error || "Could not submit feedback. Please try again.", "error");
      return;
    }

    setDone(true);
    onSubmitted?.(tournamentId);
    showToast("Feedback locked in! Appreciate you.", "success");
    setTimeout(() => {
      onClose();
    }, 1100);
  };

  const headline =
    scope === "TOURNAMENT" && tournamentTitle
      ? tournamentTitle
      : "How's Gelavu treating your game?";

  const subHeadline =
    scope === "TOURNAMENT" && tournamentTitle
      ? roleSource === "HOST"
        ? "How did hosting this tournament go?"
        : "How was your matchday experience?"
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 sm:p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full sm:max-w-[500px] overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-[#E4E4E7] bg-white shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Obsidian Header with CourtLines Watermark */}
        <div className="relative overflow-hidden bg-[#0A0A0A] px-6 py-5 text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#FF5A47]/25 blur-2xl"
          />
          <svg
            aria-hidden
            viewBox="-7 -7 148 75"
            className="pointer-events-none absolute -right-8 top-1/2 h-[170%] w-auto -translate-y-1/2 opacity-[0.08]"
          >
            <CourtLines width={0.8} />
            <line x1="67" y1="-3" x2="67" y2="64" stroke="#fff" strokeWidth="1.4" />
          </svg>

          <div className="relative flex items-start justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3BF0B0]/30 bg-[#3BF0B0]/10 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.16em] text-[#3BF0B0]">
                {roleSource === "HOST" ? "Host Review" : "Player Review"}
              </span>
              <h2 className="cb-display text-lg sm:text-xl font-black leading-snug text-white">
                {headline}
              </h2>
              {subHeadline && (
                <p className="text-xs font-medium text-white/70">{subHeadline}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Discard and close"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {done ? (
          <div className="px-6 py-12 text-center space-y-3">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#E9FFF7] text-[#087A58] shadow-inner">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h3 className="cb-display text-xl font-black text-[#0A0A0A]">
              Scorecard Locked In!
            </h3>
            <p className="mx-auto max-w-xs text-xs font-medium text-[#6B6B70] leading-relaxed">
              Your {rating}-star review just landed with the Gelavu team. Thanks for keeping the game sharp!
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
            {/* Step 1: Expressive Reaction Bar */}
            <div className="rounded-2xl border border-[#E4E4E7] bg-[#F6F6F4] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.14em] text-[#6B6B70]">
                  Tap Your Call
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${mood.badgeCls}`}
                >
                  <span>{mood.emoji}</span>
                  <span>{mood.label}</span>
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = activeStar >= star;
                  const isExact = activeStar === star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoveredStar(star)}
                      onMouseLeave={() => setHoveredStar(null)}
                      onClick={() => handleSelectRating(star)}
                      className={`group flex flex-col items-center justify-center gap-1 rounded-2xl border-2 py-2.5 transition-all cursor-pointer ${
                        isExact
                          ? "border-[#FF5A47] bg-white text-[#FF5A47] shadow-md scale-[1.04]"
                          : filled
                            ? "border-[#FF5A47]/40 bg-white text-[#FF5A47]"
                            : "border-transparent bg-white/70 text-[#A1A1AA] hover:border-[#E4E4E7]"
                      }`}
                    >
                      <Star
                        className={`h-5 w-5 transition-transform group-hover:scale-110 ${
                          filled ? "fill-[#FF5A47]" : ""
                        }`}
                      />
                      <span className="text-[10px] font-black tabular-nums">{star}★</span>
                    </button>
                  );
                })}
              </div>

              <p className="text-center text-xs font-semibold text-[#6B6B70]">{mood.sub}</p>
            </div>

            {/* Step 2 (Only if <= 3 stars): Pinpoint Where Things Fell Short */}
            {!isPositive && (
              <div className="space-y-2">
                <span className="block text-[10px] font-black uppercase tracking-[0.14em] text-[#6B6B70]">
                  What tripped things up?
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {issueOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCategory(opt.value)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                        category === opt.value
                          ? "border-[#0A0A0A] bg-[#0A0A0A] text-white shadow-xs"
                          : "border-[#E4E4E7] bg-white text-[#6B6B70] hover:border-[#0A0A0A]/40 hover:text-[#0A0A0A]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2B: Playful Highlight / Friction Tags */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-[0.14em] text-[#6B6B70]">
                  {isPositive ? "What nailed it? (Optional)" : "Quick callouts (Optional)"}
                </span>
                <span className="text-[10px] font-semibold text-[#A1A1AA]">Pick up to 4</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tagPool.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold border transition-all cursor-pointer ${
                        active
                          ? isPositive
                            ? "border-[#087A58] bg-[#E9FFF7] text-[#087A58]"
                            : "border-[#FF5A47] bg-[#FFF7F5] text-[#FF5A47]"
                          : "border-[#E4E4E7] bg-white text-[#6B6B70] hover:border-[#0A0A0A]/40"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Optional Written Note */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-black uppercase tracking-[0.14em] text-[#6B6B70]">
                  Drop the tea (Optional)
                </label>
                <span className="text-[10px] font-semibold text-[#A1A1AA] tabular-nums">
                  {comment.length}/400
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={400}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  isPositive
                    ? "Tell us what made you grin today so we do more of it..."
                    : "Tell us what got on your nerves so our team can fix it fast..."
                }
                className="w-full rounded-xl border-2 border-[#E4E4E7] bg-[#F6F6F4] p-3 text-sm font-medium text-[#0A0A0A] placeholder:text-[#6B6B70] focus:bg-white focus:border-[#0A0A0A] focus:outline-none transition-colors"
              />
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-[1fr_2fr] gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onClose}
                  className="h-12 rounded-xl border-2 border-[#E4E4E7] bg-white text-xs font-extrabold text-[#6B6B70] hover:border-[#0A0A0A] hover:text-[#0A0A0A] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 rounded-xl bg-[#FF5A47] text-sm font-black text-white hover:bg-[#e94b39] transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {submitting ? "Sending Call..." : "Send Review"}
                </button>
              </div>
              <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#6B6B70]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#087A58]" />
                Goes straight to the Gelavu team — zero spam
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

interface FeedbackTriggerButtonProps {
  roleSource: "PLAYER" | "HOST";
  scope: "TOURNAMENT" | "PLATFORM";
  tournamentId?: string | null;
  tournamentTitle?: string | null;
  buttonLabel?: string;
  className?: string;
  onSubmitted?: (tournamentId?: string | null) => void;
}

export function FeedbackTriggerButton({
  roleSource,
  scope,
  tournamentId = null,
  tournamentTitle = null,
  buttonLabel,
  className = "",
  onSubmitted,
}: FeedbackTriggerButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ||
          "inline-flex items-center gap-2 rounded-xl border-2 border-[#E4E4E7] bg-white px-4 py-2.5 text-xs font-extrabold text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors cursor-pointer"
        }
      >
        <MessageSquareHeart className="h-4 w-4 text-[#FF5A47]" />
        <span>
          {buttonLabel ||
            (scope === "TOURNAMENT" ? "Rate Event" : "Share Feedback")}
        </span>
      </button>

      <FeedbackSheetModal
        open={open}
        onClose={() => setOpen(false)}
        roleSource={roleSource}
        scope={scope}
        tournamentId={tournamentId}
        tournamentTitle={tournamentTitle}
        onSubmitted={onSubmitted}
      />
    </>
  );
}

interface InlineStarFeedbackPromptProps {
  roleSource: "PLAYER" | "HOST";
  tournamentId: string;
  tournamentTitle: string;
  eyebrow?: string;
  subtitle?: string;
  onSubmitted?: (tournamentId?: string | null) => void;
  onDismiss?: () => void;
}

/**
 * Playful 1-tap inline star prompt:
 * Clicking any star opens the adaptive feedback sheet pre-selected to that exact star.
 */
export function InlineStarFeedbackPrompt({
  roleSource,
  tournamentId,
  tournamentTitle,
  eyebrow = "Matchday Wrapped",
  subtitle,
  onSubmitted,
  onDismiss,
}: InlineStarFeedbackPromptProps) {
  const [open, setOpen] = useState(false);
  const [pickedStar, setPickedStar] = useState(5);
  const [hovered, setHovered] = useState<number | null>(null);

  const handleStarTap = (star: number) => {
    setPickedStar(star);
    setOpen(true);
  };

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl border-2 border-[#E4E4E7] bg-white p-5 shadow-[0_4px_20px_-8px_rgba(10,10,10,0.08)]">
        <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#FF5A47] via-amber-400 to-[#3BF0B0]" />

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss prompt"
            className="absolute right-4 top-4 grid h-7 w-7 place-items-center rounded-full bg-[#F4F4F5] text-[#6B6B70] hover:bg-[#E4E4E7] hover:text-[#0A0A0A] transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-6 pt-1">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9FFF7] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-[#087A58]">
              {eyebrow}
            </span>
            <h3 className="text-base font-black text-[#0A0A0A]">
              {roleSource === "HOST"
                ? `You wrapped ${tournamentTitle}! How did Gelavu hold up?`
                : `Matchday wrapped at ${tournamentTitle}! How was it?`}
            </h3>
            <p className="text-xs font-medium text-[#6B6B70]">
              {subtitle ||
                "Tap a star to drop quick feedback — takes 10 seconds."}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = (hovered ?? 0) >= star;
              return (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => handleStarTap(star)}
                  aria-label={`Rate ${star} stars`}
                  className="grid h-11 w-11 place-items-center rounded-2xl border-2 border-[#E4E4E7] bg-[#F6F6F4] transition-all hover:border-[#FF5A47] hover:bg-[#FFF7F5] hover:scale-105 cursor-pointer"
                >
                  <Star
                    className={`h-5 w-5 transition-colors ${
                      active ? "fill-[#FF5A47] text-[#FF5A47]" : "text-[#A1A1AA]"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <FeedbackSheetModal
        open={open}
        onClose={() => setOpen(false)}
        roleSource={roleSource}
        scope="TOURNAMENT"
        tournamentId={tournamentId}
        tournamentTitle={tournamentTitle}
        initialRating={pickedStar}
        onSubmitted={onSubmitted}
      />
    </>
  );
}
