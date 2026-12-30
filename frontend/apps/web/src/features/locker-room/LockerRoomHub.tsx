"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Crown,
  Flame,
  Handshake,
  Lock,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Trophy,
} from "lucide-react";
import {
  DEMO_RESPECT_PROFILES,
  RESPECT_TAGS,
  TURF_NEIGHBOURHOODS,
} from "@/data/locker-room";
import { getHomeTurf, getRespectVotes, setHomeTurf } from "@/lib/lockerRoomStore";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { CourtLines } from "@/features/host/courts/MiniCourt";
import { FlexCardStudio } from "./FlexCardStudio";
import { TurfWarsMap } from "./TurfWarsMap";
import { RespectTapSheet } from "./RespectTapSheet";
import { LoungePanel } from "./LoungePanel";

type HubTab = "pulse" | "turf" | "respect" | "lounge";

interface PulsePost {
  id: string;
  author: string;
  turf: string;
  badge: string;
  headline: string;
  detail: string;
  timeAgo: string;
  props: number;
  tag: string;
}

const INITIAL_PULSE: PulsePost[] = [
  {
    id: "p1",
    author: "Rohan Mehta",
    turf: "Indiranagar",
    badge: "Verified Fair · 1540 ELO",
    headline: "Won Bengaluru Open Men's Doubles Final (21-18, 21-16)",
    detail: "+120 Turf Points added to Indiranagar! Earned 'Calm under pressure' from opponents.",
    timeAgo: "18m ago",
    props: 24,
    tag: "Turf Points +120",
  },
  {
    id: "p2",
    author: "Ananya Nair",
    turf: "Koramangala",
    badge: "Respect Leader · 1480 ELO",
    headline: "Unlocked the 'Fair Line Calls' Gold Badge",
    detail: "Rated by 6 different opponents across 3 verified weekend tournaments.",
    timeAgo: "1h ago",
    props: 19,
    tag: "Badge Unlocked",
  },
  {
    id: "p3",
    author: "Vikram & Karthik",
    turf: "HSR Layout",
    badge: "Doubles Duo · Split UPI",
    headline: "Matched on Gelavu Partner Finder and reached Semi-Finals",
    detail: "Complementary Smasher + Net Control pairing worked like clockwork.",
    timeAgo: "3h ago",
    props: 31,
    tag: "Partner Finder Win",
  },
];

