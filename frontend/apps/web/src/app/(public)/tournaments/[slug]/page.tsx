"use client";

import React, { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, Share2, Users } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { backendApi, pricingApi, type PlayerPriceQuote } from "@/lib/api";
import { feeFor } from "@/lib/pricing";
import { formatMoney } from "@/utils/formatters";

interface PageProps {
  params: Promise<{ slug: string }>;
}

type CategoryRow = {
  id?: string;
  name?: string;
  entry_fee?: number;
  max_slots?: number;
  filled_slots?: number;
};

type TournamentRow = {
  title?: string;
  venue_name?: string;
  address?: string;
  starts_at?: string;
  prize_pool?: number;
  status?: string;
  commercial_mode?: string;
  description?: string;
  categories?: CategoryRow[];
};

type RosterRow = { id: string; name: string; partnerName?: string | null; category: string };

export default function TournamentDetailPage({ params }: PageProps) {
  const { slug } = use(params);
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [tournament, setTournament] = useState<TournamentRow | null>(null);
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [quote, setQuote] = useState<PlayerPriceQuote | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void Promise.all([
      backendApi.getTournament(slug),
      backendApi.getPublicRoster(slug),
    ]).then(([row, names]) => {
      if (cancelled) return;
      if (!row) {
        setMissing(true);
        setTournament(null);
      } else {
        setTournament(row as TournamentRow);
        const first = Array.isArray((row as TournamentRow).categories)
          ? (row as TournamentRow).categories?.[0]?.name || ""
          : "";
        setSelectedCategory(first);
      }
      setRoster(Array.isArray(names) ? (names as RosterRow[]) : []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const categories = tournament?.categories || [];
  const currentCat = categories.find((c) => c.name === selectedCategory) || categories[0];
  const fallbackFee = feeFor(Number(currentCat?.entry_fee ?? 0));

  useEffect(() => {
    if (!currentCat?.name) return;
    let cancelled = false;
    void pricingApi.quote({ slug, category: currentCat.name }).then((next) => {
      if (!cancelled) setQuote(next);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, currentCat?.name]);

  const startLabel = useMemo(() => {
    if (!tournament?.starts_at) return "Dates to be announced";
    return new Date(tournament.starts_at).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }, [tournament?.starts_at]);

  const handleShare = () => {
    const title = tournament?.title || "Gelavu tournament";
    if (navigator.share) {
      navigator.share({ title, text: `Join ${title} on Gelavu.`, url: window.location.href }).catch(() => {});
    } else {
      void navigator.clipboard.writeText(window.location.href);
      showToast("Tournament link copied.", "success");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent text-sm font-bold text-white">
        Loading tournament...
      </div>
    );
  }

  if (missing || !tournament) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-transparent px-6 text-center text-white">
        <h1 className="text-2xl font-black">This tournament is not available</h1>
        <p className="text-sm text-slate-300 max-w-md">
          The link may be old, or the event is still waiting for Boss approval.
        </p>
        <Link href="/tournaments" className="rounded-full bg-coral px-5 py-2 text-xs font-black text-navy">
          Browse open tournaments
        </Link>
      </div>
    );
  }

  const isPrivate = tournament.commercial_mode === "PRIVATE_ROOM";
  const quotedEntry = quote?.entryFee ?? Number(currentCat?.entry_fee ?? 0);
  const quotedFee = quote?.platformFee ?? fallbackFee;
  const quotedTotal = quote?.total ?? quotedEntry + quotedFee;

  return (
    <div className="min-h-screen bg-transparent pb-20 text-white">
      <div className="sticky top-0 z-30 border-b border-white/10 bg-navy/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <Link href="/tournaments" className="flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white">
            <ArrowLeft className="w-4 h-4 text-coral" />
            Back to Tournaments
          </Link>
          <div className="flex items-center gap-3">
            <GelavuLogo variant="dark" size="sm" href="/" />
            <button
              type="button"
              onClick={handleShare}
              className="p-2 rounded-full bg-white/10 text-slate-300 border border-white/15 hover:bg-white/20 hover:text-white"
              title="Share"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="relative rounded-3xl bg-navy p-7 text-white shadow-xl sm:p-9">
              <div className="inline-flex items-center gap-1 rounded-full bg-coral px-3 py-1 text-[11px] font-black tracking-wider text-navy uppercase">
                {tournament.status === "REGISTRATION_OPEN" ? "Registration open" : tournament.status || "Listed"}
              </div>
              <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-5xl">
                {tournament.title}
              </h1>
              <div className="flex flex-wrap items-center gap-5 mt-5 text-xs sm:text-sm text-gray-300 font-medium">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span>{startLabel}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <span>{tournament.venue_name || tournament.address || "Venue to be announced"}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs">
                <span className="block text-[11px] font-semibold text-slate-500">Prize pool</span>
                <span className="mt-1 block text-lg font-black text-navy">
                  {formatMoney(Number(tournament.prize_pool || 0))}
                </span>
              </div>
              <div className="rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs">
                <span className="block text-[11px] font-semibold text-slate-500">Confirmed entries</span>
                <span className="mt-1 block text-lg font-black text-navy">{roster.length}</span>
              </div>
              <div className="rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs">
                <span className="block text-[11px] font-semibold text-slate-500">Partners</span>
                <span className="mt-1 block text-lg font-black text-coral">You choose</span>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-gray-200/90 bg-white p-6 shadow-xs">
              <h2 className="text-sm font-black text-navy">About this event</h2>
              <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                {tournament.description ||
                  "Public Circuit players pay online. Gelavu holds the entry fee and pays the host after the event. You pick a doubles partner and they accept; nobody is auto-assigned."}
              </p>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-black text-white">Categories</h2>
              {categories.length === 0 ? (
                <p className="text-xs text-slate-300">Categories will appear once the host publishes them.</p>
              ) : (
                categories.map((cat) => {
                  const left = Math.max(0, Number(cat.max_slots || 0) - Number(cat.filled_slots || 0));
                  return (
                    <button
                      key={cat.id || cat.name}
                      type="button"
                      onClick={() => setSelectedCategory(cat.name || "")}
                      className={`flex w-full items-center justify-between rounded-2xl p-4 text-left ${
                        currentCat?.name === cat.name
                          ? "border-2 border-coral bg-white"
                          : "border border-gray-200 bg-white"
                      }`}
                    >
                      <div>
                        <span className="text-sm font-bold text-navy">{cat.name}</span>
                        <p className="mt-0.5 text-[11px] text-slate-500">{left} slots left</p>
                      </div>
                      <span className="text-sm font-black text-navy">{formatMoney(Number(cat.entry_fee || 0))}</span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-gray-200/90 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-coral" />
                <h2 className="text-sm font-black text-navy">Confirmed players</h2>
              </div>
              {roster.length === 0 ? (
                <p className="text-xs text-slate-500">No confirmed players yet. Be the first to register.</p>
              ) : (
                roster.map((row) => (
                  <div key={row.id} className="border-b border-gray-100 py-2 last:border-0">
                    <span className="block text-xs font-bold text-navy">
                      {row.name}
                      {row.partnerName ? ` & ${row.partnerName}` : ""}
                    </span>
                    <span className="text-[11px] text-slate-500">{row.category}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5 sticky top-20">
            <div className="space-y-5 rounded-3xl border border-gray-200 bg-white p-6 text-navy shadow-xl">
              <h3 className="text-lg font-black">Register</h3>
              {isPrivate ? (
                <p className="text-xs leading-relaxed text-slate-600">
                  This is a Private Room. The host adds players after buying the Room Pass. Public checkout stays closed.
                </p>
              ) : (
                <>
                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Entry fee</span>
                      <span>{formatMoney(quotedEntry)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Gelavu convenience fee</span>
                      <span>{formatMoney(quotedFee)}</span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 pt-2 text-sm font-black text-navy">
                      <span>Total</span>
                      <span>{formatMoney(quotedTotal)}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      The convenience fee stays the same. Offers, when running, apply only to Gelavu host plans.
                    </p>
                  </div>
                  <Link
                    href={`/tournaments/${slug}/register${currentCat?.name ? `?category=${encodeURIComponent(currentCat.name)}` : ""}`}
                    className="flex w-full items-center justify-center rounded-2xl bg-coral px-4 py-3.5 text-xs font-black text-navy"
                  >
                    Continue to secure checkout
                  </Link>
                  <Link
                    href="/partner-finder"
                    className="flex w-full items-center justify-center rounded-2xl border border-navy/15 px-4 py-2.5 text-xs font-bold text-navy"
                  >
                    See suggested partners
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
