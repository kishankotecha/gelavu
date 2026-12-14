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
    <section className="overflow-hidden rounded-3xl bg-white border border-[#E8E2D8] shadow-[0_12px_40px_rgba(20,33,45,0.06)]">
      {/* Subtle Sunroom Editorial Cover */}
      <div className="relative h-24 sm:h-28 bg-gradient-to-r from-[#FFE9E5] via-[#F8F5EF] to-[#E6F9F1] px-4 pt-3.5 flex items-start justify-between">
        <span className="inline-flex items-center gap-1 rounded-full bg-white/85 backdrop-blur-xs border border-[#E8E2D8] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-700">
          <Sparkles className="w-3 h-3 text-coral" />
          <span>Gelavu Athlete</span>
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={switchingHost}
            onClick={onSwitchToHost}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/90 hover:bg-white border border-[#E8E2D8] px-3 py-1.5 text-[11px] font-bold text-slate-700 transition-all cursor-pointer disabled:opacity-50 shadow-2xs"
          >
            <Building2 className="w-3 h-3 text-coral" />
            <span>{isHost ? "Host Studio" : "Host"}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            className="inline-flex items-center gap-1 rounded-full bg-white/90 hover:bg-rose-50 border border-[#E8E2D8] px-2.5 py-1.5 text-[11px] font-bold text-rose-600 transition-all cursor-pointer shadow-2xs"
          >
            <LogOut className="w-3 h-3" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>

      {/* Centered Round Avatar Overlapping Cover */}
      <div className="px-5 pb-6 text-center">
        <div className="relative -mt-12 sm:-mt-14 mx-auto w-24 h-24 sm:w-28 sm:h-28">
          <Avatar
            url={profile.avatar_url || "sticker:smash-beast"}
            name={profile.name}
            size="2xl"
            className="w-full h-full rounded-full ring-4 ring-white shadow-lg bg-white"
          />
          <button
            type="button"
            onClick={onEditAvatar}
            aria-label="Change avatar"
            className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-coral text-white shadow-md hover:bg-[#f05648] active:scale-95 transition-all cursor-pointer border-2 border-white"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-center gap-1.5">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {profile.name}
            </h1>
            {stats?.is_verified && (
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            )}
          </div>

          <p className="mt-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-coral shrink-0" />
            <span>{stats?.area ? `${stats.area}, ${cityName}` : cityName}</span>
          </p>

          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
            <span className="rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
              {stats?.playing_level || "BEGINNER"}
            </span>
            {stats?.play_style && (
              <span className="rounded-full bg-[#FFF3F1] border border-coral/20 px-3 py-0.5 text-[10px] font-bold text-coral">
                {stats.play_style}
              </span>
            )}
            {stats?.circuit_rank && (
              <span className="rounded-full bg-slate-100 px-3 py-0.5 text-[10px] font-bold text-slate-700">
                Rank #{stats.circuit_rank}
              </span>
            )}
          </div>
        </div>

        {/* Crisp Tabular Stats Bar */}
        <div className="mt-5 grid grid-cols-4 divide-x divide-[#E8E2D8] rounded-2xl bg-[#FAF8F4] border border-[#EFEAE1] py-3 px-1">
          <div>
            <p className="text-base sm:text-lg font-black tabular-nums text-slate-900">
              {rating}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              ELO
            </p>
          </div>
          <div>
            <p className="text-base sm:text-lg font-black tabular-nums text-slate-900">
              {played}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Matches
            </p>
          </div>
          <div>
            <p className="text-base sm:text-lg font-black tabular-nums text-coral">
              {winRate}%
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Win
            </p>
          </div>
          <div>
            <p className="text-base sm:text-lg font-black tabular-nums text-emerald-600">
              {events > 0 ? events : `${reliability.toFixed(0)}%`}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {events > 0 ? "Events" : "Rel."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
