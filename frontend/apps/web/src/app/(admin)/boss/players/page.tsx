"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Ban,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { bossApi, type BossPlayerItem } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { AdminPageShell } from "@/components/layout/DashboardTypography";
import { BossCommandHeader } from "@/features/admin/BossCommandHeader";

type SegmentTab = "ALL" | "PLAYERS_ONLY" | "HOSTS" | "VERIFIED" | "SUSPENDED";
const PAGE_SIZE = 12;

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function getEloTier(rating: number): { label: string; cls: string } {
  if (rating >= 1650) return { label: "Elite", cls: "bg-[#FF5A47]/15 text-[#FF5A47] border-[#FF5A47]/30" };
  if (rating >= 1450) return { label: "Advanced", cls: "bg-[#0A0A0A] text-white border-[#0A0A0A]" };
  if (rating >= 1250) return { label: "Intermediate", cls: "bg-[#3BF0B0]/20 text-[#087A58] border-[#3BF0B0]/40" };
  return { label: "Club", cls: "bg-[#F4F4F5] text-[#6B6B70] border-[#E4E4E7]" };
}

export default function BossPlayersPage() {
  const { showToast } = useToast();
  const [players, setPlayers] = useState<BossPlayerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState<SegmentTab>("ALL");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [eloDraft, setEloDraft] = useState<Record<string, string>>({});

  const loadPlayers = useCallback(async () => {
    setLoading(true);
    const list = await bossApi.listPlayers(query, "ALL");
    if (Array.isArray(list)) {
      setPlayers(list);
    }
    setLoading(false);
  }, [query]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      void loadPlayers();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadPlayers]);

  const counts = useMemo(() => {
    return {
      all: players.length,
      playersOnly: players.filter((p) => !p.roles.includes("HOST") && !p.roles.includes("ADMIN")).length,
      hosts: players.filter((p) => p.roles.includes("HOST")).length,
      verified: players.filter((p) => p.playerProfile?.isVerified).length,
      suspended: players.filter((p) => !p.isActive).length,
    };
  }, [players]);

  const filtered = useMemo(() => {
    return players.filter((p) => {
      if (segment === "PLAYERS_ONLY") return !p.roles.includes("HOST") && !p.roles.includes("ADMIN");
      if (segment === "HOSTS") return p.roles.includes("HOST");
      if (segment === "VERIFIED") return Boolean(p.playerProfile?.isVerified);
      if (segment === "SUSPENDED") return !p.isActive;
      return true;
    });
  }, [players, segment]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleToggleActive = async (p: BossPlayerItem) => {
    setBusyId(p.id);
    const res = await bossApi.updatePlayer(p.id, { isActive: !p.isActive });
    setBusyId(null);
    if (!res?.updated) {
      showToast("Could not update account status", "error");
      return;
    }
    setPlayers((prev) =>
      prev.map((item) => (item.id === p.id ? { ...item, isActive: res.isActive } : item))
    );
    showToast(
      res.isActive ? `${p.name} activated` : `${p.name} suspended`,
      res.isActive ? "success" : "info"
    );
  };

  const handleToggleVerified = async (p: BossPlayerItem) => {
    const nextVal = !(p.playerProfile?.isVerified ?? false);
    setBusyId(p.id);
    const res = await bossApi.updatePlayer(p.id, { isVerified: nextVal });
    setBusyId(null);
    if (!res?.updated) {
      showToast("Could not update verification badge", "error");
      return;
    }
    await loadPlayers();
    showToast(
      res.isVerified ? `${p.name} Athlete Pass verified` : `Verification removed for ${p.name}`,
      "success"
    );
  };

  const handleSaveElo = async (p: BossPlayerItem, explicitRating?: number) => {
    const raw = explicitRating ?? Number(eloDraft[p.id] ?? p.playerProfile?.rating ?? 1200);
    if (!Number.isFinite(raw) || raw < 400 || raw > 3000) {
      showToast("Enter an ELO rating between 400 and 3000", "error");
      return;
    }
    setBusyId(p.id);
    const res = await bossApi.updatePlayer(p.id, { rating: raw });
    setBusyId(null);
    if (!res?.updated) {
      showToast("Could not update ELO rating", "error");
      return;
    }
    setEloDraft((prev) => ({ ...prev, [p.id]: String(res.rating) }));
    await loadPlayers();
    showToast(`${p.name} ELO updated to ${res.rating}`, "success");
  };

  return (
    <AdminPageShell>
      {/* Executive Command Header */}
      <BossCommandHeader
        eyebrow="Athlete & Access Control"
        title="Players Control"
        subtitle="Inspect every athlete and dual-role host, verify official Athlete Passes, calibrate ELO tiers, or suspend accounts in real time."
        icon={<UserCheck className="h-5 w-5" />}
        metrics={[
          { label: "Directory", value: counts.all, flap: true },
          { label: "Verified", value: counts.verified, flap: true, accent: "mint" },
          { label: "Dual-Role", value: counts.hosts, flap: true, accent: "coral" },
        ]}
        onRefresh={() => void loadPlayers()}
        refreshing={loading}
      />

      {/* Executive Segment KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            key: "PLAYERS_ONLY" as SegmentTab,
            label: "Players Only",
            value: counts.playersOnly,
            note: "Athletes without Host role",
            bar: "bg-[#0A0A0A]",
            ring: "ring-2 ring-[#0A0A0A] border-[#0A0A0A]",
          },
          {
            key: "VERIFIED" as SegmentTab,
            label: "Verified Passes",
            value: counts.verified,
            note: "Boss-approved athletes",
            bar: "bg-[#3BF0B0]",
            ring: "ring-2 ring-[#087A58] border-[#087A58]",
          },
          {
            key: "HOSTS" as SegmentTab,
            label: "Dual-Role (Host)",
            value: counts.hosts,
            note: "Athletes who also host",
            bar: "bg-[#FF5A47]",
            ring: "ring-2 ring-[#FF5A47] border-[#FF5A47]",
          },
          {
            key: "SUSPENDED" as SegmentTab,
            label: "Suspended",
            value: counts.suspended,
            note: "Restricted from entry",
            bar: "bg-amber-500",
            ring: "ring-2 ring-amber-500 border-amber-500",
          },
        ].map((card) => {
          const isActive = segment === card.key;
          const pct = counts.all > 0 ? Math.round((card.value / counts.all) * 100) : 0;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                setSegment(isActive ? "ALL" : card.key);
                setPage(1);
              }}
              className={`group relative overflow-hidden rounded-2xl border-2 bg-white p-4 sm:p-5 text-left transition-all hover:-translate-y-0.5 shadow-[0_2px_12px_-4px_rgba(10,10,10,0.06)] ${
                isActive ? `${card.ring} shadow-lg` : "border-[#E4E4E7] hover:border-[#0A0A0A]/40"
              }`}
            >
              <span className={`absolute inset-y-0 left-0 w-1.5 ${card.bar}`} />
              <div className="pl-2 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#6B6B70]">
                    {card.label}
                  </p>
                  <span className="text-[10px] font-black tabular-nums text-[#0A0A0A]/50">
                    {pct}%
                  </span>
                </div>
                <p className="cb-flapfont text-3xl sm:text-4xl font-black tabular-nums text-[#0A0A0A] leading-none">
                  {card.value}
                </p>
                <div className="space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${card.bar}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-[#6B6B70]">{card.note}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Segregated Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border-2 border-[#E4E4E7] bg-white p-3.5 sm:p-4 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B6B70] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search athlete name, email, city or phone..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] text-sm font-semibold text-[#0A0A0A] placeholder:text-[#6B6B70] focus:bg-white focus:border-[#0A0A0A] focus:outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "ALL", label: "All", count: counts.all },
              { key: "PLAYERS_ONLY", label: "Players", count: counts.playersOnly },
              { key: "HOSTS", label: "Hosts", count: counts.hosts },
              { key: "VERIFIED", label: "Verified", count: counts.verified },
              { key: "SUSPENDED", label: "Suspended", count: counts.suspended },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setSegment(tab.key);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all ${
                segment === tab.key
                  ? "bg-[#0A0A0A] text-white shadow-sm"
                  : "bg-[#F4F4F5] text-[#6B6B70] hover:bg-[#E4E4E7] hover:text-[#0A0A0A]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-black tabular-nums ${
                  segment === tab.key
                    ? "bg-white/15 text-[#3BF0B0]"
                    : "bg-white text-[#0A0A0A]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Directory Table */}
      <div className="rounded-[24px] border-2 border-[#E4E4E7] bg-white overflow-hidden shadow-sm">
        {/* Crisp Obsidian Column Headers */}
        <div className="hidden md:grid md:grid-cols-[2.2fr_1.2fr_1.2fr_1fr_44px] items-center gap-4 px-5 py-3.5 bg-[#0A0A0A] text-xs font-extrabold uppercase tracking-[0.12em] text-white/90">
          <span>Athlete &amp; Contact</span>
          <span>City &amp; Area</span>
          <span>Role &amp; Pass</span>
          <span className="text-right">ELO &amp; Entries</span>
          <span className="sr-only">Inspect</span>
        </div>

        {loading && players.length === 0 ? (
          <div className="p-10 text-center text-sm font-semibold text-[#6B6B70]">
            Loading athlete directory...
          </div>
        ) : visible.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-base font-black text-[#0A0A0A]">No athletes match this filter</p>
            <p className="text-xs font-medium text-[#6B6B70]">
              Try clearing your search or switching back to the All tab.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E4E4E7]">
            {visible.map((p) => {
              const isExpanded = expandedId === p.id;
              const isVerified = Boolean(p.playerProfile?.isVerified);
              const rating = p.playerProfile?.rating ?? 1200;
              const tier = getEloTier(rating);
              const draftVal = eloDraft[p.id] ?? String(rating);
              const isHost = p.roles.includes("HOST");

              return (
                <div
                  key={p.id}
                  className={`transition-colors ${
                    !p.isActive ? "bg-rose-50/40" : isExpanded ? "bg-[#F4F4F5]/60" : "hover:bg-[#F4F4F5]/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : p.id)}
                    className="w-full px-5 py-4 flex flex-col md:grid md:grid-cols-[2.2fr_1.2fr_1.2fr_1fr_44px] md:items-center gap-3 md:gap-4 text-left"
                  >
                    {/* Athlete & Contact */}
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative shrink-0">
                        <div
                          className={`grid h-11 w-11 place-items-center rounded-xl text-xs font-black tracking-wider border-2 ${
                            !p.isActive
                              ? "border-rose-300 bg-rose-100 text-rose-700"
                              : isHost
                                ? "border-[#FF5A47]/40 bg-[#FF5A47]/10 text-[#FF5A47]"
                                : "border-[#0A0A0A]/15 bg-[#0A0A0A] text-white"
                          }`}
                        >
                          {getInitials(p.name)}
                        </div>
                        {isVerified && (
                          <span
                            title="Verified Athlete Pass"
                            className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-[#3BF0B0] text-[#0A0A0A] ring-2 ring-white"
                          >
                            <BadgeCheck className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[15px] font-extrabold text-[#0A0A0A] truncate">
                            {p.name}
                          </span>
                          {!p.isActive && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                              Suspended
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-zinc-700 truncate mt-0.5">
                          {p.email}
                          {p.phone ? ` · ${p.phone}` : ""}
                        </p>
                      </div>
                    </div>

                    {/* City & Area */}
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A0A0A] truncate">
                      <MapPin className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
                      <span className="truncate">
                        {p.city || "Unset"}
                        {p.playerProfile?.area ? `, ${p.playerProfile.area}` : ""}
                      </span>
                    </div>

                    {/* Role & Pass */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {p.roles.map((r) => (
                        <span
                          key={r}
                          className={`rounded-lg px-2.5 py-1 text-[10px] font-black uppercase tracking-wider border ${
                            r === "HOST"
                              ? "border-[#FF5A47]/30 bg-[#FF5A47]/10 text-[#FF5A47]"
                              : "border-[#E4E4E7] bg-[#F4F4F5] text-[#0A0A0A]"
                          }`}
                        >
                          {r}
                        </span>
                      ))}
                      {isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[#3BF0B0]/50 bg-[#E9FFF7] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#087A58]">
                          <BadgeCheck className="h-3 w-3" /> Pass
                        </span>
                      ) : (
                        <span className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B6B70]">
                          Standard
                        </span>
                      )}
                    </div>

                    {/* ELO & Entries */}
                    <div className="flex md:flex-col md:items-end items-center justify-between gap-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${tier.cls}`}
                        >
                          {tier.label}
                        </span>
                        <span className="cb-flapfont text-xl font-black tabular-nums text-[#0A0A0A]">
                          {rating}
                        </span>
                      </div>
                      <div className="hidden md:block h-1.5 w-24 overflow-hidden rounded-full bg-[#F4F4F5]">
                        <div
                          className="h-full rounded-full bg-[#0A0A0A] transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(12, Math.round(((rating - 800) / 1400) * 100)))}%`,
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-[#6B6B70]">
                        {p.registrationsCount} {p.registrationsCount === 1 ? "entry" : "entries"}
                      </span>
                    </div>

                    {/* Chevron */}
                    <div className="hidden md:flex justify-end">
                      <span
                        className={`grid h-8 w-8 place-items-center rounded-lg border transition-colors ${
                          isExpanded
                            ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                            : "border-[#E4E4E7] bg-white text-[#6B6B70]"
                        }`}
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </div>
                  </button>

                  {/* Executive Account Command Drawer */}
                  {isExpanded && (
                    <div className="border-t-2 border-[#E4E4E7] bg-white px-5 py-5">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                        <div className="flex flex-wrap items-end gap-3">
                          <div>
                            <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-[#6B6B70] mb-1.5">
                              <Sparkles className="h-3 w-3 text-[#FF5A47]" />
                              Calibrate ELO Rating
                            </label>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => void handleSaveElo(p, Math.max(400, rating - 25))}
                                className="h-10 rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-black text-[#0A0A0A] hover:border-[#0A0A0A] disabled:opacity-50"
                              >
                                -25
                              </button>
                              <input
                                type="number"
                                min={400}
                                max={3000}
                                value={draftVal}
                                onChange={(e) =>
                                  setEloDraft((prev) => ({ ...prev, [p.id]: e.target.value }))
                                }
                                className="w-24 h-10 rounded-xl border-2 border-[#E4E4E7] bg-white px-3 text-center cb-flapfont text-lg font-black text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => void handleSaveElo(p, Math.min(3000, rating + 25))}
                                className="h-10 rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-black text-[#0A0A0A] hover:border-[#0A0A0A] disabled:opacity-50"
                              >
                                +25
                              </button>
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => void handleSaveElo(p)}
                                className="h-10 rounded-xl bg-[#0A0A0A] px-4 text-xs font-extrabold text-white hover:bg-[#27272A] disabled:opacity-50"
                              >
                                Save ELO
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleToggleVerified(p)}
                            className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs font-extrabold border-2 transition-colors disabled:opacity-50 ${
                              isVerified
                                ? "border-[#E4E4E7] bg-[#F4F4F5] text-[#0A0A0A] hover:border-[#0A0A0A]"
                                : "border-[#087A58] bg-[#E9FFF7] text-[#087A58] hover:bg-[#3BF0B0]/30"
                            }`}
                          >
                            <ShieldCheck className="w-4 h-4" />
                            <span>{isVerified ? "Revoke Athlete Pass" : "Verify Athlete Pass"}</span>
                          </button>

                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleToggleActive(p)}
                            className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs font-extrabold transition-colors disabled:opacity-50 ${
                              p.isActive
                                ? "bg-[#FF5A47] text-white hover:bg-[#e94b39]"
                                : "bg-[#087A58] text-white hover:bg-emerald-700"
                            }`}
                          >
                            <Ban className="w-4 h-4" />
                            <span>{p.isActive ? "Suspend Account" : "Reinstate Account"}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border-2 border-[#E4E4E7] bg-white px-5 py-3.5">
          <p className="text-xs font-bold text-[#6B6B70]">
            Showing{" "}
            <span className="font-black text-[#0A0A0A]">
              {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)}
            </span>{" "}
            of <span className="font-black text-[#0A0A0A]">{filtered.length}</span> accounts
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-extrabold text-[#0A0A0A] hover:border-[#0A0A0A] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="rounded-xl bg-[#0A0A0A] px-3.5 py-2 text-xs font-black tabular-nums text-white">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-extrabold text-[#0A0A0A] hover:border-[#0A0A0A] disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </AdminPageShell>
  );
}
