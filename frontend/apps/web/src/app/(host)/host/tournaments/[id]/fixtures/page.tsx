"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Dices, Lock, Unlock } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { backendApi } from "@/lib/api";
import { PickerWheelDraw } from "@/features/host/PickerWheelDraw";
import {
  DrawStudioPanel,
  type PastTournamentOption,
} from "@/features/host/fixtures/DrawStudioPanel";
import {
  PoolsAndBracketView,
  type FixtureMatchItem,
  type PoolGroup,
} from "@/features/host/fixtures/PoolsAndBracketView";
import { RoundRulesBar } from "@/features/host/fixtures/RoundRulesBar";
import {
  DashboardEyebrow,
  DashboardTitle,
  DashboardLead,
  HostPageShell,
} from "@/components/layout/DashboardTypography";

const CATEGORIES = [
  "Men's Doubles (BYOP)",
  "Random Wheel Doubles",
  "Men's Singles",
  "Women's Singles",
  "Mixed Doubles",
];

export default function HostFixturesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: tournamentId } = use(params);
  const { showToast } = useToast();

  const [category, setCategory] = useState(CATEGORIES[0]);
  const [viewMode, setViewMode] = useState<"draw" | "wheel">("draw");
  const [seedingMode, setSeedingMode] = useState<"past_tournament" | "state_national">("state_national");
  const [format, setFormat] = useState<"POOLS_KNOCKOUT" | "KNOCKOUT" | "ROUND_ROBIN" | "SWISS" | "COMPASS">("POOLS_KNOCKOUT");
  const [customFormatLabel, setCustomFormatLabel] = useState<string | null>(null);
  const [pastTournaments, setPastTournaments] = useState<PastTournamentOption[]>([]);
  const [pastTournamentId, setPastTournamentId] = useState("");
  const [entries, setEntries] = useState<Array<{ id: string; name: string; partnerName?: string; category: string; skillLevel?: string; genuineSkillScore?: number; genuineSkillSource?: string }>>([]);
  const [wheelOverrideTeams, setWheelOverrideTeams] = useState<Array<{ id: string; name: string }>>([]);
  const [pools, setPools] = useState<PoolGroup[]>([]);
  const [matches, setMatches] = useState<FixtureMatchItem[]>([]);
  const [drawProof, setDrawProof] = useState<{
    verifiableSeed: string;
    proofHash: string;
    seedingMode: string;
    format: string;
    generatedAt: string;
  } | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [roundRules, setRoundRules] = useState<
    Record<string, { pointsPerSet: number; bestOfSets: number }>
  >({});

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      backendApi.listTournamentEntries(tournamentId),
      backendApi.listHostTournaments(),
      backendApi.getTournament(tournamentId),
    ]).then(([entryRows, tourRows, tourDetail]) => {
      if (cancelled) return;
      const rulesStr = String(tourDetail?.rules_summary ?? "");
      const fmtMatch = rulesStr.match(/\[FORMAT:([^\]]+)\]/);
      if (fmtMatch?.[1]) {
        const rawFmt = fmtMatch[1].trim();
        if (["POOLS_KNOCKOUT", "KNOCKOUT", "ROUND_ROBIN", "SWISS", "COMPASS"].includes(rawFmt)) {
          setFormat(rawFmt as typeof format);
          setCustomFormatLabel(null);
        } else {
          setCustomFormatLabel(rawFmt);
          const lower = rawFmt.toLowerCase();
          if (lower.includes("double") || lower.includes("compass")) setFormat("COMPASS");
          else if (lower.includes("round robin") || lower.includes("super 8") || lower.includes("league")) setFormat("ROUND_ROBIN");
          else if (lower.includes("swiss")) setFormat("SWISS");
          else if (lower.includes("knockout") || lower.includes("elim")) setFormat("KNOCKOUT");
          else setFormat("POOLS_KNOCKOUT");
        }
      }
      if (Array.isArray(entryRows)) {
        setEntries(
          entryRows
            .filter((e) => e.status === "CONFIRMED")
            .map((e) => ({
              id: String(e.id ?? ""),
              name: String(e.name ?? "Player"),
              partnerName: e.partnerName ? String(e.partnerName) : undefined,
              category: String(e.category ?? ""),
              skillLevel: e.skillLevel ? String(e.skillLevel) : undefined,
              genuineSkillScore: e.genuineSkillScore != null ? Number(e.genuineSkillScore) : undefined,
              genuineSkillSource: e.genuineSkillSource ? String(e.genuineSkillSource) : undefined,
            }))
        );
      }
      if (Array.isArray(tourRows)) {
        const opts = tourRows
          .filter((t) => String(t.id) !== tournamentId)
          .map((t) => ({ id: String(t.id), title: String(t.title ?? "Tournament") }));
        setPastTournaments(opts);
        if (opts[0]) setPastTournamentId(opts[0].id);
      }
    });
    return () => { cancelled = true; };
  }, [tournamentId]);

  useEffect(() => {
    let cancelled = false;
    const syncFixtures = () => {
      backendApi.getTournamentFixtures(tournamentId, category).then((data) => {
        if (cancelled || !data) return;
        setPools(Array.isArray(data.pools) ? (data.pools as PoolGroup[]) : []);
        setMatches(Array.isArray(data.matches) ? (data.matches as FixtureMatchItem[]) : []);
        setDrawProof((data.drawProof as typeof drawProof) ?? null);
        setIsLocked(Boolean(data.isLocked));
        const raw = data as unknown as {
          roundRules?: Record<string, { pointsPerSet: number; bestOfSets: number }>;
        };
        if (raw.roundRules) setRoundRules(raw.roundRules);
      });
    };
    syncFixtures();
    const timer = setInterval(syncFixtures, 4000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [tournamentId, category]);

  const categoryEntries = entries.filter((e) =>
    e.category.toLowerCase().includes(category.split(" ")[0].toLowerCase())
  );
  const activePool = categoryEntries.length >= 2 ? categoryEntries : entries;
  const teams =
    wheelOverrideTeams.length > 0
      ? wheelOverrideTeams
      : activePool.map((e) => ({
          id: e.id,
          name: e.partnerName ? `${e.name} & ${e.partnerName}` : e.name,
        }));

  const handleGenerate = async (overrideTeams?: Array<{ id: string; name: string }>) => {
    const targetTeams = overrideTeams ?? teams;
    if (targetTeams.length < 2) {
      showToast("Need at least 2 teams or players to generate fixtures.", "error");
      return;
    }
    setGenerating(true);
    const res = await backendApi.generateTournamentFixtures(tournamentId, {
      category,
      seedingMode,
      format,
      pastTournamentId: seedingMode === "past_tournament" ? pastTournamentId : undefined,
      teams: targetTeams,
    });
    setGenerating(false);
    if (!res) {
      showToast("Could not generate fixtures on server.", "error");
      return;
    }
    setPools(Array.isArray(res.pools) ? (res.pools as PoolGroup[]) : []);
    setMatches(Array.isArray(res.matches) ? (res.matches as FixtureMatchItem[]) : []);
    setDrawProof((res.drawProof as typeof drawProof) ?? null);
    showToast(`Generated ${Array.isArray(res.matches) ? res.matches.length : 0} impartial matches!`, "success");
  };

  const handleToggleLock = async () => {
    const res = await backendApi.lockTournamentFixtures(tournamentId, category, !isLocked);
    if (!res) return;
    setIsLocked(res.isLocked);
    showToast(res.isLocked ? "Official draw locked!" : "Draw unlocked for edits.", "info");
  };

  const handleAssignUmpireQr = async (matchId: string, umpireName: string) => {
    const res = await backendApi.generateMatchQr(tournamentId, matchId, {
      category,
      umpireName,
    });
    if (res?.match) {
      const updatedMatch = res.match as unknown as FixtureMatchItem;
      setMatches((prev) => prev.map((m) => (m.id === matchId ? updatedMatch : m)));
    }
  };

  const handleTransferReferee = async (matchId: string, newUmpireName: string) => {
    const res = await backendApi.transferMatchReferee(tournamentId, matchId, {
      category,
      newUmpireName,
    });
    if (res?.match) {
      const updatedMatch = res.match as unknown as FixtureMatchItem;
      setMatches((prev) => prev.map((m) => (m.id === matchId ? updatedMatch : m)));
    }
  };
  const handleUpdateMatch = async (
    matchId: string,
    payload: { score: string; winner?: string; status: "UPCOMING" | "LIVE" | "COMPLETED"; court: string }
  ) => {
    const res = await backendApi.updateFixtureMatch(tournamentId, matchId, {
      category,
      ...payload,
    });
    if (res?.matches) {
      setMatches(res.matches as FixtureMatchItem[]);
      showToast("Match score & winner saved!", "success");
    }
  };

  return (
    <HostPageShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href={`/host/tournaments/${tournamentId}/entries`} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#0F172A] mb-1.5">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Players ({entries.length} Confirmed)
          </Link>
          <DashboardEyebrow>Host Studio · Draws &amp; Brackets</DashboardEyebrow>
          <DashboardTitle className="mt-0.5">Fixtures &amp; Impartial Draws</DashboardTitle>
          <DashboardLead>
            Pair solo players via Picker Wheel or seed ready pairs/singles using Past Tournament or State/National rules.
          </DashboardLead>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === "wheel" ? "draw" : "wheel")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8E5] bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-[#0F172A] cursor-pointer"
          >
            <Dices className="w-3.5 h-3.5 text-[#059669]" />
            <span>{viewMode === "wheel" ? "Back to Draw & Pools" : "Open Picker Wheel"}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleLock}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${
              isLocked ? "bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]" : "bg-[#0F1722] text-white"
            }`}
          >
            {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            <span>{isLocked ? "Draw Locked" : "Lock Official Draw"}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              setWheelOverrideTeams([]);
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              category === cat ? "bg-[#0F1722] text-white" : "bg-white border border-[#E2E8E5] text-slate-600 hover:bg-slate-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {viewMode === "wheel" && (
        <PickerWheelDraw
          categoryName={category}
          tournamentId={tournamentId}
          soloPlayers={activePool.map((p) => ({
            name: p.name,
            skillLevel: p.skillLevel,
            genuineScore: p.genuineSkillScore,
            observed: Boolean(p.genuineSkillSource && p.genuineSkillSource !== "SELF"),
          }))}
          onApplyPairsToBracket={(pairs) => {
            const nextTeams = pairs.map((p, i) => ({ id: `wheel-${i + 1}`, name: p.name }));
            setWheelOverrideTeams(nextTeams);
            setViewMode("draw");
            void handleGenerate(nextTeams);
          }}
        />
      )}

      <DrawStudioPanel
        seedingMode={seedingMode}
        setSeedingMode={setSeedingMode}
        format={format}
        setFormat={setFormat}
        customFormatLabel={customFormatLabel}
        pastTournaments={pastTournaments}
        pastTournamentId={pastTournamentId}
        setPastTournamentId={setPastTournamentId}
        teamCount={teams.length}
        isLocked={isLocked}
        generating={generating}
        onGenerate={() => handleGenerate()}
        drawProof={drawProof}
      />

      <RoundRulesBar
        rounds={matches.map((m) => m.round)}
        roundRules={roundRules}
        onApplyRoundRule={async (round, pointsPerSet, bestOfSets) => {
          const res = await backendApi.updateRoundRules(tournamentId, {
            category,
            round,
            pointsPerSet,
            bestOfSets,
          });
          if (!res) {
            showToast("Could not update round scoring rules", "error");
            return;
          }
          setMatches(res.matches as unknown as FixtureMatchItem[]);
          setRoundRules(
            res.roundRules as Record<string, { pointsPerSet: number; bestOfSets: number }>
          );
          showToast(`Updated ${round} to ${pointsPerSet} pts × Best of ${bestOfSets}`, "success");
        }}
      />

      <PoolsAndBracketView
        tournamentId={tournamentId}
        category={category}
        pools={pools}
        matches={matches}
        onUpdateMatch={handleUpdateMatch}
        onAssignUmpireQr={handleAssignUmpireQr}
        onTransferReferee={handleTransferReferee}
      />
    </HostPageShell>
  );
}
