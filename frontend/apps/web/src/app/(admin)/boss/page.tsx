"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { StatTile } from "@/components/common/StatTile";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Trophy, AlertTriangle, IndianRupee, CheckCircle2, Eye } from "lucide-react";
import { backendApi } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import {
  AdminPageShell,
  DashboardEyebrow,
  DashboardTitle,
  DashboardLead,
  DashboardSectionTitle,
} from "@/components/layout/DashboardTypography";

interface PendingTournamentItem {
  id: string;
  title: string;
  venue_name?: string;
  prize_pool?: number;
  status: string;
  starts_at?: string;
}

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tournaments, setTournaments] = useState<PendingTournamentItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const data = await backendApi.listAdminTournaments();
      if (Array.isArray(data)) {
        setTournaments(data as unknown as PendingTournamentItem[]);
      }
    };
    void load();
  }, []);

  const pendingTournaments = tournaments.filter((t) => t.status === "DRAFT");
  const liveCount = tournaments.filter(
    (t) => t.status === "REGISTRATION_OPEN" || t.status === "LIVE"
  ).length;

  const handleQuickApprove = async (item: PendingTournamentItem) => {
    setBusyId(item.id);
    const res = await backendApi.approveTournament(item.id);
    setBusyId(null);
    if (!res?.approved) {
      showToast("Could not approve tournament.", "error");
      return;
    }
    setTournaments((prev) =>
      prev.map((t) => (t.id === item.id ? { ...t, status: "REGISTRATION_OPEN" } : t))
    );
    showToast(`"${item.title}" approved & live!`, "success");
  };

  return (
    <AdminPageShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <DashboardEyebrow tone="dark" className="text-coral/90">
            Owner Operations
          </DashboardEyebrow>
          <DashboardTitle tone="dark" className="mt-1.5">
            Review queue
          </DashboardTitle>
          <DashboardLead tone="dark">
            Review host tournament submissions, verify venues &amp; prize pools, and approve to go live.
          </DashboardLead>
        </div>

        <Link
          href="/boss/tournaments"
          className="inline-flex items-center gap-2 rounded-full bg-coral hover:brightness-105 text-navy px-5 py-2.5 text-xs font-black shadow-md shrink-0"
        >
          <Trophy className="w-4 h-4" />
          <span>All Tournament Requests ({pendingTournaments.length} pending)</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatTile
          label="Pending Approvals"
          value={String(pendingTournaments.length)}
          icon={ShieldCheck}
          trend={pendingTournaments.length > 0 ? "Needs Action" : "All Clear"}
        />
        <StatTile label="Live Tournaments" value={String(liveCount)} icon={Trophy} />
        <StatTile label="Escrow Held" value="â‚¹4.8L" icon={IndianRupee} />
        <StatTile label="Active Disputes" value="0" icon={AlertTriangle} />
      </div>

      <div className="space-y-4">
        <DashboardSectionTitle tone="dark">
          Pending Tournament Approvals
        </DashboardSectionTitle>
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-navy/80">
          {pendingTournaments.length === 0 ? (
            <div className="p-8 text-center text-xs text-white/60">
              No pending tournament requests right now. New host submissions will appear here automatically.
            </div>
          ) : (
            <div className="divide-y divide-gray-800/60">
              {pendingTournaments.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-navy/40 transition-colors"
                >
                  <div>
                    <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 rounded">
                      PENDING APPROVAL
                    </span>
                    <h3 className="text-sm font-bold text-white mt-1.5">{item.title}</h3>
                    <p className="text-xs text-white/60 mt-0.5">
                      {item.venue_name || "Venue"} Â· Prize Pool: â‚¹
                      {Number(item.prize_pool ?? 0).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busyId === item.id}
                      onClick={() => handleQuickApprove(item)}
                      className="gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve &amp; Go Live
                    </Button>
                    <Link href={`/boss/tournaments/${encodeURIComponent(item.id)}`}>
                      <Button variant="secondary" size="sm" className="gap-1.5">
                        <Eye className="w-3.5 h-3.5" />
                        Inspect
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminPageShell>
  );
}
