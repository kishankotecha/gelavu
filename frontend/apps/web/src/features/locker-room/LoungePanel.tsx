"use client";

import React, { useEffect, useState } from "react";
import { Clock, Lock, Send, ShieldCheck } from "lucide-react";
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

const PHONE_OR_LINK_RE = /(\+?\d[\d\s\-()]{6,}\d|https?:\/\/|www\.|wa\.me|t\.me|@\w+)/i;

export function LoungePanel({
  tournamentId = "demo-bengaluru-open",
  tournamentTitle = "Bengaluru Open · Matchday Lounge",
  closesInLabel = "Auto-closes 48h after final",
}: Props) {
  const { showToast } = useToast();
  const [sent, setSent] = useState<string[]>([]);
  const [feed, setFeed] = useState(DEMO_LOUNGE_MESSAGES);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    setSent(getLoungePhrasesSent(tournamentId));
  }, [tournamentId]);

  const pushMessage = (text: string, phraseId = "custom") => {
    setFeed((prev) => [
      ...prev,
      {
        id: `local-${Date.now()}`,
        author: "You",
        phraseId,
        text,
        at: new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isYou: true,
      },
    ]);
  };

  const sendPhrase = (phraseId: string) => {
    const phrase = LOUNGE_PHRASES.find((p) => p.id === phraseId);
    if (!phrase) return;
    if (sent.filter((id) => id === phraseId).length >= 2) {
      showToast("Quick-tap limit: same phrase twice max in this Lounge.", "info");
      return;
    }
    appendLoungePhrase(tournamentId, phraseId);
    setSent((prev) => [...prev, phraseId]);
    pushMessage(phrase.label, phraseId);
  };

  const handleCustomSend = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    if (PHONE_OR_LINK_RE.test(clean)) {
      showToast(
        "Safety Guard: Phone numbers, handles, and external links are blocked in the Lounge.",
        "error"
      );
      return;
    }
    pushMessage(clean);
    setDraft("");
  };

  return (
    <div className="rounded-[24px] border border-[#E4E4E7] bg-white overflow-hidden shadow-xs">
      {/* WhatsApp-clean Header */}
      <div className="bg-[#0A0A0A] px-5 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#3BF0B0] animate-pulse" />
            <span className="text-[11px] font-black uppercase tracking-[0.14em] text-[#3BF0B0]">
              Verified Players Only
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-black text-white mt-0.5">
            {tournamentTitle}
          </h3>
          <p className="text-xs text-white/70 flex items-center gap-1.5 mt-0.5">
            <Lock className="w-3.5 h-3.5 text-[#FF5A47]" />
            Only confirmed players &amp; the host can see or post here
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white/90 self-start sm:self-auto">
          <Clock className="w-3.5 h-3.5 text-[#FF5A47]" />
          {closesInLabel}
        </span>
      </div>

      {/* Chat Stream */}
      <div className="bg-[#F6F6F4] px-4 sm:px-6 py-4 space-y-2.5 max-h-[320px] overflow-y-auto">
        {feed.map((m) => (
          <div
            key={m.id}
            className={cn(
              "rounded-2xl px-4 py-2.5 max-w-[85%] shadow-2xs",
              m.isYou
                ? "ml-auto bg-[#0A0A0A] text-white rounded-br-sm"
                : "bg-white border border-[#E4E4E7] text-[#0A0A0A] rounded-bl-sm"
            )}
          >
            <div className="flex items-center justify-between gap-3 mb-0.5">
              <span
                className={cn(
                  "text-[11px] font-extrabold",
                  m.isYou ? "text-[#3BF0B0]" : "text-[#FF5A47]"
                )}
              >
                {m.author}
              </span>
              <span
                className={cn(
                  "text-[10px] font-mono",
                  m.isYou ? "text-white/50" : "text-[#6B6B70]"
                )}
              >
                {m.at}
              </span>
            </div>
            <p className="text-sm font-medium leading-snug">{m.text}</p>
          </div>
        ))}
      </div>

      {/* Quick Phrases + Safe Input */}
      <div className="p-4 sm:p-5 bg-white border-t border-[#E4E4E7] space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {LOUNGE_PHRASES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => sendPhrase(p.id)}
              className="rounded-full border border-[#E4E4E7] bg-[#F6F6F4] hover:border-[#0A0A0A] hover:bg-white px-3 py-1.5 text-xs font-bold text-[#0A0A0A] transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleCustomSend} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message your matchday lobby (no phone numbers or links)..."
            className="flex-1 h-11 rounded-xl border border-[#E4E4E7] bg-[#F6F6F4] px-3.5 text-sm font-medium text-[#0A0A0A] placeholder:text-[#6B6B70] focus:bg-white focus:border-[#0A0A0A] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#FF5A47] hover:bg-[#e94b39] text-white transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>

        <p className="flex items-center gap-1.5 text-xs font-medium text-[#6B6B70]">
          <ShieldCheck className="h-4 w-4 text-[#087A58] shrink-0" />
          Anti-Spam &amp; Anti-Leak active: phone numbers and external links are automatically blocked.
        </p>
      </div>
    </div>
  );
}
