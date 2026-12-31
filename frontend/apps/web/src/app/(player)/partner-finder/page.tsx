"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Bell, Check, ChevronDown, LayoutGrid, Layers, Loader2, ShieldCheck, Sparkles, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { backendApi, partnerFinderApi } from "@/lib/api";
import { getRealtimeSocket } from "@/lib/realtime";
import { PartnerMatchCard } from "@/features/partner-finder/PartnerMatchCard";
import { PartnerSwipeDeck } from "@/features/partner-finder/PartnerSwipeDeck";
import { PartnerRequestsList } from "@/features/partner-finder/PartnerRequestsList";
import {
  CourtFormationModal,
  type CourtRoleOption,
} from "@/features/partner-finder/CourtFormationModal";
import type {
  PartnerMatchCandidate,
  PartnerSkillSummary,
} from "@/features/partner-finder/types";

const RACKET_CATEGORIES = ["Men's Doubles", "Mixed Doubles", "Women's Doubles"];

const SPORT_CATEGORIES: Record<string, string[]> = {
  FUTSAL: ["5v5 Open", "7v7 Turf", "Corporate 5s"],
  FOOTBALL: ["5v5 Open", "7v7 Turf", "Corporate 5s"],
  BOX_CRICKET: ["6v6 Open", "8v8 Turf", "Corporate 6s"],
  BASKETBALL_3X3: ["3x3 Open", "Mixed 3x3"],
  VOLLEYBALL: ["6v6 Open", "4v4 Turf"],
};

function inferSport(rawSport: unknown, title: string): string {
  if (typeof rawSport === "string" && rawSport.trim()) {
    return rawSport.trim().toUpperCase().replace(/[\s-]+/g, "_");
  }
  const t = title.toLowerCase();
  if (t.includes("futsal") || t.includes("football") || t.includes("5s")) return "FUTSAL";
  if (t.includes("cricket")) return "BOX_CRICKET";
  if (t.includes("basketball") || t.includes("3x3")) return "BASKETBALL_3X3";
  if (t.includes("volleyball")) return "VOLLEYBALL";
  if (t.includes("pickleball")) return "PICKLEBALL";
  if (t.includes("padel")) return "PADEL";
  if (t.includes("tennis") && !t.includes("table")) return "TENNIS";
  if (t.includes("table tennis") || t.includes("ping pong")) return "TABLE_TENNIS";
  if (t.includes("squash")) return "SQUASH";
  return "BADMINTON";
}

function isTeamSport(sport: string): boolean {
  return ["FUTSAL", "FOOTBALL", "BOX_CRICKET", "BASKETBALL_3X3", "VOLLEYBALL"].includes(sport);
}

interface TournamentOption {
  id: string;
  title: string;
  sport: string;
  categories: string[];
}

interface CustomSelectOption {
  value: string;
  label: string;
}

