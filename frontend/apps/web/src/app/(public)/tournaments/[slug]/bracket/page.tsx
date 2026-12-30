"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { backendApi } from "@/lib/api";

export default function PublicBracketPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [title, setTitle] = useState("Tournament");
  const [matches, setMatches] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void backendApi.getTournament(slug).then(async (row) => {
      if (cancelled) return;
      const categories = Array.isArray(row?.categories) ? (row?.categories as Array<{ name?: string }>) : [];
      const category = categories[0]?.name || "Men's Doubles";
      setTitle(typeof row?.title === "string" ? row.title : "Tournament");
      const fixtures = await backendApi.getTournamentFixtures(slug, category);
      const list = Array.isArray(fixtures?.matches) ? (fixtures?.matches as Array<Record<string, unknown>>) : [];
      setMatches(list);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-transparent px-4 py-8 text-white">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link href={`/tournaments/${slug}`} className="inline-flex items-center gap-1.5 text-xs text-slate-300">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to tournament
        </Link>
        <h1 className="text-3xl font-black">{title} bracket</h1>
        {loading ? (
          <p className="text-sm text-slate-300">Loading live draw...</p>
        ) : matches.length === 0 ? (
          <p className="text-sm text-slate-300">The host has not published fixtures yet.</p>
        ) : (
          <div className="space-y-3">
            {matches.map((match) => (
              <div key={String(match.id)} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-[11px] text-slate-400 mb-2">
                  {String(match.round || "Match")} · {String(match.court || "Court TBA")} · {String(match.status || "")}
                </div>
                <div className="flex justify-between text-sm font-bold">
                  <span>{String(match.team1 || "TBD")}</span>
                  <span className="font-mono">{String(match.score || "-")}</span>
                </div>
                <div className="flex justify-between text-sm font-bold mt-1">
                  <span>{String(match.team2 || "TBD")}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
