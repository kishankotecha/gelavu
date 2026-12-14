"use client";

import React from "react";
import { LocateFixed, Lock, MapPin, Save, User as UserIcon } from "lucide-react";
import type { CityOption } from "./types";

interface ProfileDetailsCardProps {
  name: string;
  onChangeName: (v: string) => void;
  email: string;
  onChangeEmail: (v: string) => void;
  cityId: string;
  onChangeCityId: (id: string) => void;
  cities: CityOption[];
  area: string;
  onChangeArea: (v: string) => void;
  bio: string;
  onChangeBio: (v: string) => void;
  publicProfile: boolean;
  onChangePublicProfile: (v: boolean) => void;
  locating: boolean;
  onUseCurrentLocation: () => void;
  isDirty: boolean;
  isSaving: boolean;
  onSave: (e: React.FormEvent) => void;
}

export function ProfileDetailsCard({
  name,
  onChangeName,
  email,
  onChangeEmail,
  cityId,
  onChangeCityId,
  cities,
  area,
  onChangeArea,
  bio,
  onChangeBio,
  publicProfile,
  onChangePublicProfile,
  locating,
  onUseCurrentLocation,
  isDirty,
  isSaving,
  onSave,
}: ProfileDetailsCardProps) {
  return (
    <form
      onSubmit={onSave}
      className="rounded-3xl bg-white border border-slate-200/80 p-5 sm:p-7 shadow-xs space-y-5"
    >
      <div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-coral">
          <UserIcon className="w-3.5 h-3.5" />
          <span>Identity &amp; Location</span>
        </span>
        <h2 className="text-lg sm:text-xl font-black text-navy tracking-tight mt-0.5">
          Athlete Details
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <div>
          <label className="block text-xs font-bold text-navy mb-1">Full name</label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => onChangeName(e.target.value)}
            className="w-full min-h-[44px] rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 px-3.5 text-[15px] sm:text-xs font-semibold text-navy focus:bg-white focus:border-navy focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-navy mb-1">Email address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => onChangeEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full min-h-[44px] rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 px-3.5 text-[15px] sm:text-xs font-semibold text-navy focus:bg-white focus:border-navy focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-navy">
            <MapPin className="w-3.5 h-3.5 text-coral" />
            <span>City &amp; Area</span>
          </span>
          <button
            type="button"
            disabled={locating}
            onClick={onUseCurrentLocation}
            className="inline-flex items-center gap-1.5 rounded-full border border-navy/15 bg-white hover:bg-[#F4EDE0] px-3 py-1.5 text-[11px] font-bold text-navy transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
          >
            <LocateFixed className={`w-3.5 h-3.5 text-coral ${locating ? "animate-spin" : ""}`} />
            <span>{locating ? "Detecting..." : "Use current location"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-navy/75 mb-1">
              Home City
            </label>
            <select
              value={cityId}
              onChange={(e) => onChangeCityId(e.target.value)}
              className="w-full min-h-[44px] rounded-2xl border border-navy/15 bg-white px-3.5 text-[15px] sm:text-xs font-semibold text-navy focus:border-navy focus:outline-none"
            >
              <option value="">Select city</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.state})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-navy/75 mb-1">
              Area / Locality
            </label>
            <input
              type="text"
              maxLength={100}
              value={area}
              onChange={(e) => onChangeArea(e.target.value)}
              placeholder="e.g. Indiranagar, Koramangala"
              className="w-full min-h-[44px] rounded-2xl border border-navy/15 bg-white px-3.5 text-[15px] sm:text-xs font-semibold text-navy placeholder:text-navy/35 focus:border-navy focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-bold text-navy">Athlete Bio</label>
          <span className="text-[10px] font-semibold text-navy/45">
            {bio.length}/500
          </span>
        </div>
        <textarea
          rows={3}
          maxLength={500}
          value={bio}
          onChange={(e) => onChangeBio(e.target.value)}
          placeholder="Tell doubles partners & hosts about your game..."
          className="w-full rounded-2xl border border-navy/15 bg-[#F8F5EF]/70 p-3.5 text-sm sm:text-xs font-semibold text-navy placeholder:text-navy/35 focus:bg-white focus:border-navy focus:outline-none resize-none"
        />
      </div>

      <label className="flex items-center justify-between gap-3 rounded-2xl border border-navy/10 bg-[#F8F5EF]/70 px-4 py-3 cursor-pointer">
        <div className="flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-navy/60 shrink-0" />
          <div>
            <p className="text-xs font-bold text-navy">Public Athlete Profile</p>
            <p className="text-[11px] text-navy/55">
              Allow players and hosts to see your ELO rating and match record.
            </p>
          </div>
        </div>
        <input
          type="checkbox"
          checked={publicProfile}
          onChange={(e) => onChangePublicProfile(e.target.checked)}
          className="h-5 w-5 accent-coral cursor-pointer shrink-0"
        />
      </label>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <span className="text-xs font-semibold text-navy/55 text-center sm:text-left">
          {isDirty ? "You have unsaved changes" : "All changes synced with server"}
        </span>
        <button
          type="submit"
          disabled={isSaving || !isDirty}
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-coral hover:bg-[#f05648] disabled:opacity-50 text-white px-6 py-2.5 text-xs font-extrabold transition-all cursor-pointer shadow-[0_8px_20px_rgba(255,104,91,0.28)]"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isSaving ? "Saving..." : "Save Profile"}</span>
        </button>
      </div>
    </form>
  );
}
