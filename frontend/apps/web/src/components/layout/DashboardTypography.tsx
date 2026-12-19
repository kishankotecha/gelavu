import React from "react";
import { cn } from "@/lib/utils";

type Tone = "light" | "dark";

const toneEyebrow: Record<Tone, string> = {
  light: "text-slate-700",
  dark: "text-white/85",
};

const toneTitle: Record<Tone, string> = {
  light: "text-[#0A0A0A]",
  dark: "text-white",
};

const toneLead: Record<Tone, string> = {
  light: "text-slate-700",
  dark: "text-white/85",
};

const toneSection: Record<Tone, string> = {
  light: "text-[#0A0A0A]",
  dark: "text-white",
};

export function DashboardEyebrow({
  children,
  tone = "light",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "block text-xs font-extrabold uppercase tracking-[0.12em]",
        toneEyebrow[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function DashboardTitle({
  children,
  tone = "light",
  className,
  as: Tag = "h1",
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <Tag
      className={cn(
        "text-2xl sm:text-4xl font-black tracking-tight leading-[1.15]",
        toneTitle[tone],
        className
      )}
    >
      {children}
    </Tag>
  );
}

export function DashboardLead({
  children,
  tone = "light",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <p className={cn("text-sm sm:text-[15px] font-medium leading-relaxed mt-1.5 max-w-2xl", toneLead[tone], className)}>
      {children}
    </p>
  );
}

export function DashboardSectionTitle({
  children,
  tone = "light",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <h2
      className={cn(
        "text-lg sm:text-xl font-black tracking-tight leading-tight",
        toneSection[tone],
        className
      )}
    >
      {children}
    </h2>
  );
}

export function DashboardStatValue({
  children,
  className,
  inverted,
}: {
  children: React.ReactNode;
  className?: string;
  inverted?: boolean;
}) {
  return (
    <span
      className={cn(
        "text-2xl sm:text-3xl font-black tracking-tight tabular-nums leading-none",
        inverted ? "text-white" : "text-[#14212D]",
        className
      )}
    >
      {children}
    </span>
  );
}

/** Consistent page shell padding for host main views */
export function HostPageShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "w-full px-5 sm:px-8 lg:px-10 py-6 sm:py-8 space-y-6 sm:space-y-7 text-[#0F172A] antialiased",
        className
      )}
    >
      {children}
    </div>
  );
}

export function AdminPageShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full space-y-6 antialiased", className)}>
      {children}
    </div>
  );
}