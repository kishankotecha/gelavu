"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  Search,
  X,
  User,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { GelavuLogo } from "@/components/common/GelavuLogo";
import type { NavItem } from "@/config/navigation";
import { useBodyScrollLock, useEscape } from "@/hooks/useOverlay";

function ShuttlecockIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 20a3 3 0 0 0 3-3H9a3 3 0 0 0 3 3Z" fill="currentColor" stroke="none" />
      <path d="M9 17 5.5 5.5a1.5 1.5 0 0 1 2.1-1.7L12 6l4.4-2.2a1.5 1.5 0 0 1 2.1 1.7L15 17" />
      <path d="M12 6v11" />
      <path d="M7.5 11.5h9" />
    </svg>
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
  items: NavItem[];
  city: string;
  user: { name: string } | null;
  isActive: (href: string) => boolean;
  onCity: () => void;
  onJoin: (mode?: "join" | "login") => void;
  onLogout: () => void;
}

export function MobileMenu({ open, onClose, items, user, isActive, onJoin, onLogout }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEscape(open, onClose);
  useBodyScrollLock(open);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = query.trim();
    if (!value) return;
    onClose();
    router.push(`/tournaments?q=${encodeURIComponent(value)}`);
  };

  return (
    <div
      id="mobile-menu"
      aria-hidden={!open}
      className={`fixed inset-0 z-50 overscroll-none transition-[visibility] ${
        open
          ? "pointer-events-auto visible delay-0"
          : "pointer-events-none invisible delay-[380ms]"
      }`}
    >
      {/* Frosted Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`absolute inset-0 bg-[#050B14]/75 backdrop-blur-md transition-opacity ${
          open
            ? "opacity-100 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            : "opacity-0 duration-350 ease-[cubic-bezier(0.32,0,0.2,1)]"
        }`}
      />

      {/* Tactile Bright Warm-Cream Slide-in Drawer (zero internal scroll) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        className={`relative ml-auto flex h-dvh w-full max-w-md flex-col justify-between bg-gradient-to-br from-[#FFFDF9] via-[#F6EFE2] to-[#EFE4D0] text-navy px-5 sm:px-7 py-4 sm:py-6 overflow-hidden font-sans shadow-[-24px_0_80px_rgba(10,18,28,0.45)] border-l border-navy/10 will-change-transform transform-gpu transition-transform ${
          open
            ? "translate-x-0 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            : "translate-x-full duration-350 ease-[cubic-bezier(0.32,0,0.2,1)]"
        }`}
      >
        {/* Subtle Court-Line & Ambient Coral/Gold Glow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-coral/20 blur-3xl transition-all duration-700 ease-out ${
            open ? "opacity-100 scale-100" : "opacity-0 scale-75"
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#F9C433]/20 blur-3xl transition-all duration-700 ease-out ${
            open ? "opacity-100 scale-100" : "opacity-0 scale-75"
          }`}
        />

        {/* 1. Top Header: Brand Logo + Close Button, plus Search Pill */}
        <div
          style={{ transitionDelay: open ? "80ms" : "0ms" }}
          className={`relative z-10 space-y-3.5 transition-all ${
            open
              ? "opacity-100 translate-y-0 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
              : "opacity-0 -translate-y-2 duration-200 ease-in"
          }`}
        >
          <div className="flex items-center justify-between">
            <div onClick={onClose}>
              <GelavuLogo variant="light" size="md" href="/" />
            </div>

            <button
              type="button"
              onClick={onClose}
              tabIndex={open ? 0 : -1}
              aria-label="Close navigation menu"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-navy/10 bg-white/90 text-navy shadow-[0_2px_10px_rgba(20,33,45,0.06)] hover:text-coral hover:border-coral/35 hover:bg-white active:scale-90 transition-all duration-200 cursor-pointer"
            >
              <X
                className={`h-5 w-5 stroke-[2.25] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  open ? "rotate-0" : "rotate-90"
                }`}
              />
            </button>
          </div>

          <form onSubmit={submit} role="search" className="relative group">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/45 group-focus-within:text-coral transition-colors duration-200"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search tournaments"
              placeholder="Search tournaments, venues..."
              tabIndex={open ? 0 : -1}
              className="h-10 sm:h-11 w-full rounded-full border border-navy/10 bg-white/90 pl-11 pr-4 text-sm font-medium text-navy shadow-[0_2px_10px_rgba(20,33,45,0.05)] outline-none placeholder:text-navy/45 focus:border-coral focus:bg-white focus:ring-2 focus:ring-coral/15 transition-all duration-200"
            />
          </form>
        </div>

        {/* 2. Main Navigation Links */}
        <div className="relative z-10 my-auto py-3 space-y-3">
          <div
            style={{ transitionDelay: open ? "100ms" : "0ms" }}
            className={`flex items-center justify-between px-1 transition-all ${
              open
                ? "opacity-100 translate-y-0 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                : "opacity-0 translate-y-2 duration-200 ease-in"
            }`}
          >
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-navy/55">
              <span className="h-2 w-2 rounded-full bg-coral shadow-[0_0_8px_rgba(255,104,91,0.65)]" />
              Explore Gelavu
            </span>
            <span className="text-[10px] font-semibold text-navy/45">
              Bengaluru Circuit
            </span>
          </div>

          <nav aria-label="Mobile Navigation" className="space-y-2">
            {items.map(({ label, href }, idx) => {
              const active = isActive(href);
              return (
                <div
                  key={label}
                  style={{
                    transitionDelay: open ? `${110 + idx * 45}ms` : `${(items.length - 1 - idx) * 20}ms`,
                  }}
                  className={`transition-all ${
                    open
                      ? "opacity-100 translate-x-0 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      : "opacity-0 translate-x-6 duration-200 ease-in"
                  }`}
                >
                  <Link
                    href={href}
                    onClick={onClose}
                    tabIndex={open ? 0 : -1}
                    aria-current={active ? "page" : undefined}
                    className={`group flex items-center justify-between rounded-2xl px-4 py-2.5 sm:py-3 transition-all duration-200 active:scale-[0.98] ${
                      active
                        ? "bg-coral text-white shadow-[0_12px_28px_rgba(255,104,91,0.32)]"
                        : "bg-white/80 border border-navy/[0.06] text-navy shadow-[0_2px_10px_rgba(20,33,45,0.04)] hover:bg-white hover:border-coral/35 hover:shadow-[0_8px_22px_rgba(20,33,45,0.07)]"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`font-mono text-[11px] font-bold tracking-widest transition-colors duration-200 ${
                          active ? "text-white/85" : "text-coral"
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <span className="text-base sm:text-lg font-extrabold tracking-tight">
                        {label}
                      </span>
                    </div>

                    <div
                      className={`grid h-8 w-8 place-items-center rounded-full transition-all duration-200 ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-navy/[0.04] text-navy/45 group-hover:bg-coral/12 group-hover:text-coral"
                      }`}
                    >
                      {active ? (
                        <ShuttlecockIcon className="h-4 w-4 rotate-12" />
                      ) : (
                        <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      )}
                    </div>
                  </Link>
                </div>
              );
            })}
          </nav>

          {/* User Account Sub-links */}
          {user && (
            <div
              style={{ transitionDelay: open ? "310ms" : "0ms" }}
              className={`pt-3 border-t border-navy/10 grid grid-cols-2 gap-2 transition-all ${
                open
                  ? "opacity-100 translate-y-0 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  : "opacity-0 translate-y-3 duration-200 ease-in"
              }`}
            >
              <Link
                href="/profile"
                onClick={onClose}
                tabIndex={open ? 0 : -1}
                className="flex items-center gap-2 rounded-xl border border-navy/[0.07] bg-white/80 px-3 py-2 text-xs sm:text-sm font-bold text-navy hover:bg-white hover:border-coral/30 active:scale-[0.97] transition-all"
              >
                <User className="h-3.5 w-3.5 text-coral" />
                <span>Profile</span>
              </Link>
              <Link
                href="/my-games"
                onClick={onClose}
                tabIndex={open ? 0 : -1}
                className="flex items-center gap-2 rounded-xl border border-navy/[0.07] bg-white/80 px-3 py-2 text-xs sm:text-sm font-bold text-navy hover:bg-white hover:border-coral/30 active:scale-[0.97] transition-all"
              >
                <CalendarDays className="h-3.5 w-3.5 text-coral" />
                <span>Bookmarks</span>
              </Link>
              <Link
                href="/host"
                onClick={onClose}
                tabIndex={open ? 0 : -1}
                className="flex items-center gap-2 rounded-xl border border-navy/[0.07] bg-white/80 px-3 py-2 text-xs sm:text-sm font-bold text-navy hover:bg-white hover:border-coral/30 active:scale-[0.97] transition-all"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-coral" />
                <span>Dashboard</span>
              </Link>
              <button
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="flex items-center gap-2 rounded-xl border border-navy/[0.07] bg-white/80 px-3 py-2 text-xs sm:text-sm font-bold text-navy/80 hover:text-coral hover:bg-coral/10 hover:border-coral/30 active:scale-[0.97] transition-all cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 text-navy/55" />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>

        {/* 3. Bottom Auth Actions */}
        <div
          style={{ transitionDelay: open ? "280ms" : "0ms" }}
          className={`relative z-10 space-y-2.5 pt-3 border-t border-navy/10 transition-all ${
            open
              ? "opacity-100 translate-y-0 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
              : "opacity-0 translate-y-4 duration-200 ease-in"
          }`}
        >
          {!user ? (
            <div className="space-y-2">
              <button
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  onClose();
                  onJoin("join");
                }}
                className="h-11 w-full rounded-full bg-coral hover:bg-[#FF5445] active:scale-[0.97] text-white font-extrabold text-sm tracking-wide transition-all duration-200 shadow-[0_10px_28px_rgba(255,104,91,0.35)] cursor-pointer"
              >
                Get Started
              </button>
              <button
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  onClose();
                  onJoin("login");
                }}
                className="flex items-center justify-center h-10 w-full rounded-full border border-navy/12 bg-white/85 hover:bg-white hover:border-navy/25 active:scale-[0.98] text-xs font-bold text-navy transition-all duration-200 cursor-pointer"
              >
                Log In
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 rounded-2xl bg-white/85 border border-navy/10 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="grid h-8 w-8 place-items-center rounded-full bg-coral text-white font-extrabold text-xs">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
                <span className="text-sm font-bold text-navy truncate max-w-[160px]">
                  {user.name}
                </span>
              </div>
              <span className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[10px] text-emerald-700 font-semibold">
                Active
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
