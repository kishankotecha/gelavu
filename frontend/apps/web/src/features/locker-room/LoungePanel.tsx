"use client";

import React, { useEffect, useState } from "react";
import { Clock, Lock, MessageSquareWarning, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DEMO_LOUNGE_MESSAGES,
  LOUNGE_PHRASES,
} from "@/data/locker-room";
import {
  appendLoungePhrase,
  getLoungePhrasesSent,
} from "@/lib/lockerRoomStore";
import { useToast } from "@/components/ui/toast";

interface Props {
  tournamentId?: string;
  tournamentTitle?: string;
  closesInLabel?: string;
}

export function LoungePanel({
  tournamentId = "demo-bengaluru-open",
  tournamentTitle = "Bengaluru Open · Confirmed players only",
  closesInLabel = "Closes 48h after the final",
}: Props) {
  const { showToast } = useToast();
  const [sent, setSent] = useState<string[]>([]);
  const [feed, setFeed] = useState(DEMO_LOUNGE_MESSAGES);

  useEffect(() => {
    setSent(getLoungePhrasesSent(tournamentId));
  }, [tournamentId]);

  const sendPhrase = (phraseId: string) => {
    const phrase = LOUNGE_PHRASES.find((p) => p.id === phraseId);
    if (!phrase) return;
    if (sent.filter((id) => id === phraseId).length >= 2) {
      showToast("Rate limit: same phrase twice max in this Lounge", "info");
      return;
    }
    appendLoungePhrase(tournamentId, phraseId);
    setSent((prev) => [...prev, phraseId]);
    setFeed((prev) => [
      ...prev,
      {
        id: `local-${Date.now()}`,
        author: "You",
        phraseId,
        text: phrase.label,
        at: new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isYou: true,
      },
    ]);
    showToast("Phrase sent to the Lounge", "success");
  };

  return (
    <div className="rounded-[28px] border border-white/10 bg-[#121A24] overflow-hidden shadow-2xl">
      <div className="px-5 sm:px-6 py-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-coral">
            The Lounge
          </p>
          <h3 className="font-rogenz text-2xl font-bold tracking-wide text-white mt-1">
            {tournamentTitle}
          </h3>
          <p className="text-xs text-cream/55 mt-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            Confirmed players + host only · no strangers
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-cream/70">
          <Clock className="w-3.5 h-3.5 text-coral" />
          {closesInLabel}
        </span>
      </div>

      <div className="px-5 sm:px-6 py-4 space-y-3 max-h-[280px] overflow-y-auto">
        {feed.map((m) => (
          <div
            key={m.id}
            className={cn(
              "rounded-2xl border px-3.5 py-2.5 max-w-[92%]",
              m.isYou
                ? "ml-auto border-coral/40 bg-coral/10"
                : "border-white/10 bg-white/5"
            )}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-bold text-white/80">{m.author}</span>
              <span className="text-[10px] font-mono text-white/35">{m.at}</span>
            </div>
            <p className="text-sm text-cream/90">{m.text}</p>
          </div>
        ))}
      </div>

      <div className="px-5 sm:px-6 pb-5 pt-2 border-t border-white/10 space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-white/45">
          Quick phrases only (v1)
        </p>
        <div className="flex flex-wrap gap-2">
          {LOUNGE_PHRASES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => sendPhrase(p.id)}
              className="rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-bold text-cream transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="rounded-2xl border border-dashed border-white/15 bg-navy/40 p-3 text-[11px] text-cream/55 flex items-start gap-2">
          <MessageSquareWarning className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>
            Free text stays locked until later — and only to your actual partner
            / opponents. Links and phone numbers are blocked.{" "}
            <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
              <Shield className="w-3 h-3" /> Report & mute always available
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}