"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  MapPin,
  MessageSquareHeart,
  Star,
  Trophy,
} from "lucide-react";
import {
  bossApi,
  type BossFeedbackItem,
  type BossFeedbackResponse,
  type FeedbackProblemCategory,
} from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { AdminPageShell } from "@/components/layout/DashboardTypography";
import { BossCommandHeader } from "@/features/admin/BossCommandHeader";
import { Select } from "@/features/host/courts/Select";

const CATEGORY_LABELS: Record<FeedbackProblemCategory, string> = {
  COURTS_SCHEDULING: "Venues & Schedule",
  UMPIRING_SCORING: "Officiating & Score",
  PAYMENTS_REFUNDS: "Payments & Escrow",
  MATCHMAKING_PARTNERS: "Matchmaking",
  REGISTRATION_UX: "App & Check-In",
  PRAISE_NONE: "Smooth Experience",
};

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export default function BossFeedbackPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<BossFeedbackResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"CARDS" | "SCORECARD">("CARDS");

  const [roleFilter, setRoleFilter] = useState<"ALL" | "PLAYER" | "HOST">("ALL");
  const [sentimentFilter, setSentimentFilter] = useState<"ALL" | "HAPPY" | "NEUTRAL" | "UNHAPPY">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    const res = await bossApi.listFeedback({
      role: roleFilter,
      sentiment: sentimentFilter,
      category: categoryFilter,
    });
    if (res.ok && res.data) setData(res.data);
    setLoading(false);
  }, [roleFilter, sentimentFilter, categoryFilter]);

  useEffect(() => {
    void loadFeedback();
  }, [loadFeedback]);

  const handleUpdateStatus = async (
    item: BossFeedbackItem,
    status: "ACKNOWLEDGED" | "RESOLVED"
  ) => {
    setBusyId(item.id);
    const res = await bossApi.updateFeedback(item.id, {
      bossStatus: status,
      bossNote: noteDraft[item.id] ?? item.bossNote ?? undefined,
    });
    setBusyId(null);
    if (!res.ok || !res.data?.updated) {
      showToast("Could not update feedback status", "error");
      return;
    }
    setEditingId(null);
    showToast(`Marked as ${status.toLowerCase()}`, "success");
    await loadFeedback();
  };

  const items = data?.items ?? [];
  const split = data?.roleSplit;
  const openIssues = items.filter(
    (i) => i.bossStatus === "OPEN" && i.problemCategory !== "PRAISE_NONE"
  ).length;
  const happyRate =
    items.length > 0
      ? Math.round((items.filter((i) => i.sentiment === "HAPPY").length / items.length) * 100)
      : 0;

  return (
    <AdminPageShell>
      <BossCommandHeader
        eyebrow="Player & Host Testimonials"
        title="Feedback & Reviews"
        subtitle="Clean testimonial feed from Players and Hosts, with ratings, location, tournament context, and quick resolution."
        icon={<MessageSquareHeart className="h-5 w-5" />}
        metrics={[
          { label: "Reviews", value: items.length, flap: true },
          { label: "Open Issues", value: openIssues, flap: true, accent: "coral" },
          { label: "Happy Rate", value: `${happyRate}%`, accent: "mint" },
        ]}
        onRefresh={() => void loadFeedback()}
        refreshing={loading}
      />

      {/* Compact Unified Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-[#E4E4E7] bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Role Pills */}
          <div className="inline-flex rounded-xl bg-[#F4F4F5] p-1">
            {(
              [
                { key: "ALL", label: "All" },
                { key: "PLAYER", label: `Players (${split?.playerCount ?? 0})` },
                { key: "HOST", label: `Hosts (${split?.hostCount ?? 0})` },
              ] as const
            ).map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRoleFilter(r.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                  roleFilter === r.key ? "bg-[#0A0A0A] text-white" : "text-[#6B6B70] hover:text-[#0A0A0A]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* Mood Pills */}
          <div className="inline-flex rounded-xl bg-[#F4F4F5] p-1">
            {(
              [
                { key: "ALL", label: "All Moods" },
                { key: "HAPPY", label: "Happy (4–5★)" },
                { key: "UNHAPPY", label: "Unhappy (1–2★)" },
              ] as const
            ).map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setSentimentFilter(m.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  sentimentFilter === m.key ? "bg-[#FF5A47] text-white" : "text-[#6B6B70] hover:text-[#0A0A0A]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Designed Topic Select */}
          <Select
            label="Filter by topic"
            size="compact"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: "ALL", label: "All Topics" },
              ...Object.entries(CATEGORY_LABELS).map(([k, label]) => ({
                value: k,
                label,
              })),
            ]}
            className="min-w-[170px]"
          />
        </div>

        {/* View Toggle */}
        <div className="inline-flex rounded-xl bg-[#F4F4F5] p-1 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("CARDS")}
            className={`rounded-lg px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
              viewMode === "CARDS" ? "bg-[#0A0A0A] text-white" : "text-[#6B6B70]"
            }`}
          >
            Testimonials
          </button>
          <button
            type="button"
            onClick={() => setViewMode("SCORECARD")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
              viewMode === "SCORECARD" ? "bg-[#0A0A0A] text-white" : "text-[#6B6B70]"
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-[#FF5A47]" />
            Event Scorecard
          </button>
        </div>
      </div>

      {/* Main Content */}
      {viewMode === "SCORECARD" ? (
        <div className="rounded-[24px] border border-[#E4E4E7] bg-white overflow-hidden shadow-xs">
          <div className="hidden md:grid md:grid-cols-[2fr_1.2fr_1fr_1fr_1fr_1.2fr] gap-4 bg-[#0A0A0A] px-5 py-3.5 text-[10px] font-black uppercase tracking-wider text-white/80">
            <span>Tournament</span>
            <span>Host</span>
            <span>Player Avg</span>
            <span>Host Avg</span>
            <span>Happy %</span>
            <span>Top Topic</span>
          </div>
          <div className="divide-y divide-[#E4E4E7]">
            {(data?.tournamentScorecards ?? []).length === 0 ? (
              <div className="p-10 text-center text-xs text-[#6B6B70]">
                No tournament-linked feedback yet.
              </div>
            ) : (
              (data?.tournamentScorecards ?? []).map((sc) => (
                <div
                  key={sc.tournamentId}
                  className="px-5 py-4 flex flex-col md:grid md:grid-cols-[2fr_1.2fr_1fr_1fr_1fr_1.2fr] md:items-center gap-3 text-xs"
                >
                  <div>
                    <p className="font-black text-[#0A0A0A] text-sm">{sc.tournamentTitle}</p>
                    <p className="text-[#6B6B70]">{sc.city}</p>
                  </div>
                  <p className="font-bold text-[#0A0A0A]">{sc.hostName}</p>
                  <p className="font-black text-[#0A0A0A]">
                    {sc.playerAvgRating ? `${sc.playerAvgRating}★ (${sc.playerCount})` : "—"}
                  </p>
                  <p className="font-black text-[#0A0A0A]">
                    {sc.hostAvgRating ? `${sc.hostAvgRating}★ (${sc.hostCount})` : "—"}
                  </p>
                  <p className="font-black text-[#087A58]">{sc.happyPct}%</p>
                  <span className="inline-flex w-fit rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] px-2.5 py-1 text-[10px] font-black uppercase">
                    {sc.topProblem ? CATEGORY_LABELS[sc.topProblem] : "Smooth"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[24px] border border-[#E4E4E7] bg-white p-12 text-center text-xs font-semibold text-[#6B6B70]">
          No reviews match these filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((item) => {
            const location = [item.userCity, item.userState].filter(Boolean).join(", ");
            const isEditing = editingId === item.id;

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-[22px] border bg-white p-5 shadow-xs transition-shadow hover:shadow-md ${
                  item.sentiment === "UNHAPPY" ? "border-rose-200" : "border-[#E4E4E7]"
                }`}
              >
                <div className="space-y-3.5">
                  {/* Profile Header: Avatar + Name + State/City + Stars */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.userAvatar ? (
                        <img
                          src={item.userAvatar}
                          alt={item.userName}
                          className="h-11 w-11 shrink-0 rounded-full object-cover border border-[#E4E4E7]"
                        />
                      ) : (
                        <div
                          className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-xs font-black ${
                            item.roleSource === "HOST"
                              ? "bg-[#FF5A47]/15 text-[#FF5A47]"
                              : "bg-[#0A0A0A] text-white"
                          }`}
                        >
                          {getInitials(item.userName)}
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate text-[15px] font-extrabold text-[#0A0A0A]">
                            {item.userName}
                          </h3>
                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                              item.roleSource === "HOST"
                                ? "bg-[#FF5A47]/15 text-[#D93B29]"
                                : "bg-[#F4F4F5] text-[#0A0A0A]"
                            }`}
                          >
                            {item.roleSource}
                          </span>
                        </div>
                        {location ? (
                          <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-zinc-700 truncate">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FF5A47]" />
                            <span className="truncate">{location}</span>
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs font-medium text-zinc-600 truncate">
                            {item.userEmail}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Stars */}
                    <div className="flex items-center gap-0.5 shrink-0 rounded-full bg-[#F6F6F4] px-2.5 py-1 border border-[#E4E4E7]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 ${
                            i < item.rating ? "fill-[#FF5A47] text-[#FF5A47]" : "text-[#D4D4D8]"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Tournament + Topic */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#F4F4F5] px-3 py-1 text-xs font-bold text-[#0A0A0A]">
                      {CATEGORY_LABELS[item.problemCategory]}
                    </span>
                    {item.tournamentTitle && (
                      <span className="rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-bold text-sky-900 truncate max-w-[220px]">
                        {item.tournamentTitle}
                      </span>
                    )}
                  </div>

                  {/* Testimonial Quote */}
                  <p className="text-[15px] font-medium text-[#0A0A0A] leading-relaxed">
                    {item.comment ? `“${item.comment}”` : "Rated without additional comments."}
                  </p>

                  {item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-full border border-[#E4E4E7] bg-[#F6F6F4] px-2.5 py-0.5 text-[11px] font-bold text-zinc-700"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Compact Footer */}
                <div className="mt-4 pt-3 border-t border-[#E4E4E7] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                        item.bossStatus === "RESOLVED"
                          ? "bg-[#E9FFF7] text-[#087A58]"
                          : item.bossStatus === "ACKNOWLEDGED"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {item.bossStatus}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(isEditing ? null : item.id)}
                        className="rounded-lg border border-[#E4E4E7] px-2.5 py-1 text-[11px] font-bold text-[#6B6B70] hover:text-[#0A0A0A] cursor-pointer"
                      >
                        {isEditing ? "Cancel" : item.bossNote ? "Edit Note" : "Respond"}
                      </button>
                      {item.bossStatus !== "RESOLVED" && (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleUpdateStatus(item, "RESOLVED")}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#087A58] px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Resolve
                        </button>
                      )}
                    </div>
                  </div>

                  {item.bossNote && !isEditing && (
                    <p className="rounded-xl bg-[#F6F6F4] px-3 py-2 text-[11px] font-medium text-[#6B6B70]">
                      <strong className="text-[#0A0A0A]">Boss note:</strong> {item.bossNote}
                    </p>
                  )}

                  {isEditing && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={noteDraft[item.id] ?? item.bossNote ?? ""}
                        onChange={(e) =>
                          setNoteDraft((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Internal note or fix summary..."
                        className="flex-1 h-8 rounded-lg border border-[#E4E4E7] bg-[#F6F6F4] px-2.5 text-xs focus:bg-white focus:border-[#0A0A0A] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleUpdateStatus(item, "ACKNOWLEDGED")}
                        className="h-8 rounded-lg bg-[#0A0A0A] px-3 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AdminPageShell>
  );
}
