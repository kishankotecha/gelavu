"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronDown, MapPin } from "lucide-react";
import { CitySelectorModal } from "@/components/common/CitySelectorModal";
import { useCity } from "@/hooks/useCity";
import { backendApi } from "@/lib/api";
import type { ApiTournamentRow } from "@/lib/tournamentCards";
import type { NearbyTournament, WeekendInfo } from "@/types/nearby";
import { apiRowToNearbyTournament, getNearbyTournaments } from "@/data/nearby";
import { MatchTicket } from "./MatchTicket";
import { NeighbourhoodMap } from "./NeighbourhoodMap";
import { WeekendTimeline } from "./WeekendTimeline";

interface Props {
  tournaments?: NearbyTournament[];
  weekend?: WeekendInfo;
}

/**
 * Weekend nearby-tournaments discovery section.
 * Styled with xnrgyclub.com's midnight-navy editorial layout, monospace metadata, and GPU-smooth reveals.
 */
export function PlayNearYou({
  tournaments: initialTournaments,
  weekend: initialWeekend,
}: Props = {}) {
  const { city, meta } = useCity();
  const [cityOpen, setCityOpen] = useState(false);

  const fallbackData = useMemo(() => getNearbyTournaments(city), [city]);
  const [remoteTournaments, setRemoteTournaments] = useState<NearbyTournament[] | null>(null);
  const weekend = initialWeekend ?? fallbackData.weekend;

  useEffect(() => {
    if (initialTournaments) return;
    let cancelled = false;

    const loadTournaments = async () => {
      try {
        const rows = await backendApi.listTournaments({
          city,
          sort: "soonest",
          lat: meta?.lat,
          lng: meta?.lng,
        });
        if (cancelled) return;
        if (Array.isArray(rows)) {
          setRemoteTournaments(
            rows.map((row) =>
              apiRowToNearbyTournament(row as ApiTournamentRow, fallbackData.weekend)
            )
          );
        } else {
          setRemoteTournaments(null);
        }
      } catch {
        if (!cancelled) setRemoteTournaments(null);
      }
    };

    void loadTournaments();
    const onUpdate = () => void loadTournaments();
    window.addEventListener("gelavu_tournaments_updated", onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      cancelled = true;
      window.removeEventListener("gelavu_tournaments_updated", onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, [city, fallbackData.weekend, initialTournaments, meta?.lat, meta?.lng]);

  const tournaments = initialTournaments ?? remoteTournaments ?? fallbackData.items;

  const [selectedId, setSelectedId] = useState(tournaments[0]?.id ?? "");

  const selected = tournaments.find((t) => t.id === selectedId) ?? tournaments[0];
  const siblings = useMemo(
    () =>
      selected
        ? tournaments.filter((t) => t.area === selected.area && t.id !== selected.id)
        : [],
    [tournaments, selected]
  );
  const openSpots = tournaments.reduce(
    (n, t) => n + (t.slotsTotal - t.slotsFilled),
    0
  );
  const areas = new Set(tournaments.map((t) => t.area)).size;

  return (
    <section
      id="tournaments"
      aria-labelledby="pny-title"
      className="relative z-[3] border-t border-white/10 bg-[#06070a] text-[#eef0f3] py-20 sm:py-28 overflow-hidden"
    >
      <div className="relative z-10 mx-auto w-full max-w-[1480px] space-y-8 px-5 sm:px-10 lg:px-16">
        {/* Editorial Header */}
        <header
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-2"
          data-reveal=""
        >
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-[#ffc300]">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ffc300] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ffc300]" />
              </span>
              <span>
                This weekend · {weekend.rangeLabel} · {city}
              </span>
            </div>

            <h2
              id="pny-title"
              className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] leading-[0.98] text-[#eef0f3]"
            >
              The court is{" "}
              <span className="text-[#ffc300]">calling.</span>
            </h2>

            <p className="max-w-[52ch] text-base sm:text-lg leading-relaxed text-[#b4bac3]">
              Pick a neighbourhood, see who is playing this weekend, and plan your
              Saturday and Sunday around it.
            </p>

            {tournaments.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs sm:text-sm font-semibold text-[#b4bac3]">
                <span className="rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1 text-white font-bold">
                  {tournaments.length} {tournaments.length === 1 ? "tournament" : "tournaments"}
                </span>
                <span className="opacity-40">·</span>
                <span>
                  {areas} {areas === 1 ? "neighbourhood" : "neighbourhoods"}
                </span>
                <span className="opacity-40">·</span>
                <span className="text-[#6dff9c] font-bold">
                  {openSpots} {openSpots === 1 ? "open spot" : "open spots"}
                </span>
              </div>
            )}
          </div>

          {/* Right: City Switcher & Trust Strip */}
          <div className="flex flex-col items-start lg:items-end gap-3">
            <button
              type="button"
              onClick={() => setCityOpen(true)}
              className="group inline-flex h-11 items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.04] hover:bg-[#ffc300] hover:text-[#06070a] hover:border-[#ffc300] px-5 text-sm font-semibold text-[#eef0f3] transition-all duration-200 cursor-pointer"
            >
              <MapPin className="h-4 w-4 text-[#ffc300] group-hover:text-[#06070a] transition-colors" aria-hidden="true" />
              <span>{city || "Detecting network city..."}</span>
              <ChevronDown className="h-4 w-4 opacity-70" aria-hidden="true" />
            </button>

            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#b4bac3]">
              <span className="text-[#6dff9c] font-semibold">✓ 100% Escrow Protected</span>
              <span className="opacity-40">·</span>
              <span>Live Mobile Scoring</span>
              <span className="opacity-40">·</span>
              <span>Official City Circuit Elo</span>
            </div>
          </div>
        </header>

        {/* Core Symmetrical 2-Column Grid (Map + Match Ticket) */}
        {selected ? (
          <>
            <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_1.1fr]">
              {/* Left Column: Interactive Map */}
              <div
                className="h-full min-h-[460px] transition-transform duration-300"
                data-reveal=""
                data-delay="80"
              >
                <NeighbourhoodMap
                  key={city}
                  tournaments={tournaments}
                  selectedId={selected.id}
                  onSelect={setSelectedId}
                  city={city}
                />
              </div>

              {/* Right Column: Iconic Perforated Match Ticket */}
              <div
                aria-live="polite"
                className="h-full min-h-[460px] transition-all duration-300"
                data-reveal=""
                data-delay="160"
              >
                <MatchTicket
                  key={selected.id}
                  t={selected}
                  siblings={siblings}
                  onSelect={setSelectedId}
                />
              </div>
            </div>

            {/* Weekend Match Schedule Matrix */}
            <div data-reveal="" data-delay="120">
              <WeekendTimeline
                tournaments={tournaments}
                selectedId={selected.id}
                onSelect={setSelectedId}
                weekend={weekend}
              />
            </div>
          </>
        ) : (
          <div
            className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-12 text-center"
            data-reveal=""
          >
            <p className="text-base font-bold text-white">
              No tournaments this weekend in {city} yet.
            </p>
            <p className="mx-auto mt-1 max-w-md font-mono text-xs text-[#c7dad9]/75">
              New events are added every week. Browse upcoming events or host the first one.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href="/tournaments"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ffc300] hover:bg-[#ebebeb] text-[#0f1320] font-bold px-5 py-2.5 text-xs transition-colors"
              >
                Browse upcoming
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/host/verify"
                className="rounded-full border border-white/20 hover:border-[#ffc300] px-5 py-2.5 text-xs font-semibold text-white transition-colors"
              >
                Host a tournament
              </Link>
            </div>
          </div>
        )}

        {/* Footnote Link */}
        <div className="pt-2 text-center" data-reveal="">
          <Link
            href="/tournaments"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-7 py-3.5 text-sm font-semibold text-[#eef0f3] transition-all duration-200 hover:bg-[#ffc300] hover:text-[#06070a] hover:border-[#ffc300] cursor-pointer"
          >
            <span>Browse all upcoming tournaments in {city}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <CitySelectorModal isOpen={cityOpen} onClose={() => setCityOpen(false)} />
    </section>
  );
}
