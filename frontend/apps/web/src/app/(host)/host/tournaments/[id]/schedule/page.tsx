"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ListOrdered, Loader2, Plus, RefreshCw, X } from "lucide-react";
import { backendApi } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import {
  CourtBoardRow,
  SplitFlaps,
  UmpirePassDrawer,
  type CourtAccessItem,
} from "@/features/host/courts/CourtQrCard";
import {
  CourtQueuePanel,
  type QueueMatchRow,
} from "@/features/host/courts/CourtQueuePanel";
import { Select, type SelectOption } from "@/features/host/courts/Select";

const SURFACES: SelectOption[] = [
  { value: "Synthetic BWF", label: "Synthetic (BWF)" },
  { value: "Wooden", label: "Wooden" },
  { value: "PU Mat", label: "PU mat" },
  { value: "Cement", label: "Cement" },
];

type Tab = "courts" | "queue";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export default function CourtsAndUmpiresPage() {
  const params = useParams<{ id: string }>();
  const tournamentId = params?.id || "tour-1";
  const { showToast } = useToast();

  const [title, setTitle] = useState("Tournament");
  const [courts, setCourts] = useState<CourtAccessItem[]>([]);
  const [matches, setMatches] = useState<QueueMatchRow[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [passOpen, setPassOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("courts");

  const [adding, setAdding] = useState(false);
  const [newCourtName, setNewCourtName] = useState("");
  const [newSurface, setNewSurface] = useState(SURFACES[0].value);
  const [savingCourt, setSavingCourt] = useState(false);

  const loadCourts = useCallback(async () => {
    const res = await backendApi.listTournamentCourts(tournamentId);
    if (res) {
      setTitle(res.tournamentTitle || "Tournament");
      const list = (res.courts || []) as unknown as CourtAccessItem[];
      setCourts(list);
      setMatches((res.matches || []) as unknown as QueueMatchRow[]);
      setSelectedId((prev) => (list.some((c) => c.id === prev) ? prev : list[0]?.id || ""));
    }
    setLoading(false);
  }, [tournamentId]);

  useEffect(() => {
    void loadCourts();
  }, [loadCourts]);

  useEffect(() => {
    if (!passOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPassOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [passOpen]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadCourts();
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddCourt = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCourtName.trim();
    if (!name) return;
    setSavingCourt(true);
    const created = await backendApi.addTournamentCourt(tournamentId, {
      courtNumber: name,
      surfaceType: newSurface,
    });
    setSavingCourt(false);
    if (!created) {
      showToast("Could not add court. The name may already exist.", "error");
      return;
    }
    setNewCourtName("");
    setAdding(false);
    showToast(`${name} added with a new QR code`, "success");
    await loadCourts();
  };

  const handleRenew = async (court: CourtAccessItem) => {
    setBusyId(court.id);
    const res = await backendApi.renewCourtToken(tournamentId, court.id);
    setBusyId(null);
    if (!res) {
      showToast("Could not renew the QR code", "error");
      return;
    }
    showToast(`${court.courtNumber} QR renewed`, "success");
    await loadCourts();
  };

  const handleRevoke = async (court: CourtAccessItem) => {
    setBusyId(court.id);
    const res = await backendApi.revokeCourtToken(tournamentId, court.id);
    setBusyId(null);
    if (!res) {
      showToast("Could not revoke the QR code", "error");
      return;
    }
    showToast(`${court.courtNumber} QR revoked`, "info");
    await loadCourts();
  };

  const handleCopyCode = async (court: CourtAccessItem) => {
    try {
      await navigator.clipboard.writeText(court.shortCode);
      showToast(`Copied ${court.shortCode}`, "success");
    } catch {
      showToast("Could not copy the code", "error");
    }
  };

  const handleShare = async (court: CourtAccessItem) => {
    const url = `${window.location.origin}/umpire?code=${encodeURIComponent(court.shortCode)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${court.courtNumber} umpire QR`, url });
      } else {
        await navigator.clipboard.writeText(url);
        showToast("Umpire link copied", "success");
      }
    } catch {
      // Share sheet closed.
    }
  };

  const selectedIndex = Math.max(
    0,
    courts.findIndex((c) => c.id === selectedId)
  );
  const selectedCourt = courts[selectedIndex];

  const stats = useMemo(
    () => ({
      active: courts.filter((c) => c.status !== "REVOKED" && c.status !== "EXPIRED").length,
      live: courts.filter((c) => c.status === "MATCH_LIVE").length,
      waiting: matches.filter((m) => m.status === "UPCOMING").length,
    }),
    [courts, matches]
  );

  const queuedByCourt = useMemo(() => {
    const map: Record<string, number> = {};
    matches.forEach((m) => {
      if (m.status !== "COMPLETED" && m.court) {
        map[m.court] = (map[m.court] || 0) + 1;
      }
    });
    return map;
  }, [matches]);

  const fixturesHref = `/host/tournaments/${encodeURIComponent(tournamentId)}/fixtures`;
  const backHref = `/host/tournaments/${encodeURIComponent(tournamentId)}`;

  const inputCls =
    "h-10 w-full rounded-xl border-2 border-[var(--rule)] bg-[var(--floor)] px-3 text-sm font-semibold text-[var(--text)] placeholder:text-[var(--mute)] focus:border-[var(--text)] focus:outline-none";

  return (
    <div className="cb-root min-h-screen overflow-x-hidden pb-28 lg:pb-16 print:bg-white print:pb-0">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-8">
        {/* Top bar + Hero */}
        <header className="cb-noprint pt-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href={backHref}
                aria-label="Back to tournament"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--rule)] text-[var(--text)] hover:border-[var(--text)]"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <span className="truncate text-sm font-semibold text-[var(--text)]">{title}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={fixturesHref}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-[var(--text)] px-4 text-xs font-bold text-[var(--text)] hover:bg-[var(--board)]"
              >
                <ListOrdered className="h-3.5 w-3.5" aria-hidden />
                <span>Fixtures</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleRefresh()}
                disabled={refreshing}
                aria-label="Refresh"
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--rule)] text-[var(--text)] hover:border-[var(--text)] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          <h1 className="cb-display mt-5 text-4xl font-black tracking-tight text-[var(--text)] sm:text-5xl md:text-6xl">
            Court board
          </h1>

          {/* Split-flap stats */}
          <dl className="mt-5 flex flex-wrap gap-7 sm:gap-10">
            {[
              { label: "Active courts", value: stats.active },
              { label: "Live now", value: stats.live },
              { label: "Matches waiting", value: stats.waiting },
            ].map((s) => (
              <div key={s.label} className="flex flex-col gap-1.5">
                <dd className="text-3xl sm:text-4xl">
                  <SplitFlaps value={pad2(s.value)} />
                </dd>
                <dt className="text-xs font-semibold text-[var(--mute)]">{s.label}</dt>
              </div>
            ))}
          </dl>
        </header>

        {/* Departure Board (#courts) */}
        <section
          id="courts"
          className={`cb-noprint mt-8 ${tab === "courts" ? "" : "hidden"} lg:block`}
        >
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <h2 className="cb-display text-lg font-extrabold tracking-tight text-[var(--text)] sm:text-xl">
              Tap a row for the umpire pass
            </h2>
            <button
              type="button"
              onClick={() => setAdding((v) => !v)}
              aria-expanded={adding}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 border-[var(--rule)] bg-[var(--card)] px-3.5 text-xs font-bold text-[var(--text)] hover:border-[var(--text)]"
            >
              {adding ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {adding ? "Close" : "Add court"}
            </button>
          </div>

          {adding && (
            <form
              onSubmit={handleAddCourt}
              className="mb-4 grid gap-3 rounded-[22px] border-2 border-[var(--rule)] bg-[var(--card)] p-4 sm:grid-cols-[minmax(0,1fr)_13rem_auto] sm:items-end"
            >
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--text)]">
                  Court name
                </span>
                <input
                  autoFocus
                  type="text"
                  value={newCourtName}
                  onChange={(e) => setNewCourtName(e.target.value)}
                  placeholder="Court 5"
                  className={inputCls}
                />
              </label>
              <div>
                <span className="mb-1.5 block text-xs font-bold text-[var(--text)]">Surface</span>
                <Select
                  label="Court surface"
                  value={newSurface}
                  options={SURFACES}
                  onChange={setNewSurface}
                />
              </div>
              <button
                type="submit"
                disabled={savingCourt || !newCourtName.trim()}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--coral)] px-5 text-xs font-extrabold text-white hover:opacity-90 disabled:opacity-50"
              >
                {savingCourt && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Add court &amp; create QR
              </button>
            </form>
          )}

          <div className="rounded-[26px] border-2 border-[var(--rule)] bg-[var(--board)] p-1.5 sm:p-2">
            <div className="hidden grid-cols-[130px_165px_1fr_140px_76px] px-5 pb-2 pt-3 text-xs font-semibold text-[var(--mute)] md:grid">
              <span>Court</span>
              <span>Status</span>
              <span>Now playing</span>
              <span className="text-center">Score</span>
              <span />
            </div>

            {loading ? (
              <div className="space-y-2 p-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-16 animate-pulse rounded-2xl bg-[var(--floor)]/60"
                  />
                ))}
              </div>
            ) : courts.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <p className="text-sm font-bold text-[var(--text)]">No courts yet</p>
                <p className="mt-1 text-xs text-[var(--mute)]">
                  Add your first court to get a QR code for umpires.
                </p>
              </div>
            ) : (
              <div>
                {courts.map((court, idx) => (
                  <CourtBoardRow
                    key={court.id}
                    court={court}
                    index={idx}
                    selected={passOpen && selectedCourt?.id === court.id}
                    queuedCount={queuedByCourt[court.courtNumber] || 0}
                    onSelect={() => {
                      setSelectedId(court.id);
                      setPassOpen(true);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Match Queue (#queue) */}
        <div className={`mt-9 ${tab === "queue" ? "" : "hidden"} lg:block`}>
          <CourtQueuePanel
            courtNames={courts.map((c) => c.courtNumber)}
            matches={matches}
            onSyncSchedule={async (courtCount, consolidate) => {
              const res = await backendApi.syncCourtSchedule(tournamentId, {
                courtCount,
                consolidate,
              });
              if (!res) {
                showToast("Could not update courts and schedule", "error");
                return;
              }
              showToast(
                res.consolidated
                  ? `Remaining matches moved onto ${res.activeCourts} court(s)`
                  : `${res.activeCourts} court(s) ready, matches queued back to back`,
                "success"
              );
              await loadCourts();
            }}
            onChangeMatchCourt={async (category, matchId, court) => {
              const res = await backendApi.assignMatchCourt(tournamentId, {
                category,
                matchId,
                court,
              });
              if (!res) {
                showToast("Could not change the match court", "error");
                return;
              }
              showToast(`Match moved to ${court}`, "success");
              await loadCourts();
            }}
          />
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Sections"
        className="cb-noprint fixed inset-x-3 bottom-3 z-40 grid grid-cols-2 gap-1.5 rounded-[22px] border-2 border-[var(--rule)] bg-[var(--board)] p-1.5 shadow-xl lg:hidden"
      >
        {(
          [
            { key: "courts", label: "Courts" },
            { key: "queue", label: "Match queue" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            aria-selected={tab === t.key}
            onClick={() => {
              setTab(t.key);
              window.scrollTo(0, 0);
            }}
            className={`h-11 rounded-2xl text-xs font-extrabold transition-colors ${
              tab === t.key
                ? "bg-[var(--coral)] text-white"
                : "text-[var(--mute)] hover:text-[var(--text)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Boarding-pass drawer */}
      <UmpirePassDrawer
        open={passOpen}
        court={selectedCourt}
        courtIndex={selectedIndex}
        matches={matches}
        busy={busyId === selectedCourt?.id}
        onClose={() => setPassOpen(false)}
        onPrint={() => window.print()}
        onShare={() => selectedCourt && void handleShare(selectedCourt)}
        onRenew={() => selectedCourt && void handleRenew(selectedCourt)}
        onRevoke={() => selectedCourt && void handleRevoke(selectedCourt)}
        onCopyCode={() => selectedCourt && void handleCopyCode(selectedCourt)}
      />
    </div>
  );
}
