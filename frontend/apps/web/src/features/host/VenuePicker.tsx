"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2, MapPin, Search, X } from "lucide-react";
import { type CityConfig } from "@/config/cities";
import { LeafletMap } from "@/features/host/LeafletMap";
import type { VenueSelection } from "@/types/venue";

const field =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-coral/40 focus:outline-none focus:ring-2 focus:ring-coral/20";

interface PlaceResult {
  id: string;
  name: string;
  address: string;
  area: string;
  city?: string;
  lat: number;
  lng: number;
  category?: string;
}

interface Props {
  city: CityConfig;
  value: VenueSelection | null;
  onChange: (v: VenueSelection | null) => void;
}

function VenueSearch({
  city,
  sportsOnly,
  onPick,
  onManualWithQuery,
  onError,
}: {
  city: CityConfig;
  sportsOnly: boolean;
  onPick: (p: PlaceResult) => void;
  onManualWithQuery: (q: string) => void;
  onError: (msg: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Debounced live OpenStreetMap / Photon venue search + Google Maps link detection
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }

    const controller = new AbortController();
    const isGoogleMapsLink = /^https?:\/\/(www\.)?(maps\.app\.goo\.gl|goo\.gl\/maps|google\.[\w.]+\/maps)/i.test(
      trimmed
    );

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        if (isGoogleMapsLink) {
          const res = await fetch(
            `/api/places/resolve-link?url=${encodeURIComponent(trimmed)}`,
            { signal: controller.signal }
          );
          const data = (await res.json()) as PlaceResult & { error?: string };
          if (!res.ok || !data.lat || !data.lng) {
            onError(data.error || "Could not read that Google Maps link.");
            setOpen(false);
          } else {
            onError("");
            setOpen(false);
            onPick(data);
          }
          return;
        }

        const params = new URLSearchParams({
          q: trimmed,
          city: city.name,
          lat: String(city.center.lat),
          lng: String(city.center.lng),
          west: String(city.bounds.west),
          south: String(city.bounds.south),
          east: String(city.bounds.east),
          north: String(city.bounds.north),
          sportsOnly: sportsOnly ? "1" : "0",
        });
        const res = await fetch(`/api/places/search?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Search failed");
        const data = (await res.json()) as { results?: PlaceResult[] };
        setResults(data.results ?? []);
        setActiveIdx(-1);
        setOpen(true);
        onError("");
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          onError("Could not fetch locations right now. Try again or enter manually.");
        }
      } finally {
        setLoading(false);
      }
    }, isGoogleMapsLink ? 100 : 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, city, sportsOnly, onPick, onError]);

  const handleSelect = (item: PlaceResult) => {
    setOpen(false);
    setQuery(item.name);
    onPick(item);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (results.length > 0) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (!open || results.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIdx((prev) => (prev + 1) % results.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIdx((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
            } else if (e.key === "Enter" && activeIdx >= 0) {
              e.preventDefault();
              handleSelect(results[activeIdx]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="Search venues across India, or paste a Google Maps link"
          aria-label="Search venues across India"
          aria-expanded={open}
          role="combobox"
          aria-autocomplete="list"
          className={`${field} pl-10 pr-9`}
        />
        {loading ? (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-coral" />
        ) : (
          query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                setOpen(false);
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )
        )}
      </div>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          {results.length === 0 && !loading ? (
            <div className="p-3.5 space-y-2.5">
              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-900">&ldquo;{query.trim()}&rdquo;</span> isn&apos;t in the free map index yet.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onManualWithQuery(query.trim());
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 cursor-pointer"
                >
                  <MapPin className="h-3 w-3 text-coral" />
                  Pin &ldquo;{query.trim()}&rdquo; on map
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${query.trim()} ${city.name}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-coral/40 hover:text-coral"
                >
                  Find on Google Maps &amp; paste link <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={idx === activeIdx}
                onClick={() => handleSelect(item)}
                className={`flex w-full items-start gap-3 border-b border-slate-100 px-3.5 py-2.5 text-left last:border-none transition-colors cursor-pointer ${
                  idx === activeIdx ? "bg-coral/10" : "hover:bg-slate-50"
                }`}
              >
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-coral/10 text-coral">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs font-bold text-slate-900">{item.name}</p>
                    {item.category && (
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-slate-600">
                        {item.category.replace(/_/g, " ")}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">{item.address}</p>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function VenuePicker({ city, value, onChange }: Props) {
  const [manual, setManual] = useState(false);
  const [adjustPin, setAdjustPin] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({
    name: "",
    address: "",
    area: "",
    lat: city.center.lat,
    lng: city.center.lng,
    pinned: false,
  });

  const accept = useCallback(
    (p: PlaceResult) => {
      setError("");
      onChange({
        placeId: p.id,
        name: p.name,
        address: p.address,
        area: p.area || p.city || city.name,
        city: p.city || city.name,
        lat: p.lat,
        lng: p.lng,
        source: "google",
      });
    },
    [city.name, onChange]
  );

  const fail = useCallback((m: string) => setError(m), []);

  const handleManualMapClick = useCallback(
    async (lat: number, lng: number) => {
      setError("");
      setDraft((d) => ({ ...d, lat, lng, pinned: true }));

      try {
        const res = await fetch(`/api/places/reverse?lat=${lat}&lng=${lng}`);
        if (res.ok) {
          const info = (await res.json()) as { name?: string; address?: string; area?: string };
          setDraft((d) => ({
            ...d,
            name: d.name || info.name || "",
            address: d.address || info.address || "",
            area: d.area || info.area || city.name,
          }));
        }
      } catch {
        // Optional reverse geocode enrichment
      }
    },
    [city.name]
  );

  if (value) {
    const queryText = value.name
      ? `${value.name}${value.address ? `, ${value.address}` : `, ${value.city}`}`
      : `${value.lat},${value.lng}`;
    const isGooglePlaceId =
      Boolean(value.placeId) &&
      !/^(osm-|nom-|tt-|here-|radar-|geo-|gmap-)/.test(value.placeId || "");
    const link = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}${
      isGooglePlaceId ? `&query_place_id=${encodeURIComponent(value.placeId!)}` : ""
    }`;
    const embedSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
      value.source === "manual" ? `${value.lat},${value.lng}` : queryText
    )}&z=17&output=embed`;

    return (
      <div className="space-y-3">
        <div className="relative z-10 flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-coral/40 bg-coral/10 text-coral">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900">{value.name}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{value.address}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 underline underline-offset-2 hover:text-coral"
                >
                  Open in Google Maps <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => setAdjustPin((a) => !a)}
                  className="text-[11px] font-semibold text-coral underline underline-offset-2 hover:text-slate-900 cursor-pointer"
                >
                  {adjustPin ? "Back to Google Maps preview" : "Adjust exact pin"}
                </button>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setAdjustPin(false);
              onChange(null);
            }}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-slate-800 hover:text-coral cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" /> Change
          </button>
        </div>

        {!adjustPin ? (
          <div className="h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-xs">
            <iframe
              title={`Google Maps preview for ${value.name}`}
              src={embedSrc}
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        ) : (
          <>
            <LeafletMap
              key={value.placeId ?? value.name}
              center={{ lat: value.lat, lng: value.lng }}
              zoom={17}
              marker={{ lat: value.lat, lng: value.lng }}
              draggable
              onMarkerDragEnd={async (lat, lng) => {
                setError("");
                onChange({ ...value, lat, lng });
                try {
                  const res = await fetch(`/api/places/reverse?lat=${lat}&lng=${lng}`);
                  if (res.ok) {
                    const info = (await res.json()) as { address?: string; area?: string };
                    if (info.address) {
                      onChange({
                        ...value,
                        lat,
                        lng,
                        address: info.address,
                        area: info.area || value.area,
                      });
                    }
                  }
                } catch {
                  // Keep coordinates even if reverse geocode fails
                }
              }}
            />
            <p className="text-[11px] text-slate-400">
              Drag the pin to the exact entrance so players find you easily.
            </p>
          </>
        )}
        {error && (
          <p role="alert" className="text-[11px] font-semibold text-rose-700">
            {error}
          </p>
        )}
        {value.source === "manual" && (
          <p className="text-[11px] text-navy bg-coral/10 p-2 rounded-lg border border-coral/40">
            This venue was entered manually. Our team checks it before your tournament goes live.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!manual ? (
        <>
          <VenueSearch
            city={city}
            sportsOnly={false}
            onPick={accept}
            onManualWithQuery={(q) => {
              setDraft((d) => ({ ...d, name: q }));
              setManual(true);
            }}
            onError={fail}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Tip: You can search by name or paste any Google Maps share link above.</span>
            <button
              type="button"
              onClick={() => setManual(true)}
              className="font-bold text-slate-800 underline underline-offset-2 hover:text-coral cursor-pointer"
            >
              Can’t find it? Enter manually
            </button>
          </div>
        </>
      ) : (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <input
            className={field}
            placeholder="Venue name"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
          <input
            className={field}
            placeholder="Full address"
            value={draft.address}
            onChange={(e) => setDraft({ ...draft, address: e.target.value })}
          />
          <input
            className={field}
            placeholder="Area (for example Indiranagar)"
            value={draft.area}
            onChange={(e) => setDraft({ ...draft, area: e.target.value })}
          />
          <LeafletMap
            center={city.center}
            zoom={12}
            marker={draft.pinned ? { lat: draft.lat, lng: draft.lng } : null}
            onMapClick={handleManualMapClick}
          />
          <p className="text-[11px] text-slate-500">
            Tap the map to place the pin on the venue (address auto-fills).
          </p>
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setManual(false);
                setError("");
              }}
              className="text-xs font-bold text-slate-700 underline underline-offset-2 cursor-pointer"
            >
              Back to search
            </button>
            <button
              type="button"
              disabled={
                !draft.name.trim() || !draft.address.trim() || !draft.area.trim() || !draft.pinned
              }
              onClick={() =>
                onChange({
                  placeId: null,
                  name: draft.name.trim(),
                  address: draft.address.trim(),
                  area: draft.area.trim(),
                  city: city.name,
                  lat: draft.lat,
                  lng: draft.lng,
                  source: "manual",
                })
              }
              className="rounded-full bg-slate-950 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
            >
              Use this venue
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-[11px] font-semibold text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
