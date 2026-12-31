"use client";

import React from "react";
import { Building2, Camera, LogOut, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { Avatar } from "@/components/common/Avatar";
import type { BackendUserProfile } from "./types";

interface ProfileHeaderCardProps {
  profile: BackendUserProfile;
  cityName: string;
  onEditAvatar: () => void;
  onSwitchToHost: () => void;
  onLogout: () => void;
  switchingHost?: boolean;
}

export function ProfileHeaderCard({
  profile,
  cityName,
  onEditAvatar,
  onSwitchToHost,
  onLogout,
  switchingHost,
}: ProfileHeaderCardProps) {
  const stats = profile.player_profile;
  const rating = stats?.rating ?? 1200;
  const played = stats?.matches_played ?? 0;
  const won = stats?.matches_won ?? 0;
  const winRate = played > 0 ? Math.round((won / played) * 100) : 0;
  const reliability = Number(stats?.reliability_score ?? 100);
  const events = stats?.tournaments_played ?? 0;
  const isHost = profile.roles?.includes("HOST");

  return (
    <section className="overflow-hidden rounded-3xl bg-gradient-to-b from-[#131726] to-[#090b10] border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.55)] text-[#eef0f3]">
      {/* Cobalt-Midnight Editorial Cover */}
      <div className="relative h-28 sm:h-32 bg-gradient-to-r from-[#192b88]/50 via-[#101528] to-[#090b10] border-b border-white/10 px-4 sm:px-6 pt-4 flex items-start justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#06070a]/70 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffc300]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Gelavu Athlete</span>
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={switchingHost}
            onClick={onSwitchToHost}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#06070a]/70 hover:border-[#ffc300]/60 border border-white/15 px-3.5 py-1.5 text-xs font-bold text-[#eef0f3] transition-all cursor-pointer disabled:opacity-50"
          >
            <Building2 className="w-3.5 h-3.5 text-[#ffc300]" />
            <span>{isHost ? "Host Studio" : "Host"}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#06070a]/70 hover:border-[#ff5c7a]/60 border border-white/15 px-3 py-1.5 text-xs font-bold text-[#ff5c7a] transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>

      {/* Centered Avatar Overlapping Cover */}
      <div className="px-4 sm:px-8 pb-6 sm:pb-7 text-center">
        <div className="relative -mt-12 sm:-mt-14 mx-auto w-24 h-24 sm:w-28 sm:h-28">
          <Avatar
            url={profile.avatar_url || undefined}
            name={profile.name}
            size="2xl"
            variant="monogram"
            className="w-full h-full rounded-full ring-4 ring-[#090b10] shadow-[0_0_32px_rgba(255,195,0,0.2)]"
          />
          <button
            type="button"
            onClick={onEditAvatar}
            aria-label="Change avatar"
            className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00] text-[#06070a] shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer border-2 border-[#090b10]"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-3.5">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {profile.name}
            </h1>
            {stats?.is_verified && (
              <ShieldCheck className="w-5 h-5 text-[#6dff9c] shrink-0" />
            )}
          </div>

          <p className="mt-1 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-[#c7dad9]">
            <MapPin className="w-4 h-4 text-[#ffc300] shrink-0" />
            <span>{stats?.area ? `${stats.area}, ${cityName}` : cityName}</span>
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full bg-[#6dff9c]/15 border border-[#6dff9c]/35 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#6dff9c]">
              {stats?.playing_level || "BEGINNER"}
            </span>
            {stats?.play_style && (
              <span className="rounded-full bg-[#ffc300]/15 border border-[#ffc300]/30 px-3.5 py-1 text-xs font-bold text-[#ffc300]">
                {stats.play_style}
              </span>
            )}
            {stats?.circuit_rank && (
              <span className="rounded-full bg-white/[0.06] border border-white/12 px-3.5 py-1 text-xs font-bold text-[#eef0f3]">
                Rank #{stats.circuit_rank}
              </span>
            )}
          </div>
        </div>

        {/* Responsive Stats Grid (2x2 on mobile, 4-col on sm+) */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-0 sm:divide-x sm:divide-white/10 rounded-2xl bg-[#06070a] border border-white/12 py-3.5 px-2">
          <div className="py-1">
            <p className="text-lg sm:text-xl font-extrabold tabular-nums text-white">
              {rating}
            </p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9aa0a9]">
              ELO
            </p>
          </div>
          <div className="py-1">
            <p className="text-lg sm:text-xl font-extrabold tabular-nums text-white">
              {played}
            </p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9aa0a9]">
              Matches
            </p>
          </div>
          <div className="py-1">
            <p className="text-lg sm:text-xl font-extrabold tabular-nums text-[#ffc300]">
              {winRate}%
            </p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9aa0a9]">
              Win
            </p>
          </div>
          <div className="py-1">
            <p className="text-lg sm:text-xl font-extrabold tabular-nums text-[#6dff9c]">
              {events > 0 ? events : `${reliability.toFixed(0)}%`}
            </p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9aa0a9]">
              {events > 0 ? "Events" : "Rel."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
