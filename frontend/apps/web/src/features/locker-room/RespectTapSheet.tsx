"use client";

import React, { useState } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { RESPECT_TAGS } from "@/data/locker-room";
import type { RespectTagId } from "@/types/locker-room";
import { saveRespectVote } from "@/lib/lockerRoomStore";
import { useToast } from "@/components/ui/toast";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  matchId: string;
  matchTitle: string;
  players: Array<{ id: string; name: string }>;
}

export function RespectTapSheet({
  isOpen,
  onClose,
  matchId,
  matchTitle,
  players,
}: Props) {
  const { showToast } = useToast();
  const [activeId, setActiveId] = useState(players[0]?.id ?? "");
  const [selected, setSelected] = useState<RespectTagId[]>([]);
  const [savedFor, setSavedFor] = useState<Record<string, RespectTagId[]>>({});

  if (!isOpen) return null;

  const activePlayer = players.find((p) => p.id === activeId) || players[0];

  const toggle = (id: RespectTagId) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const submit = () => {
    if (!activePlayer || selected.length === 0) {
      showToast("Pick up to 2 Respect tags for this player", "info");
      return;
    }
    saveRespectVote({
      matchId,
      targetPlayerId: activePlayer.id,
      tags: selected,
      at: new Date().toISOString(),
    });
    setSavedFor((prev) => ({ ...prev, [activePlayer.id]: selected }));
    showToast(`Respect saved for ${activePlayer.name}`, "success");
    setSelected([]);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-navy/80 backdrop-blur-sm"
        aria-label="Close Respect sheet"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#121A24] text-white shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 border-b border-white/10">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-coral">
              Respect · post-match
            </p>
            <h2 className="font-rogenz text-2xl font-bold tracking-wide mt-1">
              How were they on court?
            </h2>
            <p className="text-xs text-cream/60 mt-1 max-w-sm">
              Only people you played can rate. Tap up to 2 tags. No free text. No
              public negatives.
            </p>
            <p className="text-[11px] text-white/40 mt-2 font-medium">{matchTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full border border-white/10 bg-white/5 flex items-center justify-center hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {players.map((p) => {
              const done = Boolean(savedFor[p.id]?.length);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActiveId(p.id);
                    setSelected(savedFor[p.id] ?? []);
                  }}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors",
                    activeId === p.id
                      ? "bg-coral text-navy border-coral"
                      : "bg-white/5 text-cream/80 border-white/10 hover:bg-white/10"
                  )}
                >
                  {done ? "✓ " : ""}
                  {p.name}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2">
            {RESPECT_TAGS.map((tag) => {
              const on = selected.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggle(tag.id)}
                  className={cn(
                    "rounded-2xl border px-4 py-3 text-left transition-all",
                    on
                      ? "border-coral bg-coral/15"
                      : "border-white/10 bg-white/5 hover:border-white/20"
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{tag.label}</span>
                    {on && <Check className="w-4 h-4 text-coral" />}
                  </span>
                  <span className="block text-[11px] text-cream/55 mt-0.5">
                    {tag.blurb}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-white/10 bg-navy/50 p-3 text-[11px] text-cream/60 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Private “report a problem” stays with the host and Gelavu only.
              Public badges unlock after <strong className="text-white">5 ratings</strong> from{" "}
              <strong className="text-white">3 different opponents</strong>.
            </span>
          </div>

          <button
            type="button"
            onClick={submit}
            className="btn-cta w-full py-3.5 text-sm font-black"
          >
            Save Respect for {activePlayer?.name || "player"}
          </button>
        </div>
      </div>
    </div>
  );
}