"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Crown, RefreshCw } from "lucide-react";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { SplitFlaps } from "@/features/host/courts/CourtQrCard";
import { CourtLines } from "@/features/host/courts/MiniCourt";

export interface BossHeaderMetric {
  label: string;
  value: string | number;
  /** Render using SplitFlaps (ideal for 2-3 digit counts) or bold tabular text (for currency/long strings). */
  flap?: boolean;
  accent?: "coral" | "mint" | "default";
}

interface BossCommandHeaderProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  tooltip?: string;
  icon?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  metrics?: BossHeaderMetric[];
  onRefresh?: () => void;
  refreshing?: boolean;
  actions?: React.ReactNode;
}

export function BossCommandHeader({
  eyebrow,
  title,
  subtitle,
  tooltip,
  icon,
  backHref = "/boss",
  backLabel = "Command Overview",
  metrics = [],
  onRefresh,
  refreshing = false,
  actions,
}: BossCommandHeaderProps) {
  return (
    <section className="relative overflow-hidden rounded-[24px] bg-[#0A0A0A] p-5 sm:p-7 text-white shadow-xl border border-white/10">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#FF5A47]/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-[#3BF0B0]/10 blur-3xl"
      />
      <svg
        aria-hidden
        viewBox="-7 -7 148 75"
        className="pointer-events-none absolute -right-12 top-1/2 hidden h-[175%] w-auto -translate-y-1/2 opacity-[0.06] md:block"
      >
        <CourtLines width={0.7} />
        <line x1="67" y1="-3" x2="67" y2="64" stroke="#fff" strokeWidth="1.4" />
      </svg>

      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            {backHref && (
              <Link
                href={backHref}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-bold text-white/80 hover:bg-white/15 hover:text-white transition-colors"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>{backLabel}</span>
              </Link>
            )}
            <span className="inline-flex items-center gap-2 rounded-full border border-[#3BF0B0]/40 bg-[#3BF0B0]/15 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#3BF0B0]">
              <span className="h-2 w-2 rounded-full bg-[#3BF0B0] cb-livedot" />
              <span>{eyebrow}</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FF5A47] text-white shadow-lg shadow-[#FF5A47]/25">
              {icon || <Crown className="h-5 w-5" />}
            </span>
            <span className="inline-flex items-center gap-2">
              <span>{title}</span>
              <InfoTooltip tone="dark" title={title} text={tooltip || subtitle} />
            </span>
          </h1>

          <p className="text-sm text-white/85 font-medium leading-relaxed">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {metrics.map((m) => (
            <div
              key={m.label}
              className={
                m.flap
                  ? ""
                  : "rounded-2xl border border-white/15 bg-white/[0.05] px-4 py-2.5"
              }
            >
              <p
                className={`text-[11px] font-extrabold uppercase tracking-[0.12em] ${
                  m.accent === "coral"
                    ? "text-[#FF5A47]"
                    : m.accent === "mint"
                      ? "text-[#3BF0B0]"
                      : "text-white/80"
                }`}
              >
                {m.label}
              </p>
              {m.flap ? (
                <div className="mt-1.5 text-2xl sm:text-3xl">
                  <SplitFlaps value={String(m.value).padStart(2, "0")} />
                </div>
              ) : (
                <p className="cb-flapfont mt-0.5 text-2xl sm:text-3xl font-black tabular-nums text-white">
                  {m.value}
                </p>
              )}
            </div>
          ))}

          {actions}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-4 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-white/15 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Sync</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
