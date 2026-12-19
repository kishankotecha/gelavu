"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  CalendarDays,
  Smile,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import { bossApi, type BossAnalyticsData } from "@/lib/api";
import { AdminPageShell } from "@/components/layout/DashboardTypography";
import { BossCommandHeader } from "@/features/admin/BossCommandHeader";

type Granularity = "daily" | "monthly";

function formatInr(val: number) {
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

export default function BossAnalyticsPage() {
  const [data, setData] = useState<BossAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [granularity, setGranularity] = useState<Granularity>("daily");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    const res = await bossApi.getAnalytics(14, 6);
    if (res.ok && res.data) setData(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const rows = useMemo(() => {
    if (!data) return [];
    return granularity === "daily" ? data.daily : data.monthly;
  }, [data, granularity]);

  const maxBar = useMemo(() => {
    let max = 1;
    for (const r of rows) {
      max = Math.max(max, r.newUsers, r.activeUsers, r.happyCount);
    }
    return max;
  }, [rows]);

  const s = data?.summary;
  const totalFb = s?.totalFeedback || 0;
  const happyPct = totalFb > 0 ? Math.round(((s?.happyUsersCount || 0) / totalFb) * 100) : 0;
  const neutralPct = totalFb > 0 ? Math.round(((s?.neutralUsersCount || 0) / totalFb) * 100) : 0;
  const unhappyPct = Math.max(0, 100 - happyPct - neutralPct);

  return (
    <AdminPageShell>
      <BossCommandHeader
        eyebrow="Growth, Retention & Happiness"
        title="Growth & Happiness"
        subtitle="Track day-wise and month-wise new user signups, active athletes & hosts, and real product happiness from feedback."
        icon={<BarChart3 className="h-5 w-5" />}
        metrics={[
          { label: "New (30d)", value: s?.newUsers30d ?? 0, flap: true, accent: "coral" },
          { label: "Active (30d)", value: s?.activeUsers30d ?? 0, flap: true },
          { label: "Happy %", value: `${s?.happyRatePct ?? 0}%`, accent: "mint" },
        ]}
        onRefresh={() => void loadAnalytics()}
        refreshing={loading}
      />

      {/* 4 Executive Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: "Total Platform Users",
            value: s?.totalUsers ?? 0,
            sub: `+${s?.newUsers30d ?? 0} joined last 30 days`,
            icon: UserPlus,
            bar: "bg-[#0A0A0A]",
          },
          {
            label: "Active Users (30d)",
            value: s?.activeUsers30d ?? 0,
            sub: "Registrations, logins & feedback",
            icon: Activity,
            bar: "bg-[#FF5A47]",
          },
          {
            label: "Happy Users",
            value: `${s?.happyRatePct ?? 0}%`,
            sub: `${s?.happyUsersCount ?? 0} of ${totalFb} ratings (4–5★)`,
            icon: Smile,
            bar: "bg-[#3BF0B0]",
          },
          {
            label: "Avg Product Score",
            value: `${s?.avgRating ?? 0} / 5`,
            sub: `${s?.openProblemsCount ?? 0} open issues flagged`,
            icon: TrendingUp,
            bar: "bg-amber-500",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="relative overflow-hidden rounded-2xl border-2 border-[#E4E4E7] bg-white p-4 sm:p-5 shadow-[0_2px_12px_-4px_rgba(10,10,10,0.06)]"
            >
              <span className={`absolute inset-y-0 left-0 w-1.5 ${card.bar}`} />
              <div className="pl-2 flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#6B6B70]">
                    {card.label}
                  </p>
                  <p className="cb-flapfont mt-1.5 text-3xl sm:text-4xl font-black tabular-nums text-[#0A0A0A] leading-none">
                    {card.value}
                  </p>
                  <p className="mt-2 text-[11px] font-semibold text-[#6B6B70]">{card.sub}</p>
                </div>
                <Icon className="h-4 w-4 text-[#6B6B70] shrink-0" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Day-wise / Month-wise Toggle + Chart */}
      <section className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#FF5A47]">
              Acquisition &amp; Engagement Timeline
            </p>
            <h2 className="cb-display text-lg font-black text-[#0A0A0A] mt-0.5">
              {granularity === "daily" ? "Day-wise Pulse (Last 14 Days)" : "Month-wise Growth (Last 6 Months)"}
            </h2>
          </div>

          <div className="inline-flex rounded-xl border-2 border-[#E4E4E7] bg-[#F4F4F5] p-1 self-start">
            <button
              type="button"
              onClick={() => setGranularity("daily")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                granularity === "daily"
                  ? "bg-[#0A0A0A] text-white shadow-sm"
                  : "text-[#6B6B70] hover:text-[#0A0A0A]"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Day-wise
            </button>
            <button
              type="button"
              onClick={() => setGranularity("monthly")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                granularity === "monthly"
                  ? "bg-[#0A0A0A] text-white shadow-sm"
                  : "text-[#6B6B70] hover:text-[#0A0A0A]"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Month-wise
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-[#6B6B70]">
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[#FF5A47]" />
            New Users
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[#0A0A0A]" />
            Active Users
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[#3BF0B0]" />
            Happy Ratings (4–5★)
          </span>
        </div>

        {/* Bar Chart Grid */}
        {loading && !data ? (
          <div className="h-56 flex items-center justify-center text-xs font-semibold text-[#6B6B70]">
            Computing day-wise and month-wise series...
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="flex items-end gap-2.5 min-w-[640px] h-56 pt-6 px-2 border-b-2 border-[#E4E4E7]">
              {rows.map((r) => {
                const newH = Math.round((r.newUsers / maxBar) * 160);
                const actH = Math.round((r.activeUsers / maxBar) * 160);
                const hapH = Math.round((r.happyCount / maxBar) * 160);

                return (
                  <div
                    key={r.label}
                    className="flex-1 flex flex-col items-center justify-end gap-2 group"
                  >
                    <div className="flex items-end gap-1 h-44">
                      <div className="flex flex-col items-center">
                        <span className="text-[9px] font-black text-[#FF5A47] opacity-0 group-hover:opacity-100 transition-opacity">
                          {r.newUsers}
                        </span>
                        <div
                          title={`New Users: ${r.newUsers}`}
                          className="w-2.5 sm:w-3 rounded-t-md bg-[#FF5A47] transition-all duration-300"
                          style={{ height: `${Math.max(4, newH)}px` }}
                        />
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-[9px] font-black text-[#0A0A0A] opacity-0 group-hover:opacity-100 transition-opacity">
                          {r.activeUsers}
                        </span>
                        <div
                          title={`Active Users: ${r.activeUsers}`}
                          className="w-2.5 sm:w-3 rounded-t-md bg-[#0A0A0A] transition-all duration-300"
                          style={{ height: `${Math.max(4, actH)}px` }}
                        />
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-[9px] font-black text-[#087A58] opacity-0 group-hover:opacity-100 transition-opacity">
                          {r.happyCount}
                        </span>
                        <div
                          title={`Happy Ratings: ${r.happyCount}`}
                          className="w-2.5 sm:w-3 rounded-t-md bg-[#3BF0B0] transition-all duration-300"
                          style={{ height: `${Math.max(4, hapH)}px` }}
                        />
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-[#6B6B70] whitespace-nowrap">
                      {r.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Exact Tabular Breakdown */}
        <div className="overflow-x-auto rounded-2xl border border-[#E4E4E7]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A0A0A] text-[10px] font-black uppercase tracking-wider text-white/80">
              <tr>
                <th className="px-4 py-3">{granularity === "daily" ? "Date" : "Month"}</th>
                <th className="px-4 py-3 text-right">New Users</th>
                <th className="px-4 py-3 text-right">Active Users</th>
                <th className="px-4 py-3 text-right">Feedback Count</th>
                <th className="px-4 py-3 text-right">Happy (4–5★)</th>
                {granularity === "monthly" && <th className="px-4 py-3 text-right">Revenue</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7] bg-white">
              {[...rows].reverse().map((r) => (
                <tr key={r.label} className="hover:bg-[#F4F4F5]/60">
                  <td className="px-4 py-2.5 font-extrabold text-[#0A0A0A]">{r.label}</td>
                  <td className="px-4 py-2.5 text-right font-black text-[#FF5A47] tabular-nums">
                    +{r.newUsers}
                  </td>
                  <td className="px-4 py-2.5 text-right font-black text-[#0A0A0A] tabular-nums">
                    {r.activeUsers}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-[#6B6B70] tabular-nums">
                    {r.feedbackCount}
                  </td>
                  <td className="px-4 py-2.5 text-right font-black text-[#087A58] tabular-nums">
                    {r.happyCount}
                  </td>
                  {granularity === "monthly" && "revenue" in r && (
                    <td className="px-4 py-2.5 text-right font-black text-[#0A0A0A] tabular-nums">
                      {formatInr((r as { revenue: number }).revenue)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Happiness Sentiment Meter */}
      <section className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#087A58]">
              User Sentiment Split
            </p>
            <h2 className="cb-display text-lg font-black text-[#0A0A0A]">
              How happy are players &amp; hosts right now?
            </h2>
          </div>
          <span className="rounded-full bg-[#E9FFF7] border border-[#3BF0B0]/50 px-3.5 py-1 text-xs font-black text-[#087A58]">
            {happyPct}% Happy · {totalFb} total reviews
          </span>
        </div>

        <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
          <div className="bg-[#3BF0B0] transition-all" style={{ width: `${happyPct}%` }} />
          <div className="bg-amber-400 transition-all" style={{ width: `${neutralPct}%` }} />
          <div className="bg-[#FF5A47] transition-all" style={{ width: `${unhappyPct}%` }} />
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
            <span className="font-black text-[#087A58]">Happy (4–5★)</span>
            <p className="cb-flapfont text-2xl font-black text-[#0A0A0A] mt-0.5">
              {s?.happyUsersCount ?? 0} ({happyPct}%)
            </p>
          </div>
          <div className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
            <span className="font-black text-amber-600">Neutral (3★)</span>
            <p className="cb-flapfont text-2xl font-black text-[#0A0A0A] mt-0.5">
              {s?.neutralUsersCount ?? 0} ({neutralPct}%)
            </p>
          </div>
          <div className="rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3">
            <span className="font-black text-[#FF5A47]">Unhappy (1–2★)</span>
            <p className="cb-flapfont text-2xl font-black text-[#0A0A0A] mt-0.5">
              {s?.unhappyUsersCount ?? 0} ({unhappyPct}%)
            </p>
          </div>
        </div>
      </section>
    </AdminPageShell>
  );
}
