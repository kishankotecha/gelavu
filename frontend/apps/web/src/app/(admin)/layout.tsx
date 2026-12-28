"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShieldCheck,
  Trophy,
  Users,
  UserCheck,
  CreditCard,
  AlertTriangle,
  ArrowLeft,
  LogOut,
  ArrowLeftRight,
  BarChart3,
  MessageSquareHeart,
  LifeBuoy,
  BadgePercent,
} from "lucide-react";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";

const ADMIN_NAV = [
  { title: "Overview", href: "/boss", icon: ShieldCheck },
  { title: "Growth & Happiness", href: "/boss/analytics", icon: BarChart3 },
  { title: "Feedback & Mindset", href: "/boss/feedback", icon: MessageSquareHeart },
  { title: "Support Desk", href: "/boss/support", icon: LifeBuoy },
  { title: "Tournaments", href: "/boss/tournaments", icon: Trophy },
  { title: "Players Control", href: "/boss/players", icon: UserCheck },
  { title: "Host Verification", href: "/boss/hosts", icon: Users },
  { title: "Escrow & Payouts", href: "/boss/payments", icon: CreditCard },
  { title: "Pricing & Offers", href: "/boss/pricing", icon: BadgePercent },
  { title: "Disputes & Appeals", href: "/boss/disputes", icon: AlertTriangle },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isLoading } = useAuth();
  const { showToast } = useToast();
  const isAuthorized = user?.role === "ADMIN";

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthorized) {
      router.replace("/boss/login");
    }
  }, [isLoading, isAuthorized, router]);

  const handleLogout = () => {
    logout();
    showToast("Logged out of Boss Console", "info");
    router.push("/boss/login");
  };

  if (isLoading || !isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F4F5] text-xs font-semibold text-[#6B6B70]">
        Redirecting to Boss login...
      </div>
    );
  }

  return (
    <div className="gelavu-console relative flex flex-col md:flex-row min-h-screen md:h-screen md:overflow-hidden bg-[#F6F6F4] text-[#0A0A0A]">
      {/* Subtle editorial ambient wash */}
      <div
        aria-hidden
        className="pointer-events-none fixed right-0 top-0 h-[420px] w-[420px] rounded-full bg-[#FF5A47]/[0.05] blur-[100px]"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed bottom-0 left-64 h-[360px] w-[360px] rounded-full bg-[#3BF0B0]/[0.06] blur-[100px]"
      />

      {/* Light Boss Sidebar */}
      <aside className="relative z-10 w-64 border-r border-[#E4E4E7] bg-white/95 backdrop-blur-md p-5 shrink-0 hidden md:flex flex-col justify-between h-screen sticky top-0 overflow-y-auto shadow-[4px_0_24px_-12px_rgba(10,10,10,0.06)]">
        <div className="space-y-7">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <GelavuLogo variant="light" badge="BOSS" href="/boss" />
              <NotificationBell placement="sidebar" />
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-[#F6F6F4] px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#0A0A0A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3BF0B0] cb-livedot" />
              <span>Command · Live</span>
            </div>
          </div>

          <nav className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#6B6B70] px-3 block mb-2">
              Control Deck
            </span>
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-all ${
                    isActive
                      ? "bg-[#0A0A0A] text-white shadow-md shadow-[#0A0A0A]/10"
                      : "text-[#6B6B70] hover:bg-[#F6F6F4] hover:text-[#0A0A0A]"
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#FF5A47]" />
                  )}
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? "text-[#FF5A47]" : "text-[#6B6B70] group-hover:text-[#0A0A0A]"
                    }`}
                  />
                  <span>{item.title}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-[#E4E4E7]">
          <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-sm">
            <div className="bg-[#0A0A0A] px-3.5 py-2 flex items-center justify-between">
              <span className="text-[9px] font-black uppercase tracking-[0.16em] text-white/60">
                Owner Pass
              </span>
              <span className="rounded-full bg-[#3BF0B0]/15 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#3BF0B0]">
                {user?.role || "ADMIN"}
              </span>
            </div>
            <div className="px-3.5 py-2.5">
              <span className="text-xs font-black text-[#0A0A0A] block truncate">
                {user?.name || "Platform Owner"}
              </span>
              <span className="text-[11px] font-semibold text-[#6B6B70] block truncate">
                {user?.email || "Full Platform Access"}
              </span>
            </div>
          </div>

          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-xs font-bold text-[#0A0A0A] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Gelavu</span>
          </Link>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/boss/login"
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-[11px] font-bold text-[#0A0A0A] transition-all"
            >
              <ArrowLeftRight className="w-3 h-3" />
              <span>Switch</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-bold text-rose-700 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:h-screen md:overflow-y-auto overflow-x-hidden min-w-0 flex flex-col">
        {/* Mobile Header */}
        <header className="md:hidden border-b-2 border-[#E4E4E7] bg-white">
          <div className="flex items-center justify-between p-4">
            <GelavuLogo variant="light" badge="BOSS" href="/boss" size="sm" />
            <div className="flex items-center gap-3">
              <NotificationBell />
              <Link href="/boss/login" className="text-xs font-bold text-[#6B6B70] hover:text-[#0A0A0A]">
                Switch
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log out</span>
              </button>
            </div>
          </div>
          <nav className="flex gap-1.5 overflow-x-auto px-4 pb-3">
            {ADMIN_NAV.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    isActive
                      ? "bg-[#FF5A47] text-white"
                      : "border border-[#E4E4E7] bg-[#F4F4F5] text-[#0A0A0A]"
                  }`}
                >
                  {item.title}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="p-4 sm:p-8 flex-1">
          {children}
        </main>
        <footer className="mt-8 border-t border-[#E4E4E7] bg-white/70 px-4 sm:px-8 py-5 pb-20 sm:pb-6 sm:pr-44 flex flex-wrap items-center justify-between gap-3 text-[11px] font-medium text-[#6B6B70]">
          <span>Gelavu Boss Command · Owner Operations &amp; Escrow Ledger</span>
          <span>Live System</span>
        </footer>
      </div>
    </div>
  );
}
