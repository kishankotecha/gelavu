"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Select, type SelectOption } from "./Select";

export interface QueueMatchRow {
  id: string;
  matchNumber?: number;
  round: string;
  category: string;
  team1: string;
  team2: string;
  court: string;
  status: "UPCOMING" | "LIVE" | "COMPLETED";
}

type Filter = "ALL" | QueueMatchRow["status"];

const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "LIVE", label: "Live" },
  { key: "UPCOMING", label: "Upcoming" },
  { key: "COMPLETED", label: "Completed" },
];

const STATUS: Record<QueueMatchRow["status"], { label: string; cls: string }> = {
  LIVE: {
    label: "Live",
    cls: "bg-[#CFF7E8] text-[#06694A]",
  },
  UPCOMING: {
    label: "Upcoming",
    cls: "bg-[#FFE9C2] text-[#7A4B00]",
  },
  COMPLETED: {
    label: "Completed",
    cls: "bg-[var(--rule)] text-[var(--mute)]",
  },
};

function StatusTag({ status }: { status: QueueMatchRow["status"] }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex rounded-lg px-2.5 py-0.5 text-xs font-bold ${s.cls}`}>
      {s.label}
    </span>
  );
}

export function CourtQueuePanel({
  courtNames,
  matches,
  onSyncSchedule,
  onChangeMatchCourt,
}: {
  courtNames: string[];
  matches: QueueMatchRow[];
  onSyncSchedule: (courtCount: number, consolidate: boolean) => Promise<void>;
  onChangeMatchCourt: (category: string, matchId: string, court: string) => Promise<void>;
}) {
  const [courtCount, setCourtCount] = useState(Math.max(2, courtNames.length || 4));
  const [touched, setTouched] = useState(false);
  const [consolidate, setConsolidate] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [filter, setFilter] = useState<Filter>("ALL");

  // Follow the real number of courts until the host changes it themselves.
  useEffect(() => {
    if (!touched && courtNames.length > 0) setCourtCount(Math.min(20, courtNames.length));
  }, [courtNames.length, touched]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { ALL: matches.length, LIVE: 0, UPCOMING: 0, COMPLETED: 0 };
    matches.forEach((m) => (c[m.status] += 1));
    return c;
  }, [matches]);

  const load = useMemo(() => {
    const map: Record<string, number> = {};
    matches.forEach((m) => {
      if (m.status !== "COMPLETED") map[m.court] = (map[m.court] || 0) + 1;
    });
    return map;
  }, [matches]);

  const courtOptions: SelectOption[] = courtNames.map((cn) => ({
    value: cn,
    label: cn,
    hint: load[cn] ? `${load[cn]} queued` : "Free",
  }));

  const visible = filter === "ALL" ? matches : matches.filter((m) => m.status === filter);

  const bump = (delta: number) => {
    setTouched(true);
    setCourtCount((n) => Math.max(1, Math.min(20, n + delta)));
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onSyncSchedule(courtCount, consolidate);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <section id="match-queue" className="cb-noprint">
      {/* Header bar matching Court board.html */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="cb-display text-lg font-extrabold tracking-tight text-[var(--text)] sm:text-xl">
            Match queue
          </h2>
          <p className="mt-0.5 text-xs text-[var(--mute)]">
            Spread upcoming matches across free courts or move any match individually.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Smart consolidation toggle */}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-xs font-bold text-[var(--text)]">
            <span>Consolidate</span>
            <button
              type="button"
              role="switch"
              aria-checked={consolidate}
              aria-label="Smart consolidation"
              onClick={() => setConsolidate((v) => !v)}
              className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                consolidate ? "bg-emerald-500" : "bg-[var(--rule)]"
              }`}
            >
              <span
                className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  consolidate ? "translate-x-4" : ""
                }`}
              />
            </button>
          </label>

          {/* Court count stepper */}
          <div className="inline-flex h-10 items-center rounded-xl border-2 border-[var(--rule)] bg-[var(--card)]">
            <button
              type="button"
              aria-label="Fewer courts"
              disabled={courtCount <= 1}
              onClick={() => bump(-1)}
              className="flex h-10 w-10 items-center justify-center text-[var(--text)] hover:opacity-75 disabled:opacity-30"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span
              className="w-7 text-center text-sm font-extrabold tabular-nums text-[var(--text)]"
              aria-live="polite"
            >
              {courtCount}
            </span>
            <button
              type="button"
              aria-label="More courts"
              disabled={courtCount >= 20}
              onClick={() => bump(1)}
              className="flex h-10 w-10 items-center justify-center text-[var(--text)] hover:opacity-75 disabled:opacity-30"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={handleSync}
            className="h-10 rounded-xl bg-[var(--coral)] px-4 text-xs font-extrabold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {syncing ? "Updating..." : "Update courts & queue"}
          </button>
        </div>
      </div>

      {/* Card */}
      <div className="rounded-[24px] border-2 border-[var(--rule)] bg-[var(--card)] px-4 py-2 sm:px-5">
        {matches.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-bold text-[var(--text)]">No matches in the queue yet</p>
            <p className="mt-1 text-xs text-[var(--mute)]">
              Generate fixtures first, then update courts to queue them.
            </p>
          </div>
        ) : (
          <>
            <div
              role="tablist"
              aria-label="Filter matches"
              className="flex flex-wrap gap-x-5 gap-y-1 border-b border-[var(--rule)] pt-2"
            >
              {FILTERS.map((f) => {
                const active = filter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(f.key)}
                    className={`-mb-px shrink-0 border-b-2 pb-2.5 pt-1 text-xs font-bold transition-colors sm:text-sm ${
                      active
                        ? "border-[var(--text)] text-[var(--text)]"
                        : "border-transparent text-[var(--mute)] hover:text-[var(--text)]"
                    }`}
                  >
                    {f.label}
                    <span className="ml-1.5 text-[11px] font-semibold tabular-nums text-[var(--mute)]">
                      {counts[f.key]}
                    </span>
                  </button>
                );
              })}
            </div>

            {visible.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--mute)]">Nothing here right now.</p>
            ) : (
              <ul className="divide-y divide-[var(--rule)]">
                {visible.map((m) => {
                  const value = m.court || courtNames[0] || "";
                  const opts = courtOptions.some((o) => o.value === value)
                    ? courtOptions
                    : [{ value, label: value || "Unassigned" }, ...courtOptions];
                  return (
                    <li
                      key={`${m.category}-${m.id}`}
                      className="grid grid-cols-[58px_1fr_auto] items-center gap-x-3 gap-y-2 py-3.5 md:grid-cols-[68px_1fr_100px_185px]"
                    >
                      <span className="cb-flapfont text-2xl font-black leading-none text-[var(--text)]">
                        M{m.matchNumber ?? "-"}
                      </span>

                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-snug text-[var(--text)]">
                          {m.team1}{" "}
                          <span className="font-medium text-[var(--mute)]">vs</span> {m.team2}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--mute)]">
                          {m.round} · {m.category}
                        </p>
                      </div>

                      <div>
                        <StatusTag status={m.status} />
                      </div>

                      <div className="col-span-3 md:col-span-1">
                        <Select
                          size="compact"
                          label={`Court for match ${m.matchNumber ?? ""}`.trim()}
                          value={value}
                          options={opts}
                          disabled={m.status === "COMPLETED"}
                          align="right"
                          onChange={(court) => void onChangeMatchCourt(m.category, m.id, court)}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  );
}
