"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { City, State } from "country-state-city";

const LeafletMap = dynamic(
  () => import("@/features/host/LeafletMap").then((m) => m.LeafletMap),
  { ssr: false }
);
import {
  Check,
  ChevronDown,
  LocateFixed,
  Lock,
  MapPin,
  Save,
  Search,
  User as UserIcon,
} from "lucide-react";
import type { CityOption } from "./types";

interface AreaSuggestion {
  id: string;
  name: string;
  area: string;
  address: string;
}

const QUICK_AREAS: Record<string, string[]> = {
  Bengaluru: ["Indiranagar", "Koramangala", "HSR Layout", "Jayanagar", "JP Nagar", "Whitefield", "Malleshwaram", "Yelahanka"],
  Hyderabad: ["Gachibowli", "Madhapur", "Kondapur", "Jubilee Hills", "Kukatpally", "Banjara Hills"],
  Mumbai: ["Bandra", "Andheri", "Dadar", "Powai", "Thane", "Vashi"],
  "Delhi NCR": ["Siri Fort", "Saket", "Dwarka", "Noida", "Gurugram"],
  Chennai: ["Nungambakkam", "Adyar", "Anna Nagar", "Velachery"],
  Pune: ["Shivajinagar", "Kothrud", "Baner", "Viman Nagar"],
};

const CITY_ALIASES: Record<string, string[]> = {
  bengaluru: ["bangalore", "bengaluru urban", "bengaluru rural"],
  mysuru: ["mysore"],
  mumbai: ["bombay", "mumbai suburban"],
  chennai: ["madras"],
  "delhi ncr": ["new delhi", "delhi"],
};

interface ProfileDetailsCardProps {
  name: string;
  onChangeName: (val: string) => void;
  email: string;
  onChangeEmail: (val: string) => void;
  cityId: string;
  onChangeCityId: (val: string) => void;
  cities: CityOption[];
  area: string;
  onChangeArea: (val: string) => void;
  bio: string;
  onChangeBio: (val: string) => void;
  publicProfile: boolean;
  onChangePublicProfile: (val: boolean) => void;
  isDirty: boolean;
  isSaving: boolean;
  locating: boolean;
  pinCoords?: { lat: number; lng: number };
  gpsAccuracy?: number | null;
  onPinChange?: (lat: number, lng: number) => void;
  onUseCurrentLocation: () => void;
  onSave: (e: React.FormEvent) => void;
}