function CustomSelect({
  value,
  options,
  placeholder,
  onChange,
}: {
  value: string;
  options: CustomSelectOption[];
  placeholder?: string;
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const activeLabel =
    options.find((o) => o.value === value)?.label ?? placeholder ?? "Select";

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`w-full min-h-[46px] flex items-center justify-between gap-3 rounded-2xl border px-4 text-sm font-semibold transition-all cursor-pointer ${
          open
            ? "border-[#ffc300] bg-[#13161f] text-white shadow-[0_0_0_3px_rgba(255,195,0,0.12)]"
            : "border-white/15 bg-[#090b10] text-[#eef0f3] hover:border-white/30"
        }`}
      >
        <span className="truncate">{activeLabel}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#9aa0a9] transition-transform duration-200 ${
            open ? "rotate-180 text-[#ffc300]" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-2 max-h-60 overflow-y-auto rounded-2xl border border-white/15 bg-[#0d1016]/98 p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.8)] backdrop-blur-xl animate-[fade-up_0.16s_ease_both]"
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#ffc300]/15 text-[#ffc300]"
                      : "text-[#eef0f3] hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && <Check className="h-4 w-4 shrink-0 text-[#ffc300]" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function PartnerFinderInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<"matches" | "requests">(
    searchParams.get("tab") === "requests" ? "requests" : "matches"
  );
  const [viewMode, setViewMode] = useState<"swipe" | "grid">("swipe");
  const [tournaments, setTournaments] = useState<TournamentOption[]>([]);
  const [tournamentId, setTournamentId] = useState(searchParams.get("tournamentId") || "");
  const [category, setCategory] = useState(RACKET_CATEGORIES[0]);

  const [loading, setLoading] = useState(true);
  const [mySkill, setMySkill] = useState<PartnerSkillSummary | null>(null);
  const [matches, setMatches] = useState<PartnerMatchCandidate[]>([]);
  const [incoming, setIncoming] = useState<Array<Record<string, unknown>>>([]);
  const [outgoing, setOutgoing] = useState<Array<Record<string, unknown>>>([]);
  const [challengeTarget, setChallengeTarget] = useState<PartnerMatchCandidate | null>(null);
  const [sendingInvite, setSendingInvite] = useState(false);
  const [busyReqId, setBusyReqId] = useState<string | null>(null);
  const [llmEnabled, setLlmEnabled] = useState(false);

  const loadData = useCallback(async () => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    const [mRes, rRes, tRes] = await Promise.all([
      partnerFinderApi.findMatches(tournamentId || undefined, category),
      partnerFinderApi.listRequests(),
      backendApi.listTournaments(),
    ]);
    if (mRes) {
      setMySkill((mRes.mySkill as PartnerSkillSummary) || null);
      setMatches((mRes.matches as PartnerMatchCandidate[]) || []);
      setLlmEnabled(Boolean(mRes.llmEnabled));
    }
    if (rRes) {
      setIncoming(rRes.incoming || []);
      setOutgoing(rRes.outgoing || []);
    }
    if (Array.isArray(tRes)) {
      setTournaments(
        tRes.map((t) => {
          const title = String(t.title || "Tournament");
          const sport = inferSport(t.sport, title);
          const rawCats = Array.isArray(t.categories)
            ? (t.categories as Array<string | { name?: string }>)
                .map((c) => (typeof c === "string" ? c : c.name || ""))
                .filter(Boolean)
            : [];
          const fallbackCats = SPORT_CATEGORIES[sport] || RACKET_CATEGORIES;
          return {
            id: String(t.id),
            title,
            sport,
            categories: rawCats.length ? rawCats : fallbackCats,
          };
        })
      );
    }
    setLoading(false);
  }, [user, authLoading, tournamentId, category]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    const socket = getRealtimeSocket(user?.role);
    const onNotif = (n: { type?: string }) => {
      if (n.type?.startsWith("PARTNER_")) {
        void loadData();
      }
    };
    socket.on("notification", onNotif);
    return () => {
      socket.off("notification", onNotif);
    };
  }, [user?.role, loadData]);

  const handleConfirmChallenge = async (courtRole: CourtRoleOption, message?: string) => {
    if (!challengeTarget) return;
    setSendingInvite(true);
    const res = await partnerFinderApi.sendRequest({
      recipientId: challengeTarget.id,
      tournamentId: tournamentId || undefined,
      category: activeCategory,
      courtRole,
      message,
    });
    setSendingInvite(false);
    if (!res) {
      showToast("Could not send challenge (skill guard or duplicate pending invite)", "error");
      return;
    }
    showToast(`Court Challenge sent to ${challengeTarget.name}!`, "success");
    setChallengeTarget(null);
    void loadData();
  };

  const handleRespond = async (id: string, action: "ACCEPTED" | "DECLINED") => {
    setBusyReqId(id);
    const res = await partnerFinderApi.respondToRequest(id, action);
    setBusyReqId(null);
    if (!res) {
      showToast("Could not update partner challenge", "error");
      return;
    }
    showToast(action === "ACCEPTED" ? "Accepted! 15-min Split-Pay is open." : "Declined.", "info");
    void loadData();
  };

  const handleCancelRequest = async (id: string) => {
    setBusyReqId(id);
    const res = await partnerFinderApi.cancelRequest(id);
    setBusyReqId(null);
    if (!res) {
      showToast("Could not cancel invite", "error");
      return;
    }
    showToast("Invite cancelled.", "info");
    void loadData();
  };

  const handlePayShare = async (id: string, mode: "HALF" | "COVER_REMAINING") => {
    setBusyReqId(id);
    const res = await partnerFinderApi.payPartnerShare(id, mode);
    setBusyReqId(null);
    if (!res) {
      showToast("Payment failed or already settled", "error");
      return;
    }
    showToast(
      res.split_status === "BOTH_PAID"
        ? "Duo locked & registered! Host has been notified."
        : "Your 50% share paid! 15-min hold active for partner.",
      "success"
    );
    void loadData();
  };

  const handleRefundOrRematch = async (id: string, choice: "REMATCH_CREDIT" | "INSTANT_REFUND") => {
    setBusyReqId(id);
    const res = await partnerFinderApi.refundOrRematchPartner(id, choice);
    setBusyReqId(null);
    if (!res) {
      showToast("Could not release share", "error");
      return;
    }
    showToast("50% share released as Rematch Credit / Refund.", "info");
    void loadData();
  };

  const selectedTournament = tournaments.find((t) => t.id === tournamentId) || null;
  const activeSport = selectedTournament?.sport || "BADMINTON";
  const teamSport = isTeamSport(activeSport);
  const availableCategories = selectedTournament?.categories?.length
    ? selectedTournament.categories
    : SPORT_CATEGORIES[activeSport] || RACKET_CATEGORIES;
  const activeCategory = availableCategories.includes(category)
    ? category
    : availableCategories[0];

  const handleTournamentChange = (newId: string) => {
    setTournamentId(newId);
    const nextT = tournaments.find((t) => t.id === newId);
    if (nextT?.categories?.length) {
      setCategory(nextT.categories[0]);
    } else {
      setCategory(RACKET_CATEGORIES[0]);
    }
  };

  if (!authLoading && !user && !loading) {
    return (
      <div className="min-h-[70vh] bg-[#06070a] flex items-center justify-center p-4">
        <div className="max-w-sm w-full rounded-3xl bg-[#0d1016] border border-white/15 p-7 text-center space-y-4 shadow-[0_24px_70px_rgba(0,0,0,0.6)]">
          <Users className="w-10 h-10 text-[#ffc300] mx-auto" />
          <h1 className="text-xl font-bold text-white">Sign in to find a partner</h1>
          <p className="text-sm text-[#b4bac3]">
            Skill-matched doubles connects real verified players in your city &amp; area.
          </p>
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="rounded-full bg-[#ffc300] hover:bg-white text-[#06070a] px-7 py-3 text-sm font-bold transition-colors cursor-pointer"
          >
            Sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#06070a] text-[#eef0f3] py-8 sm:py-12">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="relative z-20 rounded-3xl border border-white/15 bg-gradient-to-br from-[#192b88]/35 via-[#0f1320] to-[#080a10] p-6 sm:p-8 space-y-5 shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#ffc300]">
                <Sparkles className="w-4 h-4" />
                <span>
                  {activeSport.replace(/_/g, " ")} ·{" "}
                  {llmEnabled ? "Suggested teammates · AI notes" : "Skill-matched suggestions"}
                </span>
              </span>
              <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
                {teamSport ? "Find your squad teammate" : "Choose your doubles partner"}
              </h1>
            </div>

            {mySkill && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border ${
                  mySkill.isRatingVerified
                    ? "bg-[#6dff9c]/10 border-[#6dff9c]/35 text-[#6dff9c]"
                    : "bg-[#192b88]/40 border-[#c7dad9]/25 text-[#c7dad9]"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {mySkill.isRatingVerified
                    ? `Verified ${mySkill.verifiedTier} (${mySkill.rating} ELO)`
                    : "Unrated (0 platform matches)"}
                </span>
              </span>
            )}
          </div>

          <p className="text-sm text-[#c7dad9] rounded-2xl bg-[#06070a]/55 border border-white/10 px-4 py-3 leading-relaxed">
            Gelavu suggests career-matched partners. You pick, send the invite, and they must accept. Nobody is auto-assigned. {llmEnabled ? "Gemini writes the short fit notes; ranking stays on genuine skill rules." : "Ranking uses genuine skill rules."}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomSelect
              value={tournamentId}
              placeholder="Select tournament (optional)"
              options={[
                { value: "", label: "Select tournament (optional)" },
                ...tournaments.map((t) => ({
                  value: t.id,
                  label: `${t.title} (${t.sport.replace(/_/g, " ")})`,
                })),
              ]}
              onChange={handleTournamentChange}
            />

            <CustomSelect
              value={activeCategory}
              options={availableCategories.map((c) => ({ value: c, label: c }))}
              onChange={setCategory}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#0f1320] p-1.5 border border-white/12">
          <button
            type="button"
            onClick={() => setTab("matches")}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              tab === "matches"
                ? "bg-gradient-to-r from-[#ffc300] to-[#ff9f00] text-[#06070a] shadow-[0_6px_20px_rgba(255,180,0,0.25)]"
                : "text-[#c7dad9] hover:text-white"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Suggestions ({matches.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("requests")}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              tab === "requests"
                ? "bg-gradient-to-r from-[#ffc300] to-[#ff9f00] text-[#06070a] shadow-[0_6px_20px_rgba(255,180,0,0.25)]"
                : "text-[#c7dad9] hover:text-white"
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Lobby ({incoming.length + outgoing.length})</span>
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm font-semibold text-[#b4bac3]">
            <Loader2 className="w-4 h-4 animate-spin text-[#ffc300]" />
            <span>Finding compatible local players...</span>
          </div>
        ) : tab === "matches" ? (
          matches.length === 0 ? (
            <div className="rounded-3xl bg-[#0d1016] border border-white/10 p-8 text-center text-sm text-[#9aa0a9]">
              No compatible local players found in your city &amp; verified skill band yet.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-white">
                  {viewMode === "swipe" ? "Swipe to pair up" : "All compatible players"}
                </h2>
                <div className="inline-flex rounded-full border border-white/15 bg-[#0d1016] p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode("swipe")}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      viewMode === "swipe" ? "bg-[#ffc300] text-[#06070a]" : "text-[#b4bac3] hover:text-white"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Swipe Deck</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      viewMode === "grid" ? "bg-[#ffc300] text-[#06070a]" : "text-[#b4bac3] hover:text-white"
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Grid</span>
                  </button>
                </div>
              </div>

              {viewMode === "swipe" ? (
                <PartnerSwipeDeck
                  candidates={matches}
                  sport={activeSport}
                  sendingId={sendingInvite ? (challengeTarget?.id ?? null) : null}
                  onInvite={(cand) => setChallengeTarget(cand)}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {matches.map((c) => (
                    <PartnerMatchCard
                      key={c.id}
                      candidate={c}
                      sport={activeSport}
                      sending={sendingInvite && challengeTarget?.id === c.id}
                      onSendInvite={(cand) => setChallengeTarget(cand)}
                    />
                  ))}
                </div>
              )}
            </div>
          )
        ) : (
          <PartnerRequestsList
            currentUserId={user?.id || ""}
            incoming={incoming as never}
            outgoing={outgoing as never}
            busyId={busyReqId}
            onRespond={handleRespond}
            onCancel={handleCancelRequest}
            onPayShare={handlePayShare}
            onRefundOrRematch={handleRefundOrRematch}
          />
        )}
      </div>

      <CourtFormationModal
        candidate={challengeTarget}
        myRating={mySkill?.rating ?? 1200}
        category={activeCategory}
        sport={activeSport}
        sending={sendingInvite}
        onClose={() => setChallengeTarget(null)}
        onConfirm={handleConfirmChallenge}
      />
    </div>
  );
}

export default function PartnerFinderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#06070a]" />}>
      <PartnerFinderInner />
    </Suspense>
  );
}
