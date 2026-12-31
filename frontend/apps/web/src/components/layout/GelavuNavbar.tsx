"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { GelavuWordmarkSvg } from "@/components/common/GelavuLogo";
import { JoinModal } from "@/components/common/JoinModal";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { UserMenu } from "@/components/layout/UserMenu";
import { useAuth } from "@/hooks/useAuth";
import "@/features/home/gelavuLanding.css";

const NAV_LINKS = [
  { label: "Tournaments", href: "/tournaments" },
  { label: "For Hosts", href: "/for-hosts" },
  { label: "Locker Room", href: "/locker-room" },
  { label: "How It Works", href: "/how-it-works" },
];

export function GelavuNavbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  useEffect(() => {
    const t = window.setTimeout(() => setMenuOpen(false), 0);
    return () => window.clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.style.overflow = menuOpen ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menuOpen) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const navOn = !isHome || scrolled;

  return (
    <>
      <header className={`nh-nav${navOn ? " is-on" : ""}`}>
        <div className="nh-container nh-nav-inner">
          <Link href="/" className="nh-brand" aria-label="Gelavu Home">
            <GelavuWordmarkSvg letterColor="#FFFFFF" className="nh-brand-svg" />
          </Link>

          <nav className="nh-links" aria-label="Primary navigation">
            <div className="nh-link-row">
              {NAV_LINKS.map((item) => {
                const active =
                  item.href !== "/" && pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    style={active ? { color: "#ffc300" } : undefined}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>

            {user ? (
              <div className="flex items-center gap-3">
                <Link href={user.active_mode === "HOST" ? "/host" : "/locker-room"} className="nh-cta">
                  {user.active_mode === "HOST" ? "Host Studio" : "Locker Room"}
                </Link>
                <NotificationBell />
                <UserMenu
                  name={user.name}
                  role={user.active_mode === "HOST" ? "HOST" : "PLAYER"}
                  avatarUrl={user.avatarUrl || undefined}
                  onLogout={logout}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setJoinOpen(true)}
                className="nh-cta"
              >
                Get Started
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2 lg:hidden">
            {user && <NotificationBell />}
            <button
              type="button"
              className={`nh-burger${menuOpen ? " is-open" : ""}`}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span data-bar="1" />
              <span data-bar="2" />
            </button>
          </div>
        </div>
      </header>

      <div className="nh-menu" hidden={!menuOpen}>
        <nav className="nh-menu-links" aria-label="Mobile navigation">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          {user && (
            <Link href="/profile" onClick={() => setMenuOpen(false)}>
              Profile
            </Link>
          )}
        </nav>

        {user ? (
          <Link
            href={user.active_mode === "HOST" ? "/host" : "/locker-room"}
            className="nh-menu-cta"
            onClick={() => setMenuOpen(false)}
          >
            {user.active_mode === "HOST" ? "Host Studio" : "Locker Room"}
            <ArrowRight size={18} />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setJoinOpen(true);
            }}
            className="nh-menu-cta"
          >
            Get Started
            <ArrowRight size={18} />
          </button>
        )}
      </div>

      <JoinModal
        isOpen={joinOpen}
        onClose={() => setJoinOpen(false)}
        defaultRole="player"
      />
    </>
  );
}
