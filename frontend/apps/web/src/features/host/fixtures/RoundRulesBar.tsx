"use client";

import React, { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Select } from "../courts/Select";

export function RoundRulesBar({
  rounds,
  roundRules,
  onApplyRoundRule,
}: {
  rounds: string[];
  roundRules: Record<string, { pointsPerSet: number; bestOfSets: number }>;
  onApplyRoundRule: (round: string, pointsPerSet: 11 | 15 | 21, bestOfSets: 1 | 3) => Promise<void>;
}) {
  const uniqueRounds = useMemo(() => Array.from(new Set(rounds.filter(Boolean))), [rounds]);
  const [selectedRound, setSelectedRound] = useState(uniqueRounds[0] || "");
  const [points, setPoints] = useState<11 | 15 | 21>(21);
  const [sets, setSets] = useState<1 | 3>(3);
  const [saving, setSaving] = useState(false);

  if (uniqueRounds.length === 0) return null;
  const activeRound = selectedRound && uniqueRounds.includes(selectedRound) ? selectedRound : uniqueRounds[0];
  const currentRule = roundRules[activeRound];

  const handleApply = async () => {
    setSaving(true);
    await onApplyRoundRule(activeRound, points, sets);
    setSaving(false);
  };

  return (
    <div className="rounded-3xl bg-white border border-[#E2E8E5] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-2xs">
      <div className="flex items-start gap-2.5">
        <SlidersHorizontal className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
        <div>
          <p className="text-xs font-black text-slate-900">
            Whole-Round Scoring Rules (Applies to entire round, never single match)
          </p>
          <p className="text-[11px] text-slate-500">
            e.g. run Pool / Early rounds at 15×3 and Semi-Finals / Finals at 21×3.
            {currentRule ? ` Current (${activeRound}): ${currentRule.pointsPerSet} pts × Best of ${currentRule.bestOfSets}` : ""}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Select
          label="Round"
          size="compact"
          value={activeRound}
          onChange={setSelectedRound}
          options={uniqueRounds.map((r) => ({ value: r, label: r }))}
          className="min-w-[140px]"
        />

        <Select
          label="Points per set"
          size="compact"
          value={String(points)}
          onChange={(v) => setPoints(Number(v) as 11 | 15 | 21)}
          options={[
            { value: "11", label: "11 pts" },
            { value: "15", label: "15 pts" },
            { value: "21", label: "21 pts" },
          ]}
          className="min-w-[100px]"
        />

        <Select
          label="Best of sets"
          size="compact"
          value={String(sets)}
          onChange={(v) => setSets(Number(v) as 1 | 3)}
          options={[
            { value: "1", label: "Best of 1" },
            { value: "3", label: "Best of 3" },
          ]}
          className="min-w-[115px]"
        />

        <button
          type="button"
          disabled={saving}
          onClick={handleApply}
          className="h-9 rounded-full bg-[#0F1722] hover:bg-slate-800 disabled:opacity-50 text-white px-4 text-xs font-extrabold cursor-pointer"
        >
          {saving ? "Applying..." : "Apply to Round"}
        </button>
      </div>
    </div>
  );
}
