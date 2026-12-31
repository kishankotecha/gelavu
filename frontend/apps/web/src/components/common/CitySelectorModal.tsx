"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  MapPin,
  Search,
  Crosshair,
  Check,
  X,
  Loader2,
  Sparkles,
  Building2,
} from "lucide-react";
import { useCity } from "@/hooks/useCity";
import { useToast } from "@/components/ui/toast";
import { searchIndiaPlaces, type CityInfo } from "@/lib/location";

interface CitySelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CitySelectorModal({ isOpen, onClose }: CitySelectorModalProps) {
  const {
    city: activeCity,
    meta,
    isDetecting,
    detectionError,
    detectLocation,
    selectCity,
    popularCities,
    allCities,
  } = useCity();

  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [remotePlaces, setRemotePlaces] = useState<CityInfo[]>([]);
  const [searchingIndia, setSearchingIndia] = useState(false);

  // Real-time pan-India place search via Nominatim when query >= 2 chars
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setRemotePlaces([]);
      setSearchingIndia(false);
      return;
    }

    const controller = new AbortController();
    setSearchingIndia(true);
    const timer = window.setTimeout(async () => {
      const places = await searchIndiaPlaces(q, controller.signal);
      if (!controller.signal.aborted) {
        setRemotePlaces(places);
        setSearchingIndia(false);
      }
    }, 300);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  // Merge local hubs + live pan-India Nominatim results
  const filteredCities = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return allCities;

    const localMatches = allCities.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q)
    );

    const seen = new Set(localMatches.map((c) => c.name.toLowerCase()));
    const merged = [...localMatches];
    for (const p of remotePlaces) {
      if (!seen.has(p.name.toLowerCase())) {
        seen.add(p.name.toLowerCase());
        merged.push(p);
      }
    }
    return merged;
  }, [allCities, remotePlaces, searchQuery]);

  if (!isOpen) return null;

  const handleSelect = (cityName: string, extra?: { lat?: number; lng?: number; state?: string }) => {
    selectCity(cityName, extra);
    showToast(`Location switched to ${cityName}`, "success");
    onClose();
  };

  const handleDetectClick = async () => {
    const detected = await detectLocation();
    if (detected) {
      showToast(`Detected location: ${detected}`, "success");
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="city-modal-title"
    >
      <div
        className="relative w-full max-w-lg rounded-3xl bg-[#0d1016] text-[#eef0f3] shadow-2xl border border-white/15 overflow-hidden flex flex-col max-h-[85vh] animate-scale-up"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-white/10">
          <div>
            <h2 id="city-modal-title" className="text-lg font-black text-white tracking-tight">
              Select Your City
            </h2>
            <p className="text-xs text-[#b4bac3] mt-0.5">
              Find tournaments and live matches happening in your area
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            className="p-2.5 -mr-1.5 rounded-full hover:bg-white/10 active:bg-white/15 text-[#b4bac3] hover:text-white transition-colors cursor-pointer flex items-center justify-center shrink-0"
            aria-label="Close modal"
            title="Close modal"
          >
            <X className="w-5 h-5 stroke-[2.2]" />
          </button>
        </div>

        {/* Search Bar & Auto-Detect Banner */}
        <div className="p-6 pb-2 space-y-3">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8b929c]" />
            <input
              type="text"
              placeholder="Search city, e.g. Bengaluru, Hyderabad, Mumbai, Mysuru..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white/[0.04] border border-white/15 text-xs sm:text-sm text-white placeholder:text-[#7c828c] focus:outline-none focus:border-[#ffc300] focus:bg-white/[0.07] transition-all"
              autoFocus
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#8b929c] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Auto-detect button */}
          <button
            type="button"
            onClick={handleDetectClick}
            disabled={isDetecting}
            className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-[#6dff9c]/[0.08] hover:bg-[#6dff9c]/[0.14] border border-[#6dff9c]/30 text-[#eef0f3] transition-all cursor-pointer group disabled:opacity-60"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#ffc300] text-[#06070a] flex items-center justify-center shrink-0 shadow-xs">
                {isDetecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Crosshair className="w-4 h-4 group-hover:rotate-45 transition-transform" />
                )}
              </div>
              <div className="text-left">
                <span className="text-xs font-bold block text-white">
                  {isDetecting ? "Detecting your live location..." : "Use current location"}
                </span>
                <span className="text-[11px] text-[#6dff9c] block">
                  {meta?.method === "gps"
                    ? `Live GPS location: ${meta.city}`
                    : meta?.method === "ip"
                      ? `Network city: ${meta.city}`
                      : "Uses GPS first, then this network IP"}
                </span>
              </div>
            </div>

            <span className="text-[11px] font-bold text-[#06070a] bg-[#6dff9c] px-2.5 py-1 rounded-full group-hover:bg-white transition-colors">
              Auto-detect
            </span>
          </button>

          {detectionError && (
            <p className="text-[11px] text-[#ffc300] bg-[#ffc300]/10 p-2.5 rounded-xl border border-[#ffc300]/30">
              {detectionError}
            </p>
          )}
        </div>

        {/* Scrollable Content: Popular Cities & All Cities */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
          {!searchQuery && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#b4bac3]">
                  Popular Sports Hubs
                </span>
                <span className="text-[11px] text-[#7c828c]">12 major hubs</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {popularCities.map((c) => {
                  const isSelected = activeCity.toLowerCase() === c.name.toLowerCase();
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelect(c.name, { lat: c.lat, lng: c.lng, state: c.state })}
                      className={`flex items-center justify-between p-3 rounded-2xl text-left transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#ffc300] text-[#06070a] shadow-sm font-bold ring-2 ring-[#ffc300]"
                          : "bg-white/[0.04] hover:bg-white/[0.09] text-[#eef0f3] border border-white/10"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <span className="text-xs font-bold block truncate">{c.name}</span>
                        <span
                          className={`text-[10px] block truncate ${
                            isSelected ? "text-[#06070a]/75" : "text-[#8b929c]"
                          }`}
                        >
                          {c.state}
                        </span>
                      </div>
                      {isSelected ? (
                        <Check className="w-3.5 h-3.5 text-[#06070a] shrink-0" />
                      ) : (
                        <MapPin className="w-3 h-3 text-[#7c828c] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* All Cities / Search Results */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#b4bac3]">
                {searchQuery ? `India Search Results (${filteredCities.length})` : "All Other Cities & Towns"}
              </span>
              {searchingIndia && (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#ffc300]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Searching India...
                </span>
              )}
            </div>

            {filteredCities.length === 0 && !searchingIndia ? (
              <div className="text-center py-8 text-[#b4bac3]">
                <Building2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-xs font-semibold text-white">
                  No city or town matched &ldquo;{searchQuery}&rdquo;
                </p>
                <p className="text-[11px] text-[#7c828c] mt-1">
                  Try another town, district, or detect the city from this network IP.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {filteredCities.map((c) => {
                  const isSelected = activeCity.toLowerCase() === c.name.toLowerCase();
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelect(c.name, { lat: c.lat, lng: c.lng, state: c.state })}
                      className="w-full flex items-center justify-between py-3 px-2.5 rounded-xl hover:bg-white/[0.05] text-left transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5">
                        <MapPin
                          className={`w-3.5 h-3.5 ${
                            isSelected ? "text-[#ffc300]" : "text-[#7c828c] group-hover:text-white"
                          }`}
                        />
                        <div>
                          <span
                            className={`text-xs block ${
                              isSelected ? "font-black text-[#ffc300]" : "font-semibold text-[#eef0f3]"
                            }`}
                          >
                            {c.name}
                          </span>
                          <span className="text-[10px] text-[#8b929c] block">{c.state}</span>
                        </div>
                      </div>

                      {isSelected && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#06070a] bg-[#6dff9c] px-2.5 py-0.5 rounded-full">
                          <Check className="w-3 h-3" /> Selected
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div className="p-4 bg-[#06070a]/70 border-t border-white/10 flex items-center justify-between text-[11px] text-[#b4bac3]">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#ffc300] shrink-0" />
            <span>Tournaments, courts and live draws adapt to your chosen city</span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            className="text-xs font-bold text-[#eef0f3] hover:text-[#ffc300] px-3 py-1.5 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