function SearchableDropdown({
  label,
  valueLabel,
  items,
  selectedValue,
  searchPlaceholder,
  onSelect,
}: {
  label: string;
  valueLabel: string;
  items: Array<{ value: string; label: string }>;
  selectedValue: string;
  searchPlaceholder: string;
  onSelect: (value: string, label: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 80);
    return items.filter((i) => i.label.toLowerCase().includes(q)).slice(0, 80);
  }, [items, query]);

  return (
    <div ref={wrapRef} className="relative">
      <label className="block text-xs font-bold text-[#b4bac3] mb-1.5">{label}</label>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          setQuery("");
        }}
        className={`w-full min-h-[46px] flex items-center justify-between gap-3 rounded-2xl border px-4 text-sm font-semibold transition-all cursor-pointer ${
          open
            ? "border-[#ffc300] bg-[#0d1016] text-white shadow-[0_0_0_3px_rgba(255,195,0,0.12)]"
            : "border-white/15 bg-[#06070a] text-[#eef0f3] hover:border-white/30"
        }`}
      >
        <span className="truncate">{valueLabel}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#9aa0a9] transition-transform duration-200 ${
            open ? "rotate-180 text-[#ffc300]" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 rounded-2xl border border-white/15 bg-[#0d1016]/98 p-2 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl animate-[fade-up_0.16s_ease_both]">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9aa0a9]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-xl border border-white/12 bg-[#06070a] pl-8 pr-3 py-2 text-xs font-semibold text-[#eef0f3] placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none"
            />
          </div>
          <ul role="listbox" className="max-h-60 overflow-y-auto space-y-0.5">
            {filtered.length === 0 ? (
              <li className="px-3 py-2.5 text-xs text-[#9aa0a9]">No matching places found</li>
            ) : (
              filtered.map((item) => {
                const selected = item.value === selectedValue || item.label === valueLabel;
                return (
                  <li key={item.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onSelect(item.value, item.label);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#ffc300]/15 text-[#ffc300]"
                          : "text-[#eef0f3] hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-[#ffc300]" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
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
  isDirty,
  isSaving,
  locating,
  pinCoords,
  gpsAccuracy,
  onPinChange,
  onUseCurrentLocation,
  onSave,
}: ProfileDetailsCardProps) {
  const indianStates = useMemo(() => State.getStatesOfCountry("IN"), []);
  const backendCity = cities.find((c) => c.id === cityId);

  const [stateIso, setStateIso] = useState(() => {
    if (backendCity?.state) {
      const match = indianStates.find(
        (s) => s.name.toLowerCase() === backendCity.state.toLowerCase()
      );
      if (match) return match.isoCode;
    }
    return "KA";
  });
  const [districtLabel, setDistrictLabel] = useState(backendCity?.name || "Bengaluru");

  const activeStateObj =
    indianStates.find((s) => s.isoCode === stateIso) ||
    indianStates.find((s) => s.isoCode === "KA");

  const districtsInState = useMemo(() => {
    const libCities = City.getCitiesOfState("IN", stateIso).map((c) => c.name);
    const backendInState = cities
      .filter((c) => c.state.toLowerCase() === (activeStateObj?.name || "").toLowerCase())
      .map((c) => c.name);
    const merged = Array.from(new Set([...backendInState, ...libCities])).sort((a, b) =>
      a.localeCompare(b)
    );
    return merged.map((d) => ({ value: d, label: d }));
  }, [stateIso, cities, activeStateObj?.name]);

  const selectedCityName = backendCity?.name || districtLabel || "";
  const [suggestions, setSuggestions] = useState<AreaSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const areaWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (areaWrapRef.current && !areaWrapRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowSuggestions(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    const q = area.trim();
    if (!showSuggestions || q.length < 2) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const query = [q, districtLabel, activeStateObj?.name].filter(Boolean).join(", ");
        const res = await fetch(
          `/api/places/search?q=${encodeURIComponent(query)}`,
          { signal: ctrl.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as AreaSuggestion[];
        if (Array.isArray(data)) {
          setSuggestions(data.slice(0, 6));
        }
      } catch {
        // Ignore abort / network error
      }
    }, 260);
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, [area, districtLabel, activeStateObj?.name, showSuggestions]);

  const handleSelectDistrict = (pickedName: string) => {
    setDistrictLabel(pickedName);
    const lower = pickedName.toLowerCase();
    const matched = cities.find((c) => {
      const cn = c.name.toLowerCase();
      if (cn === lower) return true;
      const aliases = CITY_ALIASES[cn] || [];
      return aliases.some((a) => lower.includes(a) || a.includes(lower));
    });
    if (matched) {
      onChangeCityId(matched.id);
    } else {
      const stateFallback = cities.find(
        (c) => c.state.toLowerCase() === (activeStateObj?.name || "").toLowerCase()
      );
      if (stateFallback) onChangeCityId(stateFallback.id);
      if (!area.trim()) onChangeArea(pickedName);
    }
  };

  return (
    <form
      onSubmit={onSave}
      className="rounded-3xl bg-gradient-to-br from-[#131726] to-[#090b10] border border-white/15 p-5 sm:p-7 shadow-[0_24px_65px_rgba(0,0,0,0.5)] space-y-5 text-[#eef0f3]"
    >
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#ffc300]">
          <UserIcon className="w-4 h-4" />
          <span>Identity &amp; Location</span>
        </span>
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-1">
          Athlete Details
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <div>
          <label className="block text-xs font-bold text-[#c7dad9] mb-1.5">Full name</label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => onChangeName(e.target.value)}
            className="w-full min-h-[46px] rounded-2xl border border-white/15 bg-[#06070a] px-4 text-sm font-semibold text-[#eef0f3] focus:border-[#ffc300] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#c7dad9] mb-1.5">Email address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => onChangeEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full min-h-[46px] rounded-2xl border border-white/15 bg-[#06070a] px-4 text-sm font-semibold text-[#eef0f3] placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
            <MapPin className="w-4 h-4 text-[#ffc300]" />
            <span>State, District &amp; Area</span>
          </span>
          <button
            type="button"
            disabled={locating}
            onClick={onUseCurrentLocation}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] hover:border-[#ffc300] px-3.5 py-1.5 text-xs font-bold text-[#eef0f3] transition-colors cursor-pointer disabled:opacity-50"
          >
            <LocateFixed className={`w-3.5 h-3.5 text-[#ffc300] ${locating ? "animate-spin" : ""}`} />
            <span>{locating ? "Detecting..." : "Use current location"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SearchableDropdown
            label="State"
            valueLabel={activeStateObj?.name || "Select state"}
            selectedValue={stateIso}
            searchPlaceholder="Search state (e.g. Karnataka, Maharashtra)..."
            items={indianStates.map((s) => ({ value: s.isoCode, label: s.name }))}
            onSelect={(iso) => {
              setStateIso(iso);
              const firstDist = City.getCitiesOfState("IN", iso)[0]?.name || "";
              if (firstDist) handleSelectDistrict(firstDist);
            }}
          />

          <SearchableDropdown
            label="District / City"
            valueLabel={districtLabel || backendCity?.name || "Select district / city"}
            selectedValue={districtLabel}
            searchPlaceholder="Search district or city..."
            items={districtsInState}
            onSelect={(val) => handleSelectDistrict(val)}
          />
        </div>

        <div ref={areaWrapRef} className="relative">
          <label className="block text-xs font-bold text-[#b4bac3] mb-1.5">
            Area / Locality (search by place name)
          </label>
          <input
            type="text"
            maxLength={100}
            value={area}
            onFocus={() => setShowSuggestions(true)}
            onChange={(e) => {
              onChangeArea(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder="Type your place name (e.g. Indiranagar, JP Nagar, Naganahalli)"
            className="w-full min-h-[46px] rounded-2xl border border-white/15 bg-[#06070a] px-4 text-sm font-semibold text-[#eef0f3] placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none"
          />
          {showSuggestions && area.trim().length >= 2 && suggestions.length > 0 && (
            <ul className="absolute left-0 right-0 z-40 mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-white/15 bg-[#0d1016]/98 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-xl">
              {suggestions.map((s) => {
                const picked = s.area || s.name;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeArea(picked);
                        setShowSuggestions(false);
                      }}
                      className="w-full rounded-xl px-3 py-2 text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                      <span className="block text-sm font-semibold text-[#eef0f3] truncate">
                        {picked}
                      </span>
                      {s.address && (
                        <span className="block text-xs text-[#9aa0a9] truncate">
                          {s.address}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {QUICK_AREAS[selectedCityName] && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-semibold text-[#9aa0a9] mr-1">Popular:</span>
            {QUICK_AREAS[selectedCityName].map((qArea) => {
              const active = area.trim().toLowerCase() === qArea.toLowerCase();
              return (
                <button
                  key={qArea}
                  type="button"
                  onClick={() => {
                    onChangeArea(qArea);
                    setShowSuggestions(false);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-[#ffc300] bg-[#ffc300]/15 text-[#ffc300]"
                      : "border-white/12 bg-white/[0.03] text-[#c7dad9] hover:border-white/30 hover:text-white"
                  }`}
                >
                  {qArea}
                </button>
              );
            })}
          </div>
        )}

        {pinCoords && onPinChange && (
          <div className="space-y-2 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#c7dad9]">
                Drag pin or tap map to fine-tune your exact spot
              </span>
              {gpsAccuracy != null && (
                <span className="rounded-full bg-[#6dff9c]/15 border border-[#6dff9c]/30 px-2.5 py-0.5 text-[11px] font-bold text-[#6dff9c]">
                  Live GPS ±{gpsAccuracy}m
                </span>
              )}
            </div>
            <LeafletMap
              center={pinCoords}
              zoom={15}
              marker={pinCoords}
              draggable
              onMarkerDragEnd={onPinChange}
              onMapClick={onPinChange}
              className="relative z-0 isolate h-56 sm:h-64 w-full rounded-2xl overflow-hidden border border-white/15"
            />
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-bold text-[#c7dad9]">Athlete Bio</label>
          <span className="text-xs font-semibold text-[#7c828c]">
            {bio.length}/500
          </span>
        </div>
        <textarea
          rows={3}
          maxLength={500}
          value={bio}
          onChange={(e) => onChangeBio(e.target.value)}
          placeholder="Tell doubles partners & hosts about your game..."
          className="w-full rounded-2xl border border-white/15 bg-[#06070a] p-4 text-sm font-semibold text-[#eef0f3] placeholder:text-[#7c828c] focus:border-[#ffc300] focus:outline-none resize-none"
        />
      </div>

      <label className="flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.03] px-4 py-3.5 cursor-pointer">
        <div className="flex items-center gap-3">
          <Lock className="w-4 h-4 text-[#ffc300] shrink-0" />
          <div>
            <p className="text-sm font-bold text-white">Public Athlete Profile</p>
            <p className="text-xs text-[#9aa0a9]">
              Allow players and hosts to see your ELO rating and match record.
            </p>
          </div>
        </div>
        <input
          type="checkbox"
          checked={publicProfile}
          onChange={(e) => onChangePublicProfile(e.target.checked)}
          className="h-5 w-5 accent-[#ffc300] cursor-pointer shrink-0"
        />
      </label>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <span className="text-xs font-semibold text-[#9aa0a9] text-center sm:text-left">
          {isDirty ? "You have unsaved changes" : "All changes synced with server"}
        </span>
        <button
          type="submit"
          disabled={isSaving || !isDirty}
          className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00] hover:brightness-110 disabled:opacity-50 text-[#06070a] px-7 py-2.5 text-sm font-bold transition-all cursor-pointer shadow-[0_8px_24px_rgba(255,180,0,0.28)]"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? "Saving..." : "Save Profile"}</span>
        </button>
      </div>
    </form>
  );
}
