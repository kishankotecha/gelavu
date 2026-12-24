"use client";

import React, { useEffect, useState } from "react";
import { ratingsApi } from "@/lib/api";

const LEVELS = [1, 2, 3, 4, 5];

export function PartnerRatingPrompt({
  registrations,
}: {
  registrations: Array<{
    tournamentId?: string;
    tournamentTitle: string;
    tournamentStatus?: string;
    partnerName?: string;
    partnerId?: string | null;
    category: string;
    status?: string;
  }>;
}) {
  const [active, setActive] = useState<{
    tournamentId: string;
    title: string;
    partnerName: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const skipKey = "gelavu_skip_partner_rating";

  useEffect(() => {
    let cancelled = false;
    const candidates = registrations.filter(
      (r) =>
        r.tournamentId &&
        r.partnerId &&
        /double/i.test(r.category) &&
        r.status !== "CANCELLED",
    );

    const findOpen = async () => {
      try {
        if (sessionStorage.getItem(skipKey) === "1") return;
      } catch {
        /* ignore */
      }
      for (const r of candidates) {
        const res = await ratingsApi.partnerBoard(r.tournamentId!);
        if (cancelled) return;
        if (res.ok && res.data?.prompt?.show && res.data.partner) {
          setActive({
            tournamentId: r.tournamentId!,
            title: r.tournamentTitle,
            partnerName: res.data.partner.name,
          });
          return;
        }
      }
    };

    void findOpen();
    return () => {
      cancelled = true;
    };
  }, [registrations]);

  if (!active || done) return null;

  const submit = async (skillScore: number) => {
    setSaving(true);
    setError(null);
    const board = await ratingsApi.partnerBoard(active.tournamentId);
    const subjectUserId = board.data?.partner?.userId;
    if (!subjectUserId) {
      setSaving(false);
      setError("Could not find your partner. Skip and continue.");
      return;
    }
    const res = await ratingsApi.submitPartner(active.tournamentId, {
      subjectUserId,
      skillScore,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error || "Could not save that partner note. You can skip.");
      return;
    }
    setDone(true);
  };

  return (
    <div className="rounded-2xl border border-[#E8E2D8] bg-white p-4 shadow-2xs space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-coral">
            Optional partner note
          </p>
          <p className="text-sm font-black text-slate-900 mt-1">
            How did {active.partnerName} play in {active.title}?
          </p>
          <p className="text-xs text-slate-500 mt-1">
            One tap. This stays on their player rating for later tournaments. Hosts still lead. Skip if you would rather not.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDone(true);
            try {
              sessionStorage.setItem(skipKey, "1");
            } catch {
              /* ignore */
            }
          }}
          className="text-[11px] font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          Skip
        </button>
      </div>
      {error && (
        <p className="text-xs font-semibold text-amber-800">{error}</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {LEVELS.map((score) => (
          <button
            key={score}
            type="button"
            disabled={saving}
            onClick={() => void submit(score)}
            className="rounded-full border border-slate-200 bg-[#FAF8F4] hover:border-coral px-3 py-1.5 text-xs font-extrabold text-slate-700 cursor-pointer disabled:opacity-50"
          >
            {score}
          </button>
        ))}
      </div>
    </div>
  );
}
