"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Bell, Loader2, ShieldCheck, Sparkles, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { backendApi, partnerFinderApi } from "@/lib/api";
import { getRealtimeSocket } from "@/lib/realtime";
import { PartnerMatchCard } from "@/features/partner-finder/PartnerMatchCard";
import { PartnerRequestsList } from "@/features/partner-finder/PartnerRequestsList";
import {
  CourtFormationModal,
  type CourtRoleOption,
} from "@/features/partner-finder/CourtFormationModal";
import type {
  PartnerMatchCandidate,
  PartnerSkillSummary,
} from "@/features/partner-finder/types";

const CATEGORIES = ["Men's Doubles", "Mixed Doubles", "Women's Doubles"];

function PartnerFinderInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<"matches" | "requests">(
    searchParams.get("tab") === "requests" ? "requests" : "matches"
  );
  const [tournaments, setTournaments] = useState<Array<{ id: string; title: string }>>([]);
  const [tournamentId, setTournamentId] = useState(searchParams.get("tournamentId") || "");
  const [category, setCategory] = useState(CATEGORIES[0]);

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
      setTournaments(tRes.map((t) => ({ id: String(t.id), title: String(t.title || "Tournament") })));
    }
    setLoading(false);
  }, [user, authLoading, tournamentId, category]);

  useEffect(() => {
    void loadData();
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

  const handleConfirmChallenge = async (courtRole: CourtRoleOption) => {
    if (!challengeTarget) return;
    setSendingInvite(true);
    const res = await partnerFinderApi.sendRequest({
      recipientId: challengeTarget.id,
      tournamentId: tournamentId || undefined,
      category,
      courtRole,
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

  if (!authLoading && !user && !loading) {
    return (
      <div className="min-h-[70vh] bg-[#F8F5EF] flex items-center justify-center p-4">
        <div className="max-w-sm w-full rounded-3xl bg-white border border-[#E8E2D8] p-7 text-center space-y-3 shadow-xs">
          <Users className="w-9 h-9 text-coral mx-auto" />
          <h1 className="text-lg font-black text-slate-900">Sign in to find a partner</h1>
          <p className="text-xs text-slate-500">
            Skill-matched doubles connects real verified players in your city &amp; area.
          </p>
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="rounded-full bg-coral text-white px-6 py-2.5 text-xs font-extrabold cursor-pointer"
          >
            Sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F5EF] py-6 sm:py-10">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="rounded-3xl border border-[#E8E2D8] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-coral">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{llmEnabled ? "Suggested partners · AI notes" : "Skill-matched suggestions"}</span>
              </span>
              <h1 className="mt-2 text-3xl font-black tracking-tight text-navy sm:text-4xl">
                Choose your doubles partner
              </h1>
            </div>

            {mySkill && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold border ${
                  mySkill.isRatingVerified
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {mySkill.isRatingVerified
                    ? `Verified ${mySkill.verifiedTier} (${mySkill.rating} ELO)`
                    : "Unrated (0 platform matches)"}
                </span>
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 rounded-2xl bg-[#F8F5EF] border border-[#E8E2D8] px-3.5 py-2.5">
            Gelavu suggests career-matched partners. You pick, send the invite, and they must accept. Nobody is auto-assigned. {llmEnabled ? "Gemini writes the short fit notes; ranking stays on genuine skill rules." : "Ranking uses genuine skill rules."}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={tournamentId}
              onChange={(e) => setTournamentId(e.target.value)}
              className="min-h-[42px] rounded-2xl border border-[#E8E2D8] bg-white px-3.5 text-xs font-bold text-navy focus:outline-none"
            >
              <option value="">Select tournament (optional)</option>
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[42px] rounded-2xl border border-[#E8E2D8] bg-white px-3.5 text-xs font-bold text-navy focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white p-1.5 border border-[#E8E2D8]">
          <button
            type="button"
            onClick={() => setTab("matches")}
            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
              tab === "matches" ? "bg-[#FAF8F4] text-slate-900 border border-[#E8E2D8]" : "text-slate-500"
            }`}
          >
            <Users className="w-3.5 h-3.5 text-coral" />
            <span>Suggestions ({matches.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("requests")}
            className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
              tab === "requests" ? "bg-[#FAF8F4] text-slate-900 border border-[#E8E2D8]" : "text-slate-500"
            }`}
          >
            <Bell className="w-3.5 h-3.5 text-coral" />
            <span>Lobby ({incoming.length + outgoing.length})</span>
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-coral" />
            <span>Finding compatible local players...</span>
          </div>
        ) : tab === "matches" ? (
          matches.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#E8E2D8] p-8 text-center text-xs text-slate-500">
              No compatible local players found in your city &amp; verified skill band yet.
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="text-sm font-black text-slate-900 mb-3">Suggested for you</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {matches.slice(0, 3).map((c) => (
                    <PartnerMatchCard
                      key={c.id}
                      candidate={c}
                      sending={sendingInvite && challengeTarget?.id === c.id}
                      onSendInvite={(cand) => setChallengeTarget(cand)}
                    />
                  ))}
                </div>
              </div>
              {matches.length > 3 && (
                <div>
                  <h2 className="text-sm font-black text-slate-900 mb-3">More compatible players</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {matches.slice(3).map((c) => (
                      <PartnerMatchCard
                        key={c.id}
                        candidate={c}
                        sending={sendingInvite && challengeTarget?.id === c.id}
                        onSendInvite={(cand) => setChallengeTarget(cand)}
                      />
                    ))}
                  </div>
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
            onPayShare={handlePayShare}
            onRefundOrRematch={handleRefundOrRematch}
          />
        )}
      </div>

      <CourtFormationModal
        candidate={challengeTarget}
        myRating={mySkill?.rating ?? 1200}
        category={category}
        sending={sendingInvite}
        onClose={() => setChallengeTarget(null)}
        onConfirm={handleConfirmChallenge}
      />
    </div>
  );
}

export default function PartnerFinderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F5EF]" />}>
      <PartnerFinderInner />
    </Suspense>
  );
}
