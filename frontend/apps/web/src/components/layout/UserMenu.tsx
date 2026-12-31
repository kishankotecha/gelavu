"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, CalendarDays, LogOut, User, Bell, ArrowLeftRight, ShieldCheck, BarChart3, QrCode } from "lucide-react";
import { useEscape } from "@/hooks/useOverlay";
import { Avatar } from "@/components/common/Avatar";
import { UserRole } from "@/types";

const ITEMS = [
  { label: "Profile", href: "/profile", icon: User },
  { label: "Notifications", href: "#notifications", icon: Bell },
  { label: "Bookmarks", href: "/my-games", icon: CalendarDays },
];

const ROLE_LABELS: Record<UserRole, string> = {
  PLAYER: "Player account",
  HOST: "Host account",
  ADMIN: "Admin / Owner",
  UMPIRE: "Umpire account",
};

export function UserMenu({
  name,
  role = "PLAYER",
  avatarUrl,
  onLogout,
}: {
  name: string;
  role?: UserRole;
  avatarUrl?: string;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEscape(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {/* Trigger: Glass Pill Avatar with Chevron */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className={`flex items-center gap-2 rounded-full border p-1 pr-2.5 transition-all active:scale-95 cursor-pointer ${
          open
            ? "border-[#ffc300]/60 bg-white/[0.08]"
            : "border-white/15 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08]"
        }`}
      >
        <Avatar name={name} url={avatarUrl} size="sm" variant="monogram" />
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#c7dad9] transition-transform duration-200 ${
            open ? "rotate-180 text-[#ffc300]" : ""
          }`}
        />
      </button>

      {/* Frosted Glass Account Dropdown */}
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2.5 w-60 animate-[fade-up_0.16s_ease_both] overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-[#131726]/98 to-[#090b10]/98 backdrop-blur-xl p-2 shadow-[0_24px_65px_rgba(0,0,0,0.75)] text-[#eef0f3]"
        >
          <div className="flex items-center gap-3 px-3 py-2.5 border-b border-white/10 mb-1.5">
            <Avatar name={name} url={avatarUrl} size="sm" variant="monogram" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{name}</p>
              <span className="mt-0.5 inline-block rounded-full bg-[#ffc300]/15 border border-[#ffc300]/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffc300]">
                {ROLE_LABELS[role]}
              </span>
            </div>
          </div>

          <div className="space-y-0.5">
            {role === "ADMIN" && (
              <Link
                href="/boss"
                onClick={() => setOpen(false)}
                role="menuitem"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#ffc300] hover:bg-[#ffc300]/10 transition-colors cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Boss Console</span>
              </Link>
            )}
            {(role === "HOST" || role === "ADMIN") && (
              <Link
                href="/host"
                onClick={() => setOpen(false)}
                role="menuitem"
                className="group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#eef0f3] hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
              >
                <BarChart3 className="h-4 w-4 text-[#9aa0a9] group-hover:text-[#ffc300] transition-colors" />
                <span>Host Console</span>
              </Link>
            )}
            {role === "UMPIRE" && (
              <Link
                href="/umpire"
                onClick={() => setOpen(false)}
                role="menuitem"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#6dff9c] hover:bg-[#6dff9c]/10 transition-colors cursor-pointer"
              >
                <QrCode className="h-4 w-4" />
                <span>Umpire Console</span>
              </Link>
            )}

            {ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  role="menuitem"
                  className="group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#eef0f3] hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                >
                  <Icon className="h-4 w-4 text-[#9aa0a9] group-hover:text-[#ffc300] transition-colors" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="border-t border-white/10 my-1.5 pt-1.5 space-y-0.5">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                role="menuitem"
                className="group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#c7dad9] hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="h-4 w-4 text-[#9aa0a9] group-hover:text-[#ffc300] transition-colors" />
                <span>Switch user / Sign in</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                role="menuitem"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#ff5c7a] hover:bg-[#ff5c7a]/10 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
