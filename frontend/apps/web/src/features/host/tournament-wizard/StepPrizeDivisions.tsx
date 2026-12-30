"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, Check, Dices, X } from "lucide-react";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { SPORT_CATALOG } from "@/config/sports";
import { RULES_PRESETS } from "@/config/rules-presets";
import type { SportType } from "@/types";
import {
  ChampionIcon,
  DivisionBadge,
  RunnerUpIcon,
  SemiFinalIcon,
} from "@/components/common/DivisionBadge";
import {
  DIVISION_CATALOGUE,
  SCORING_OPTIONS,
  SHUTTLE_MODELS_BY_TYPE,
  SHUTTLE_TYPES,
  TOURNAMENT_FORMAT_OPTIONS,
  type ShuttleType,
  type TournamentFormatCode,
} from "./constants";

interface StepPrizeDivisionsProps {
  sport?: SportType;
  selectedCategories: string[];
  setSelectedCategories: React.Dispatch<React.SetStateAction<string[]>>;
  toggleCategory: (id: string) => void;
  customDivision: string;
  setCustomDivision: (v: string) => void;
  scoringPreset: string;
  setScoringPreset: (v: string) => void;
  matchShuttlecock: string;
  setMatchShuttlecock: (v: string) => void;
  maxTeams: string;
  setMaxTeams: (v: string) => void;
  entryFee: string;
  setEntryFee: (v: string) => void;
  prizePool: string;
  setPrizePool: (v: string) => void;
  winnerShare: string;
  setWinnerShare: (v: string) => void;
  runnerUpShare: string;
  setRunnerUpShare: (v: string) => void;
  semiFinalShare: string;
  setSemiFinalShare: (v: string) => void;
  venueCost: string;
  setVenueCost: (v: string) => void;
  projectedGross: number;
  hostNet: number;
  drawEngine: "wheel" | "standard";
  setDrawEngine: (v: "wheel" | "standard") => void;
  fixtureFormat: string;
  setFixtureFormat: (v: string) => void;
  soloPlayerPairing: boolean;
  setSoloPlayerPairing: (v: boolean) => void;
  circuitRatingPoints: boolean;
  setCircuitRatingPoints: (v: boolean) => void;
}

