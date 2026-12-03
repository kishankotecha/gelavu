"use client";

import React, { useEffect, useState } from "react";
import { BellRing, MapPin, Clock } from "lucide-react";
import { getCourtReadyAlerts, type CourtReadyAlert } from "@/lib/matchTimingStore";
import { backendApi } from "@/lib/api";

export function LiveCourtAlertsBanner() {
  const [alerts, setAlerts] = useState<CourtReadyAlert[]>([]);

  useEffect(() => {
    const load = async () => {
      const local = getCourtReadyAlerts();
      setAlerts(local);
      const remote = await backendApi.getCourtAlerts();
      if (remote && remote.length > 0) {
        const merged = [...local];
        for (const r of remote) {
          if (!merged.some((a) => a.matchId === r.matchId && a.tournamentId === r.tournamentId)) {
            merged.push(r);
          }
        }
        setAlerts(merged);
      }
    };
    void load();
    window.addEventListener("gelavu_court_alerts_updated", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("gelavu_court_alerts_updated", load);
      window.removeEventListener("storage", load);
    };
  }, []);

  if (alerts.length === 0) return null;

  return (
    <div className="mb-6 space-y-2.5">
      {alerts.slice(0, 3).map((alert) => (
        <div
          key={alert.id}
          className="rounded-2xl border border-coral/40 bg-gradient-to-r from-coral/20 via-coral/10 to-navy p-4 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-coral text-navy shadow-sm animate-pulse">
              <BellRing className="h-4 w-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-coral px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-navy">
                  Starting in {alert.etaWindow}
                </span>
                <span className="text-xs font-extrabold text-white">
                  {alert.court}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm font-bold text-white">
                {alert.message}
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-white/75">
                <MapPin className="h-3 w-3 text-coral" />
                <span>{alert.venueName}</span>
                <span>·</span>
                <Clock className="h-3 w-3 text-coral" />
                <span>
                  Sent{" "}
                  {new Date(alert.sentAt).toLocaleTimeString("en-IN", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
