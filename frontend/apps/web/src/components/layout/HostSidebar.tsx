"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Trophy,
  Users,
  GitBranch,
  Calendar,
  CreditCard,
  ArrowLeftRight,
  ShieldCheck,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { backendApi } from "@/lib/api";

export function HostSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hostTournaments, setHostTournaments] = useState<Array<{ id: string; title: string }>>([]);

  useEffect(() => {
    let active = true;
    backendApi.listHostTournaments().then((rows) => {
      if (!active || !Array.isArray(rows)) return;
      setHostTournaments(
        rows
          .filter((r) => r && r.id)
          .map((r) => ({ id: String(r.id), title: String(r.title || "Tournament") }))
      );
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  const routeTournamentId = useMemo(() => {
    const match = pathname.match(/^\/host\/tournaments\/([^/]+)/);
    const id = match?.[1];
    return id && id !== "new" ? id : "";
  }, [pathname]);

  const activeTournamentId = routeTournamentId || hostTournaments[0]?.id || "";

  const handleLogout = () => {
    logout();
    showToast("Logged out successfully", "info");
    router.push("/login?role=host");
  };

  const navItems = [
    { title: "Dashboard", href: "/host", icon: LayoutDashboard },
    { title: "Tournaments", href: "/host/tournaments", icon: Trophy },
    {
      title: "Players",
      href: activeTournamentId ? `/host/tournaments/${activeTournamentId}/entries` : "/host/tournaments",
      icon: Users,
    },
    {
      title: "Fixtures & draws",
      href: activeTournamentId ? `/host/tournaments/${activeTournamentId}/fixtures` : "/host/tournaments",
      icon: GitBranch,
    },
    {
      title: "Courts & umpires",
      href: activeTournamentId ? `/host/tournaments/${activeTournamentId}/schedule` : "/host/tournaments",
      icon: Calendar,
    },
    { title: "Payouts & escrow", href: "/host/payouts", icon: CreditCard },
    { title: "Bank & KYC", href: "/host/verify", icon: ShieldCheck },
  ];

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav className="space-y-1">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400 block px-3 mb-3">
        Tournament ops
      </span>
      {navItems.map((item) => {
        const Icon = item.icon;
        let isActive = false;
        if (item.title === "Dashboard") {
          isActive = pathname === "/host";
        } else if (item.title === "Tournaments") {
          isActive = pathname === "/host/tournaments" || pathname === "/host/tournaments/new";
        } else if (item.title === "Players") {
          isActive = pathname.includes("/entries");
        } else if (item.title === "Fixtures & draws") {
          isActive = pathname.includes("/fixtures");
        } else if (item.title === "Courts & umpires") {
          isActive = pathname.includes("/schedule");
        } else if (item.title === "Payouts & escrow") {
          isActive = pathname.includes("/payouts");
        } else if (item.title === "Bank & KYC") {
          isActive = pathname.includes("/verify");
        } else {
          isActive = pathname === item.href;
        }

        return (
          <Link
            key={item.title}
            href={item.href}
            onClick={onItemClick}
            className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? "bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/30 font-semibold"
                : "text-slate-200/90 hover:bg-white/[0.07] hover:text-white border border-transparent"
            }`}
          >
            <div className="flex items-center gap-3">
              <Icon
                className={`w-4 h-4 ${
                  isActive ? "text-[#34D399]" : "text-slate-300 group-hover:text-white"
                }`}
              />
              <span>{item.title}</span>
            </div>

            {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />}
          </Link>
        );
      })}
    </nav>
  );

  const renderFooter = () => (
    <div className="space-y-3 pt-6 border-t border-slate-800/80">
      {/* Live Alerts + Verified Host Card */}
      <div className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/[0.08] px-3.5 py-2">
        <span className="text-[11px] font-bold text-slate-300">Live Alerts</span>
        <NotificationBell placement="sidebar" />
      </div>

      {/* Verified Host Card */}
      <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3.5 space-y-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
          Verified host
        </span>
        <span className="text-xs font-bold text-white block">
          {user?.organizationName || user?.name || "Apex Badminton Academy"}
        </span>
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#34D399] pt-0.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
          <span>UPI escrow active</span>
        </div>
      </div>

      {/* Switch to Player Button */}
      <Link
        href="/"
        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-all group cursor-pointer"
      >
        <span>Switch to Player</span>
        <ArrowLeftRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-colors" />
      </Link>

      {/* Switch Account / Log out */}
      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/login?role=host"
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-800 bg-slate-900/40 hover:bg-slate-800 text-[11px] font-semibold text-slate-300 hover:text-white transition-all"
        >
          <span>Switch user</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-[11px] font-bold text-rose-300 hover:text-rose-200 transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* ============================================================ */}
      {/* 1. MOBILE TOP NAVIGATION BAR (Visible on screens < md)         */}
      {/* ============================================================ */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-navy text-white border-b border-slate-800 sticky top-0 z-40 select-none">
        <GelavuLogo variant="dark" badge="HOST" href="/host" />

        <div className="flex items-center gap-2">
          <NotificationBell />
          <Link
            href="/"
            className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-300 text-xs flex items-center gap-1 hover:text-white"
            title="Switch to Player"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white focus:outline-none cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. MOBILE SLIDE-OVER DRAWER (Smooth Right-to-Left Animation)  */}
      {/* ============================================================ */}
      <div
        className={`md:hidden fixed inset-0 z-50 overflow-hidden transition-all duration-300 ${
          mobileOpen ? "visible pointer-events-auto" : "invisible pointer-events-none"
        }`}
        aria-hidden={!mobileOpen}
      >
        {/* Backdrop with smooth fade in/out */}
        <div
          className={`fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setMobileOpen(false)}
        />

        {/* Drawer Panel: Positioned on the RIGHT, sliding in/out right-to-left */}
        <div
          className={`absolute top-0 right-0 bottom-0 w-72 sm:w-80 max-w-[85vw] bg-navy/98 text-white p-5 sm:p-6 pb-8 flex flex-col justify-between gap-6 overflow-y-auto z-50 shadow-[-10px_0_40px_rgba(0,0,0,0.7)] border-l border-slate-800 backdrop-blur-xl transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mobileOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <GelavuLogo variant="dark" badge="HOST" href="/host" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 border border-white/20 text-white hover:bg-white/20 flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderNavLinks(() => setMobileOpen(false))}
          </div>

          {renderFooter()}
        </div>
      </div>

      {/* ============================================================ */}
      {/* 3. DESKTOP PERMANENT SIDEBAR (Visible on md and up)           */}
      {/* ============================================================ */}
      <aside className="hidden md:flex flex-col justify-between w-60 lg:w-64 bg-[#0F1722] text-white shrink-0 h-screen sticky top-0 overflow-y-auto p-5 lg:p-6 border-r border-white/[0.08] select-none">
        <div className="space-y-7">
          <div className="flex items-center justify-between px-1">
            <GelavuLogo variant="dark" badge="HOST" href="/host" />
          </div>
          {renderNavLinks()}
        </div>

        {renderFooter()}
      </aside>
    </>
  );
}
