"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { backendApi, feedbackApi } from "@/lib/api";
import { InlineStarFeedbackPrompt } from "./FeedbackModal";

export function HostCompletionFeedbackBanner({
  tournamentId,
}: {
  tournamentId: string;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [title, setTitle] = useState<string>("Tournament");
  const [alreadyRated, setAlreadyRated] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      backendApi.getTournament(tournamentId),
      feedbackApi.mine(),
    ]).then(([tour, mine]) => {
      if (!active) return;
      if (tour) {
        setStatus(String(tour.status ?? ""));
        setTitle(String(tour.title ?? "Tournament"));
      }
      if (mine.ok && Array.isArray(mine.data)) {
        setAlreadyRated(
          mine.data.some(
            (f: { tournamentId: string | null; roleSource: string }) =>
              f.tournamentId === tournamentId && f.roleSource === "HOST"
          )
        );
      }
    });
    return () => {
      active = false;
    };
  }, [tournamentId]);

  if (status !== "COMPLETED") {
    return null;
  }

  if (alreadyRated) {
    return (
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3BF0B0]/50 bg-[#E9FFF7] px-3.5 py-1.5 text-xs font-extrabold text-[#087A58]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Host Feedback Submitted
        </span>
      </div>
    );
  }

  if (dismissed) {
    return null;
  }

  return (
    <div className="mb-6">
      <InlineStarFeedbackPrompt
        roleSource="HOST"
        tournamentId={tournamentId}
        tournamentTitle={title}
        eyebrow="Event Completed"
        subtitle="Tap a star to share how brackets, court QR umpires, and settlements worked for you."
        onSubmitted={() => setAlreadyRated(true)}
        onDismiss={() => setDismissed(true)}
      />
    </div>
  );
}