export function StepPrizeDivisions(p: StepPrizeDivisionsProps) {
  const sportRules = p.sport && p.sport !== "BADMINTON" ? RULES_PRESETS[p.sport] : undefined;
  const activeScoringOptions = sportRules?.length
    ? [
        ...sportRules.map((r) => ({
          value: r.name,
          label: r.name,
          badge: r.totalSets === 1 ? "1 Set" : `Bo${r.totalSets}`,
        })),
        { value: "__CUSTOM__", label: "Custom format (adjust sets & points)", badge: "Custom" },
      ]
    : SCORING_OPTIONS;

  const isPresetScoring = activeScoringOptions.some(
    (o) => o.value !== "__CUSTOM__" && o.value === p.scoringPreset
  );

  const parsedShuttleType: ShuttleType = p.matchShuttlecock.startsWith("Nylon")
    ? "Nylon"
    : "Feather";
  const shuttleModels = SHUTTLE_MODELS_BY_TYPE[parsedShuttleType];
  const parsedShuttleModel = p.matchShuttlecock.includes(" · ")
    ? p.matchShuttlecock.split(" · ").slice(1).join(" · ")
    : p.matchShuttlecock;
  const isPresetModel = shuttleModels.some(
    (o) => o.value !== "__CUSTOM__" && o.value === parsedShuttleModel
  );

  const [customScoringOpen, setCustomScoringOpen] = useState(!isPresetScoring);
  const [customEquipOpen, setCustomEquipOpen] = useState(
    !p.sport || p.sport === "BADMINTON" ? !isPresetModel : false
  );
  const [customShuttleDraft, setCustomShuttleDraft] = useState(
    isPresetModel ? "" : parsedShuttleModel
  );
  const isPresetFormat = TOURNAMENT_FORMAT_OPTIONS.some(
    (f) => f.value !== "__CUSTOM_FORMAT__" && f.value === p.fixtureFormat
  );
  const [customFormatOpen, setCustomFormatOpen] = useState(!isPresetFormat);
  const [customFormatDraft, setCustomFormatDraft] = useState(
    isPresetFormat ? "" : String(p.fixtureFormat)
  );
  const [customSets, setCustomSets] = useState<number>(3);
  const [customPoints, setCustomPoints] = useState<number>(21);

  useEffect(() => {
    setCustomScoringOpen(false);
    setCustomEquipOpen(false);
    setCustomFormatOpen(false);
  }, [p.sport]);

  const activeDivisions =
    !p.sport || p.sport === "BADMINTON"
      ? DIVISION_CATALOGUE
      : [
          ...SPORT_CATALOG[p.sport].defaultCategories.map((cat) => ({
            id: cat,
            code: cat
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase() || "")
              .join(""),
            title: cat,
            subtitle: `${SPORT_CATALOG[p.sport!].label} division`,
          })),
          {
            id: "Open Knockout",
            code: "OP",
            title: "Open Knockout",
            subtitle: "All-comers open bracket",
          },
          {
            id: "Veterans 35+",
            code: "35+",
            title: "Veterans 35+",
            subtitle: "Masters / senior category",
          },
        ];

  const setShuttle = (type: ShuttleType, model: string) => {
    p.setMatchShuttlecock(`${type} · ${model}`);
  };

  const applyCustomSetsPoints = (sets: number, pts: number) => {
    setCustomSets(sets);
    setCustomPoints(pts);
    const label = sets === 1 ? `Single Set to ${pts}` : `Best of ${sets} to ${pts}`;
    p.setScoringPreset(label);
  };

  const addCustomDivision = () => {
    const trimmed = p.customDivision.trim();
    if (trimmed && !p.selectedCategories.includes(trimmed)) {
      p.setSelectedCategories((prev) => [...prev, trimmed]);
      p.setCustomDivision("");
    }
  };

  const syncPrizeFromSplits = (w: string, r: string, s: string) => {
    const total = (parseInt(w, 10) || 0) + (parseInt(r, 10) || 0) + (parseInt(s, 10) || 0);
    p.setPrizePool(String(total));
  };

  return (
    <div className="space-y-5 animate-[fade-up_0.25s_ease-out]">
      {/* Card 4: Divisions & Rules */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <SectionHead
            num={4}
            title="Divisions & rules"
            sub="Categories and official scoring"
            tip="Select all categories players can register for, plus the official match scoring format and shuttlecock."
          />
          <span className="px-2.5 py-0.5 rounded-full bg-coral/10 border border-coral/40 text-navy text-[10px] font-bold">
            {p.selectedCategories.length} active
          </span>
        </div>

        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeDivisions.map((div) => {
              const isSelected = p.selectedCategories.includes(div.id);
              return (
                <button
                  key={div.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => p.toggleCategory(div.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 text-left w-full ${
                    isSelected
                      ? "border-[#0A0A0A] bg-[#FFF5F3] ring-1 ring-[#0A0A0A]/10 shadow-xs"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="shrink-0">
                      {!p.sport || p.sport === "BADMINTON" ? (
                        <DivisionBadge code={div.code as "MD" | "XD" | "MS" | "RD" | "WS" | "40+" | "WD"} />
                      ) : (
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-xs font-black text-slate-900">
                          {div.code}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 block truncate">{div.title}</span>
                      <span className="text-[11px] text-slate-400 truncate block">{div.subtitle}</span>
                    </div>
                  </div>
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0A0A0A] text-white text-[11px] font-bold shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                      Selected
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700 shrink-0">
                      Add
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={p.customDivision}
              onChange={(e) => p.setCustomDivision(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomDivision();
                }
              }}
              placeholder="Add custom division (e.g. U-15 Singles)"
              className="min-w-0 flex-1 h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-coral/40 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              disabled={!p.customDivision.trim()}
              onClick={addCustomDivision}
              className="h-10 px-4 rounded-xl bg-navy hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0 whitespace-nowrap"
            >
              + Add
            </button>
          </div>

          {p.selectedCategories.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 mr-1">
                Selected:
              </span>
              {p.selectedCategories.map((cat) => {
                const preset = DIVISION_CATALOGUE.find((d) => d.id === cat);
                const label = preset ? preset.title : cat;
                return (
                  <span
                    key={cat}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    <span>{label}</span>
                    <button
                      type="button"
                      onClick={() => p.toggleCategory(cat)}
                      aria-label={`Remove ${label}`}
                      className="rounded-full p-0.5 text-white/75 hover:bg-white/20 hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 items-start">
            {/* Scoring Format */}
            <div className="space-y-2">
              <div className="h-7 flex items-center justify-between">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  SCORING FORMAT
                </label>
                <button
                  type="button"
                  onClick={() => setCustomScoringOpen((v) => !v)}
                  className="text-[10px] font-bold text-[#FF5A47] hover:underline cursor-pointer"
                >
                  {customScoringOpen ? "Close" : "Adjust / custom"}
                </button>
              </div>
              <CustomDropdown
                value={customScoringOpen ? "__CUSTOM__" : p.scoringPreset}
                onChange={(val) => {
                  if (val === "__CUSTOM__") {
                    setCustomScoringOpen(true);
                    if (isPresetScoring) applyCustomSetsPoints(customSets, customPoints);
                  } else {
                    setCustomScoringOpen(false);
                    p.setScoringPreset(val);
                  }
                }}
                options={
                  !isPresetScoring && p.scoringPreset.trim()
                    ? [
                        { value: p.scoringPreset, label: p.scoringPreset, badge: "Custom" },
                        ...activeScoringOptions,
                      ]
                    : activeScoringOptions
                }
              />
              {customScoringOpen && (
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-3 animate-in fade-in slide-in-from-top-1 duration-150">
                  {p.sport === "BOX_CRICKET" ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 w-14">
                          Innings
                        </span>
                        <div className="flex gap-1.5">
                          {[1, 2].map((inn) => (
                            <button
                              key={inn}
                              type="button"
                              onClick={() => {
                                setCustomSets(inn);
                                p.setScoringPreset(`${customPoints || 6} Overs · ${inn} Innings`);
                              }}
                              className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                customSets === inn
                                  ? "bg-[#0A0A0A] border-[#0A0A0A] text-white shadow-2xs"
                                  : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400"
                              }`}
                            >
                              {inn} Innings
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 w-14">
                          Overs
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {[5, 6, 8, 10, 12].map((ov) => (
                            <button
                              key={ov}
                              type="button"
                              onClick={() => {
                                setCustomPoints(ov);
                                p.setScoringPreset(`${ov} Overs · ${customSets === 2 ? 2 : 1} Innings`);
                              }}
                              className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                customPoints === ov
                                  ? "bg-[#FF5A47] border-[#FF5A47] text-white shadow-2xs"
                                  : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400"
                              }`}
                            >
                              {ov} Overs
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : p.sport === "FUTSAL" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 w-14">
                        Halves
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {[10, 15, 20, 25].map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => {
                              setCustomPoints(mins);
                              p.setScoringPreset(`2 × ${mins} Min Halves`);
                            }}
                            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                              customPoints === mins
                                ? "bg-[#FF5A47] border-[#FF5A47] text-white shadow-2xs"
                                : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400"
                            }`}
                          >
                            2 × {mins} min
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 w-12">
                          Sets
                        </span>
                        <div className="flex gap-1.5">
                          {[1, 3, 5].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => applyCustomSetsPoints(s, customPoints)}
                              className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-all active:scale-95 cursor-pointer ${
                                customSets === s
                                  ? "bg-[#0A0A0A] border-[#0A0A0A] text-white shadow-2xs"
                                  : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400"
                              }`}
                            >
                              {s === 1 ? "1 Set" : `Best of ${s}`}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 w-12">
                          {p.sport === "PADEL" || p.sport === "TENNIS" ? "Games" : "Points"}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {(p.sport === "PADEL" || p.sport === "TENNIS"
                            ? [4, 6, 8, 9]
                            : [11, 15, 21, 25, 30]
                          ).map((pts) => (
                            <button
                              key={pts}
                              type="button"
                              onClick={() => applyCustomSetsPoints(customSets, pts)}
                              className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-all active:scale-95 cursor-pointer ${
                                customPoints === pts
                                  ? "bg-[#FF5A47] border-[#FF5A47] text-white shadow-2xs"
                                  : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400"
                              }`}
                            >
                              {pts}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                  <div className="flex gap-2 pt-0.5">
                    <input
                      type="text"
                      value={p.scoringPreset}
                      onChange={(e) => p.setScoringPreset(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && p.scoringPreset.trim()) {
                          e.preventDefault();
                          setCustomScoringOpen(false);
                        }
                      }}
                      placeholder="Or type any rule (e.g. Best of 3 to 15 · Cap 21)"
                      className="min-w-0 flex-1 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#0A0A0A] focus:bg-white focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      disabled={!p.scoringPreset.trim()}
                      onClick={() => setCustomScoringOpen(false)}
                      className="h-9 px-3.5 rounded-lg bg-[#0A0A0A] hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0 inline-flex items-center gap-1 transition-all active:scale-95"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Apply
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Match Shuttlecock / Sport Equipment */}
            {(!p.sport || p.sport === "BADMINTON") ? (
              <div className="space-y-2">
                <div className="h-7 flex items-center justify-between gap-2">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    MATCH SHUTTLECOCK
                  </label>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                    {SHUTTLE_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          const firstModel = SHUTTLE_MODELS_BY_TYPE[type][0].value;
                          setCustomEquipOpen(false);
                          setCustomShuttleDraft("");
                          setShuttle(type, firstModel);
                        }}
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-black transition-all duration-150 cursor-pointer ${
                          parsedShuttleType === type
                            ? "bg-[#0A0A0A] text-white shadow-2xs"
                            : "text-slate-500 hover:text-slate-900"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
                <CustomDropdown
                  value={customEquipOpen ? "__CUSTOM__" : parsedShuttleModel}
                  onChange={(val) => {
                    if (val === "__CUSTOM__") {
                      setCustomEquipOpen(true);
                      setCustomShuttleDraft(isPresetModel ? "" : parsedShuttleModel);
                    } else {
                      setCustomEquipOpen(false);
                      setShuttle(parsedShuttleType, val);
                    }
                  }}
                  options={
                    !isPresetModel && parsedShuttleModel.trim()
                      ? [
                          { value: parsedShuttleModel, label: parsedShuttleModel, badge: "Custom" },
                          ...shuttleModels,
                        ]
                      : shuttleModels
                  }
                />
                {customEquipOpen && (
                  <div className="flex gap-2 animate-in fade-in slide-in-from-top-1 duration-150">
                    <input
                      type="text"
                      value={customShuttleDraft}
                      onChange={(e) => setCustomShuttleDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && customShuttleDraft.trim()) {
                          e.preventDefault();
                          setShuttle(parsedShuttleType, customShuttleDraft.trim());
                          setCustomEquipOpen(false);
                        }
                      }}
                      placeholder={
                        parsedShuttleType === "Nylon"
                          ? "Enter nylon shuttle (e.g. Yonex Mavis 350)"
                          : "Enter feather shuttle (e.g. Yonex AS-20)"
                      }
                      className="min-w-0 flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#0A0A0A] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      disabled={!customShuttleDraft.trim()}
                      onClick={() => {
                        setShuttle(parsedShuttleType, customShuttleDraft.trim());
                        setCustomEquipOpen(false);
                      }}
                      className="h-9 px-3.5 rounded-xl bg-[#0A0A0A] hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0 inline-flex items-center gap-1 transition-all active:scale-95"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Apply
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="h-7 flex items-center justify-between gap-2">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    OFFICIAL MATCH BALL / GEAR ({SPORT_CATALOG[p.sport].label.toUpperCase()})
                  </label>
                </div>
                <CustomDropdown
                  value={
                    SPORT_CATALOG[p.sport].equipmentOptions.includes(p.matchShuttlecock)
                      ? p.matchShuttlecock
                      : "__CUSTOM__"
                  }
                  onChange={(val) => {
                    if (val === "__CUSTOM__") {
                      setCustomEquipOpen(true);
                      setCustomShuttleDraft(p.matchShuttlecock);
                    } else {
                      setCustomEquipOpen(false);
                      p.setMatchShuttlecock(val);
                    }
                  }}
                  options={[
                    ...SPORT_CATALOG[p.sport].equipmentOptions.map((item) => ({
                      value: item,
                      label: item,
                    })),
                    { value: "__CUSTOM__", label: "Custom Equipment...", badge: "Custom" },
                  ]}
                />
                {customEquipOpen && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customShuttleDraft}
                      onChange={(e) => setCustomShuttleDraft(e.target.value)}
                      placeholder={`Enter ${SPORT_CATALOG[p.sport].label} ball or gear`}
                      className="min-w-0 flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#0A0A0A] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!customShuttleDraft.trim()}
                      onClick={() => {
                        p.setMatchShuttlecock(customShuttleDraft.trim());
                        setCustomEquipOpen(false);
                      }}
                      className="h-9 px-3.5 rounded-xl bg-[#0A0A0A] hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0 inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Apply
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Card 5: Entry Fees & Prize Pool */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <SectionHead
          num={5}
          title="Entry fees & prize pool"
          sub="Slots, ticket price and podium payouts"
          tip="Set max teams, entry fee per team, and prize splits. The margin calculator below estimates your net profit after venue cost."
        />

        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                MAX TEAMS
              </label>
              <input
                type="number"
                min="4"
                max="128"
                value={p.maxTeams}
                onChange={(e) => p.setMaxTeams(e.target.value)}
                required
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:border-coral/30 focus:outline-none"
              />
            </div>

            <RupeeInput label="ENTRY FEE / TEAM" value={p.entryFee} min="100" step="50" onChange={p.setEntryFee} />
            <RupeeInput
              label="TOTAL PRIZE POOL"
              value={p.prizePool}
              min="0"
              step="1"
              onChange={(val) => {
                p.setPrizePool(val);
                const total = parseInt(val, 10) || 0;
                const c = Math.round(total * 0.6);
                const r = Math.round(total * 0.25);
                p.setWinnerShare(String(c));
                p.setRunnerUpShare(String(r));
                p.setSemiFinalShare(String(Math.max(0, total - c - r)));
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <PodiumInput
              icon={<ChampionIcon />}
              label="Champion"
              ariaLabel="Champion prize amount"
              value={p.winnerShare}
              tone="coral"
              onChange={(val) => {
                p.setWinnerShare(val);
                syncPrizeFromSplits(val, p.runnerUpShare, p.semiFinalShare);
              }}
            />
            <PodiumInput
              icon={<RunnerUpIcon />}
              label="Runner-up"
              ariaLabel="Runner-up prize amount"
              value={p.runnerUpShare}
              tone="slate"
              onChange={(val) => {
                p.setRunnerUpShare(val);
                syncPrizeFromSplits(p.winnerShare, val, p.semiFinalShare);
              }}
            />
            <PodiumInput
              icon={<SemiFinalIcon />}
              label="Semi-finalists"
              ariaLabel="Semi-finalists prize amount"
              value={p.semiFinalShare}
              tone="amber"
              onChange={(val) => {
                p.setSemiFinalShare(val);
                syncPrizeFromSplits(p.winnerShare, p.runnerUpShare, val);
              }}
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-500 font-medium">
              Projected gross{" "}
              <strong className="text-slate-800 font-mono">₹{p.projectedGross.toLocaleString("en-IN")}</strong>
            </span>
            <label className="flex items-center gap-1.5 text-slate-500 font-medium">
              <span>Your venue cost:</span>
              <span className="font-semibold text-slate-700">₹</span>
              <input
                type="number"
                min="0"
                step="1"
                value={p.venueCost}
                onChange={(e) => p.setVenueCost(e.target.value)}
                className="w-24 h-7 px-2 rounded-lg border border-slate-200 bg-white font-mono text-xs font-bold text-slate-800 focus:border-coral/30 focus:outline-none"
              />
            </label>
            {p.hostNet < 0 ? (
              <span className="text-coral bg-cream border border-coral px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1">
                <span>⚠</span>
                <span>Host net -₹{Math.abs(p.hostNet).toLocaleString("en-IN")} · raise fee or cut prizes</span>
              </span>
            ) : (
              <span className="text-navy bg-cream border border-navy/20 px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1">
                <span>✓</span>
                <span>Host net +₹{p.hostNet.toLocaleString("en-IN")} · sustainable margin</span>
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Card 6: Draw Engine & Tournament Format */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <SectionHead
          num={6}
          title="Tournament format & draw engine"
          sub="Competition format, pairing method and live scoring"
          tip="Choose how brackets/pools are generated once entries lock, and whether solo sign-ups are paired automatically."
        />
        <div className="space-y-3.5 pt-1">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                COMPETITION FORMAT *
              </label>
              <InfoTooltip
                title="Competition Format"
                text="Controls how draws and fixtures are generated once registrations lock. Pick a standard format or choose Custom / New Format to define your own."
              />
            </div>
            <CustomDropdown
              value={customFormatOpen ? "__CUSTOM_FORMAT__" : p.fixtureFormat}
              onChange={(val) => {
                if (val === "__CUSTOM_FORMAT__") {
                  setCustomFormatOpen(true);
                  setCustomFormatDraft(isPresetFormat ? "" : String(p.fixtureFormat));
                } else {
                  setCustomFormatOpen(false);
                  p.setFixtureFormat(val as TournamentFormatCode);
                }
              }}
              options={
                !isPresetFormat && String(p.fixtureFormat).trim()
                  ? [
                      {
                        value: String(p.fixtureFormat),
                        label: String(p.fixtureFormat),
                        badge: "Custom",
                        description: "Host-defined custom tournament format.",
                      },
                      ...TOURNAMENT_FORMAT_OPTIONS.map((f) => ({
                        value: f.value,
                        label: f.label,
                        badge: f.badge,
                        description: f.desc,
                      })),
                    ]
                  : TOURNAMENT_FORMAT_OPTIONS.map((f) => ({
                      value: f.value,
                      label: f.label,
                      badge: f.badge,
                      description: f.desc,
                    }))
              }
            />
            {customFormatOpen ? (
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Double Elimination",
                    "Team Tie (Sudirman)",
                    "Box League + Semis",
                    "Super 8s Round Robin",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCustomFormatDraft(preset)}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-all active:scale-95 cursor-pointer ${
                        customFormatDraft === preset
                          ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customFormatDraft}
                    onChange={(e) => setCustomFormatDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && customFormatDraft.trim()) {
                        e.preventDefault();
                        p.setFixtureFormat(customFormatDraft.trim() as TournamentFormatCode);
                        setCustomFormatOpen(false);
                      }
                    }}
                    placeholder="Type any new format (e.g. Double Elimination, Team Tie)..."
                    className="min-w-0 flex-1 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#0A0A0A] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!customFormatDraft.trim()}
                    onClick={() => {
                      p.setFixtureFormat(customFormatDraft.trim() as TournamentFormatCode);
                      setCustomFormatOpen(false);
                    }}
                    className="h-9 px-3.5 rounded-lg bg-[#0A0A0A] hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0 inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Apply
                  </button>
                </div>
              </div>
            ) : (
              (() => {
                const selectedFmt = TOURNAMENT_FORMAT_OPTIONS.find((f) => f.value === p.fixtureFormat);
                return selectedFmt ? (
                  <p className="text-[11px] font-medium text-slate-500 px-1">
                    {selectedFmt.desc}
                  </p>
                ) : null;
              })()
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                id: "wheel" as const,
                title: "Live picker-wheel draw",
                sub: "Transparent spin, server-verified result.",
                tip: "Players watch a live random wheel assign pools and matchups in real time—zero bias or manual seeding.",
                icon: Dices,
              },
              {
                id: "standard" as const,
                title: "Ranked seeding",
                sub: "Top seeds at opposite poles.",
                tip: "Automatically places top Gelavu ELO/ranked players on opposite sides of the draw so they only meet in late rounds.",
                icon: BarChart3,
              },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = p.drawEngine === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => p.setDrawEngine(opt.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer text-left w-full ${
                    active ? "border-[#0A0A0A] bg-[#FFF5F3] ring-1 ring-[#0A0A0A]/10 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-slate-900" />
                      <span className="text-xs font-bold text-slate-900">{opt.title}</span>
                    </div>
                    <InfoTooltip title={opt.title} text={opt.tip} />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">{opt.sub}</p>
                </button>
              );
            })}
          </div>

          {[
            { checked: p.soloPlayerPairing, set: p.setSoloPlayerPairing, title: "Solo player pair matching", sub: "Solo sign-ups get paired on draw morning" },
            { checked: p.circuitRatingPoints, set: p.setCircuitRatingPoints, title: "Circuit rating points", sub: "Winners earn city ranking points" },
          ].map((chk) => (
            <label
              key={chk.title}
              className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer transition-colors hover:bg-slate-100/60"
            >
              <input
                type="checkbox"
                checked={chk.checked}
                onChange={(e) => chk.set(e.target.checked)}
                className="w-4 h-4 rounded text-slate-950 accent-slate-950"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block leading-tight">{chk.title}</span>
                <span className="text-[11px] text-slate-500">{chk.sub}</span>
              </div>
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionHead({
  num,
  title,
  sub,
  tip,
}: {
  num: number;
  title: string;
  sub: string;
  tip?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-7 h-7 rounded-lg bg-slate-950 text-white font-bold text-xs flex items-center justify-center shrink-0">
        {num}
      </div>
      <div>
        <h2 className="text-sm font-bold text-slate-900 leading-tight inline-flex items-center gap-1.5">
          <span>{title}</span>
          {tip && <InfoTooltip title={title} text={tip} />}
        </h2>
        <p className="text-[11px] text-slate-400">{sub}</p>
      </div>
    </div>
  );
}

function RupeeInput({
  label,
  value,
  min,
  step,
  onChange,
}: {
  label: string;
  value: string;
  min: string;
  step: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
        {label}
      </label>
      <div className="relative">
        <span className="text-xs text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 font-semibold">₹</span>
        <input
          type="number"
          min={min}
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:border-coral/30 focus:outline-none"
        />
      </div>
    </div>
  );
}

function PodiumInput({
  icon,
  label,
  ariaLabel,
  value,
  tone,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  ariaLabel: string;
  value: string;
  tone: "coral" | "slate" | "amber";
  onChange: (v: string) => void;
}) {
  const wrap =
    tone === "coral"
      ? "bg-coral/5 border-coral/30"
      : tone === "amber"
      ? "bg-amber-50/70 border-amber-200"
      : "bg-slate-50 border-slate-200";
  const border =
    tone === "coral" ? "border-coral/30" : tone === "amber" ? "border-amber-200" : "border-slate-200";
  return (
    <div className={`p-3.5 rounded-xl border space-y-1.5 ${wrap}`}>
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
        {icon}
        <span>{label}</span>
      </div>
      <div className="relative">
        <span className="text-sm font-extrabold text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 font-mono">
          ₹
        </span>
        <input
          type="number"
          min="0"
          step="1"
          aria-label={ariaLabel}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full h-9 pl-6 pr-2.5 rounded-lg border bg-white text-sm font-extrabold text-slate-900 font-mono focus:border-coral focus:outline-none ${border}`}
        />
      </div>
    </div>
  );
}
