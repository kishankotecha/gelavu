"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShieldCheck,
  Trophy,
  Users,
  CreditCard,
  AlertTriangle,
  ArrowLeft,
  LogOut,
  ArrowLeftRight,
} from "lucide-react";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";

const ADMIN_NAV = [
  { title: "Review Queue", href: "/admin", icon: ShieldCheck },
  { title: "Tournaments", href: "/admin/tournaments", icon: Trophy },
  { title: "Host Verification", href: "/admin/hosts", icon: Users },
  { title: "Escrow & Payouts", href: "/admin/payments", icon: CreditCard },
  { title: "Disputes & Appeals", href: "/admin/disputes", icon: AlertTriangle },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const isAuthorized = user?.role === "ADMIN";

  useEffect(() => {
    if (!isAuthorized) {
      router.replace("/admin/login");
    }
  }, [isAuthorized, router]);

  const handleLogout = () => {
    logout();
    showToast("Logged out of Admin console", "info");
    router.push("/admin/login");
  };

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0C151E] text-xs font-semibold text-white/60">
        Redirecting to Product Owner login...
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen md:h-screen md:overflow-hidden bg-navy text-white font-sans antialiased">
      {/* Admin Sidebar */}
      <aside className="w-64 border-r border-white/10 bg-navy p-5 shrink-0 hidden md:flex flex-col justify-between h-screen sticky top-0 overflow-y-auto">
        <div className="space-y-8">
          {/* Logo with ADMIN Badge */}
          <GelavuLogo variant="dark" badge="ADMIN" href="/admin" />

          {/* Navigation Items */}
          <nav className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60 px-3 block mb-2">
              Super admin
            </span>
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-rose-500/12 text-rose-200 border border-coral/30"
                      : "text-white/70 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-coral" : "text-white/60"}`} />
                  <span>{item.title}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Back to Public App & Session Actions */}
        <div className="space-y-3 pt-4 border-t border-white/10">
          <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-white/50 block">
              Signed in as
            </span>
            <span className="text-xs font-bold text-white block truncate">
              {user?.name || "Platform Owner"}
            </span>
            <span className="text-[11px] font-semibold text-coral block">
              {user?.role || "ADMIN"}
            </span>
          </div>

          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-bold text-white/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Gelavu</span>
          </Link>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/admin/login"
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-white/80 hover:text-white transition-all"
            >
              <ArrowLeftRight className="w-3 h-3" />
              <span>Switch</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-[11px] font-bold text-rose-300 hover:text-rose-200 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Admin Content */}
      <div className="flex-1 md:h-screen md:overflow-y-auto overflow-x-auto min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between p-4 border-b border-white/10 bg-navy">
          <GelavuLogo variant="dark" badge="ADMIN" href="/admin" size="sm" />
          <div className="flex items-center gap-3">
            <Link href="/admin/login" className="text-xs font-semibold text-white/70 hover:text-white">
              Switch
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-300 hover:text-rose-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