export function LockerRoomHub() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<HubTab>("pulse");
  const [homeTurf, setHome] = useState("Indiranagar");
  const [selectedTurfId, setSelectedTurfId] = useState(
    TURF_NEIGHBOURHOODS.find((n) => n.crown)?.id ?? TURF_NEIGHBOURHOODS[0].id
  );
  const [respectSheetOpen, setRespectSheetOpen] = useState(false);
  const [respectGivenCount, setRespectGivenCount] = useState(0);
  const [posts, setPosts] = useState<PulsePost[]>(INITIAL_PULSE);
  const [proppedIds, setProppedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setHome(getHomeTurf());
    setRespectGivenCount(Object.keys(getRespectVotes()).length);
  }, []);

  const crown = TURF_NEIGHBOURHOODS.find((n) => n.crown) ?? TURF_NEIGHBOURHOODS[0];
  const selectedTurf =
    TURF_NEIGHBOURHOODS.find((n) => n.id === selectedTurfId) ?? crown;

  const handleToggleProps = (id: string) => {
    setProppedIds((prev) => {
      const next = new Set(prev);
      const already = next.has(id);
      if (already) next.delete(id);
      else next.add(id);

      setPosts((list) =>
        list.map((p) =>
          p.id === id ? { ...p, props: p.props + (already ? -1 : 1) } : p
        )
      );
      return next;
    });
  };

  const handlePickTurf = (name: string) => {
    setHomeTurf(name);
    setHome(name);
    showToast(`Home Turf set to ${name}! Every verified win now paints ${name}.`, "success");
  };

  return (
    <div className="space-y-6">
      {/* Crisp Obsidian Player Command Header */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#0A0A0A] p-6 sm:p-8 text-white shadow-xl">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#FF5A47]/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-[#3BF0B0]/15 blur-3xl"
        />
        <svg
          aria-hidden
          viewBox="-7 -7 148 75"
          className="pointer-events-none absolute -right-10 top-1/2 hidden h-[175%] w-auto -translate-y-1/2 opacity-[0.07] md:block"
        >
          <CourtLines width={0.7} />
          <line x1="67" y1="-3" x2="67" y2="64" stroke="#fff" strokeWidth="1.4" />
        </svg>

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#3BF0B0]/35 bg-[#3BF0B0]/10 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#3BF0B0]">
              <span className="h-2 w-2 rounded-full bg-[#3BF0B0] animate-pulse" />
              <span>Locker Room · Verified Community</span>
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              Play. Earn Respect. Claim Your Turf.
            </h1>
            <p className="text-sm text-white/80 leading-relaxed">
              Your matchday hub — share viral Flex Cards, defend your neighbourhood in Turf Wars,
              send post-match Respect, and coordinate in verified-only Lounges.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/65">
                Your Home Turf
              </p>
              <p className="text-lg font-black text-white flex items-center gap-1.5 mt-0.5">
                <MapPin className="h-4 w-4 text-[#FF5A47]" />
                {homeTurf}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3BF0B0]">
                City Leader
              </p>
              <p className="text-lg font-black text-white flex items-center gap-1.5 mt-0.5">
                <Crown className="h-4 w-4 text-amber-400" />
                {crown.name}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Clean 4-Tab Bar */}
      <div className="sticky top-2 z-30 flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/15 bg-[#0d1016]/90 p-1.5 backdrop-blur-md">
        {(
          [
            { id: "pulse", label: "Matchday Pulse", icon: Flame },
            { id: "turf", label: "Turf Wars", icon: Crown },
            { id: "respect", label: "Respect", icon: Handshake },
            { id: "lounge", label: "The Lounge", icon: MessageSquare },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 min-w-[130px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? "bg-[#ffc300] text-[#06070a] shadow-sm"
                  : "text-[#b4bac3] hover:bg-white/[0.06] hover:text-[#eef0f3]"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-[#06070a]" : "text-[#ffc300]"}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: MATCHDAY PULSE + VIRAL FLEX CARD */}
      {tab === "pulse" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Feed */}
          <div className="lg:col-span-7 space-y-4">
            {/* Quick Action Strip */}
            <div className="rounded-2xl border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#ffc300]/15 text-[#ffc300]">
                  <Handshake className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#eef0f3]">
                    Finished a match recently?
                  </p>
                  <p className="text-xs text-[#b4bac3]">
                    Tap Respect for opponents you played — takes 5 seconds.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRespectSheetOpen(true)}
                className="rounded-xl bg-[#ffc300] hover:bg-white px-4 py-2 text-xs font-bold text-[#06070a] transition-colors cursor-pointer"
              >
                Give Respect
              </button>
            </div>

            {/* Feed Cards */}
            {posts.map((post) => {
              const propped = proppedIds.has(post.id);
              return (
                <article
                  key={post.id}
                  className="rounded-[24px] border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-5 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#ffc300]/15 border border-[#ffc300]/40 text-xs font-bold text-[#ffc300]">
                        {post.author
                          .split(" ")
                          .slice(0, 2)
                          .map((w) => w[0])
                          .join("")}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-[#eef0f3]">
                            {post.author}
                          </h3>
                          <span className="rounded-full bg-[#6dff9c]/15 border border-[#6dff9c]/35 px-2 py-0.5 text-[10px] font-bold text-[#6dff9c]">
                            {post.turf}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[#9aa0a9]">
                          {post.badge} · {post.timeAgo}
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full bg-white/[0.05] border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-[#ffc300]">
                      {post.tag}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-[#eef0f3]">
                      {post.headline}
                    </h4>
                    <p className="mt-1 text-sm text-[#b4bac3] leading-relaxed">
                      {post.detail}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleProps(post.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        propped
                          ? "bg-[#ffc300] text-[#06070a]"
                          : "bg-white/[0.06] text-[#eef0f3] hover:bg-white/[0.12] border border-white/10"
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>Props · {post.props}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab("turf")}
                      className="text-xs font-bold text-[#ffc300] hover:underline cursor-pointer"
                    >
                      View {post.turf} Turf →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right: Viral Flex Card + Safety Promise */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
            <FlexCardStudio
              homeTurf={homeTurf}
              respectCount={12 + respectGivenCount}
            />

            <div className="rounded-[24px] border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#6dff9c]">
                <ShieldCheck className="h-5 w-5" />
                <h3 className="text-sm font-bold text-[#eef0f3]">
                  Zero-Spam Community Rules
                </h3>
              </div>
              <ul className="space-y-2 text-xs font-medium text-[#b4bac3]">
                <li className="flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-[#ffc300] shrink-0" />
                  No cold DMs — chat only inside verified tournament Lounges.
                </li>
                <li className="flex items-center gap-2">
                  <BadgeCheck className="h-3.5 w-3.5 text-[#6dff9c] shrink-0" />
                  Only real opponents you played can rate your Respect.
                </li>
                <li className="flex items-center gap-2">
                  <Trophy className="h-3.5 w-3.5 text-[#ffc300] shrink-0" />
                  Walkovers earn zero Turf points — earn everything on court.
                </li>
              </ul>
              <div className="pt-1 flex gap-2">
                <Link
                  href="/tournaments"
                  className="flex-1 text-center rounded-xl bg-[#ffc300] hover:bg-white py-2.5 text-xs font-bold text-[#06070a] transition-colors"
                >
                  Find Next Tournament
                </Link>
                <Link
                  href="/partner-finder"
                  className="flex-1 text-center rounded-xl border border-white/15 bg-white/[0.05] hover:bg-white/[0.12] py-2.5 text-xs font-bold text-[#eef0f3] transition-colors"
                >
                  Partner Finder
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TURF WARS */}
      {tab === "turf" && (
        <div className="space-y-5">
          <TurfWarsMap
            neighbourhoods={TURF_NEIGHBOURHOODS}
            selectedId={selectedTurfId}
            onSelect={setSelectedTurfId}
            homeTurf={homeTurf}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-[24px] border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#ffc300]">
                    Selected Neighbourhood
                  </p>
                  <h2 className="text-2xl font-bold text-[#eef0f3]">
                    {selectedTurf.name}
                  </h2>
                </div>
                {selectedTurf.crown && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffc300] px-3 py-1 text-xs font-bold text-[#06070a]">
                    <Crown className="h-3.5 w-3.5" />
                    Turf of the Month
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Turf Points", value: selectedTurf.points.toLocaleString("en-IN") },
                  { label: "Active Players", value: String(selectedTurf.players) },
                  { label: "Verified Wins", value: String(selectedTurf.verifiedWins) },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#9aa0a9]">
                      {stat.label}
                    </p>
                    <p className="text-2xl font-bold text-[#eef0f3] tabular-nums mt-1">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-[24px] border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-5 sm:p-6 space-y-3">
              <h3 className="text-base font-bold text-[#eef0f3]">
                Choose Your Home Turf
              </h3>
              <p className="text-xs text-[#b4bac3] leading-relaxed">
                Every verified match win adds points to your neighbourhood. One turf switch allowed per season.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {TURF_NEIGHBOURHOODS.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handlePickTurf(n.name)}
                    className={`rounded-full px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                      homeTurf === n.name
                        ? "bg-[#ffc300] border-[#ffc300] text-[#06070a]"
                        : "bg-white/[0.05] border-white/15 text-[#eef0f3] hover:border-[#ffc300]/60"
                    }`}
                  >
                    {n.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RESPECT */}
      {tab === "respect" && (
        <div className="space-y-5">
          <div className="rounded-[24px] border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6dff9c]">
                <Sparkles className="h-3.5 w-3.5" />
                Fair-Play Reputation
              </span>
              <h2 className="text-xl font-bold text-[#eef0f3]">
                Elo shows skill. Respect shows who everyone wants to play.
              </h2>
              <p className="text-xs text-[#b4bac3]">
                Badges unlock publicly after 5 ratings from at least 3 different opponents.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRespectSheetOpen(true)}
              className="shrink-0 rounded-xl bg-[#ffc300] hover:bg-white px-5 py-3 text-xs font-bold text-[#06070a] transition-colors cursor-pointer"
            >
              Tap Post-Match Respect
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {RESPECT_TAGS.map((tag) => (
              <div
                key={tag.id}
                className="rounded-2xl border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-4"
              >
                <p className="text-sm font-bold text-[#eef0f3]">{tag.label}</p>
                <p className="text-xs text-[#b4bac3] mt-1 leading-relaxed">{tag.blurb}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DEMO_RESPECT_PROFILES.map((p) => (
              <div
                key={p.playerId}
                className="rounded-[24px] border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#eef0f3]">{p.playerName}</h3>
                    <p className="text-xs font-medium text-[#9aa0a9]">
                      {p.neighbourhood} · {p.elo} ELO
                    </p>
                  </div>
                  {p.badgeUnlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#6dff9c]/15 border border-[#6dff9c]/35 px-2.5 py-1 text-[11px] font-bold text-[#6dff9c]">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified Fair
                    </span>
                  ) : (
                    <span className="rounded-full bg-white/[0.05] border border-white/15 px-2.5 py-1 text-[11px] font-bold text-[#b4bac3]">
                      {p.ratingCount}/5 toward badge
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {p.topTags.map((t) => {
                    const meta = RESPECT_TAGS.find((x) => x.id === t.id);
                    return (
                      <span
                        key={t.id}
                        className="rounded-full border border-[#E4E4E7] bg-[#F6F6F4] px-2.5 py-1 text-[11px] font-bold text-[#0A0A0A]"
                      >
                        {meta?.label} · {t.count}
                      </span>
                    );
                  })}
                </div>
                <p className="text-xs text-[#3F3F46]">
                  {p.ratingCount} ratings from {p.uniqueOpponents} opponents
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: THE LOUNGE */}
      {tab === "lounge" && (
        <div className="space-y-4">
          <LoungePanel />
        </div>
      )}

      <RespectTapSheet
        isOpen={respectSheetOpen}
        onClose={() => {
          setRespectSheetOpen(false);
          setRespectGivenCount(Object.keys(getRespectVotes()).length);
        }}
        matchId="recent-verified-match"
        matchTitle={`Recent Verified Match · ${user?.name || "You"}`}
        players={[
          { id: "opp-1", name: "Rohan Mehta" },
          { id: "opp-2", name: "Ananya Nair" },
        ]}
      />
    </div>
  );
}
