"use client";

import React, { use, useEffect, useState } from "react";
import { PlayerEntriesManager } from "@/features/host/PlayerEntriesManager";
import { getTournament } from "@/lib/tournamentStore";
import { backendApi } from "@/lib/api";

export default function HostTournamentEntriesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const currentTour = getTournament(id);
  const [title, setTitle] = useState(
    currentTour ? currentTour.title : "Bengaluru Morning Doubles Clash"
  );

  useEffect(() => {
    let cancelled = false;
    backendApi.getTournament(id).then((remote) => {
      if (!cancelled && remote?.title) {
        setTitle(String(remote.title));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div className="min-h-screen bg-[#F6F8F5] text-[#14212D]">
      <PlayerEntriesManager tournamentId={id} tournamentTitle={title} />
    </div>
  );
}
