"use client";

import React, { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Mail, Trophy, Check } from "lucide-react";
import { GelavuWordmarkSvg } from "@/components/common/GelavuLogo";

/* ========================================================================== */
/* CRISP CUSTOM SPORTS ICONS (PROPORTIONAL & ATHLETIC)                        */
/* ========================================================================== */

function BadmintonIcon({ className = "h-4 w-4" }: { className?: string }) {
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
      <ellipse cx="14.5" cy="7.5" rx="5.5" ry="5" transform="rotate(35 14.5 7.5)" />
      <line x1="12" y1="4.5" x2="17" y2="10.5" strokeWidth="1" strokeOpacity="0.6" />
      <line x1="16.5" y1="4.5" x2="12.5" y2="10.5" strokeWidth="1" strokeOpacity="0.6" />
      <line x1="11" y1="11.5" x2="4.5" y2="19.5" />
      <line x1="3.5" y1="20.5" x2="5.5" y2="18.5" strokeWidth="2.5" />
      <circle cx="18" cy="18" r="2" fill="currentColor" />
      <path d="M18 16 L21 13 M16.5 17.5 L13.5 20.5" strokeWidth="1.5" />
    </svg>
  );
}

function TennisBallIcon({ className = "h-4 w-4" }: { className?: string }) {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 5.6a9 9 0 0 1 0 12.8" />
      <path d="M18.4 5.6a9 9 0 0 0 0 12.8" />
    </svg>
  );
}

function FootballIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <polygon
        points="12 8 14.8 10 13.7 13.2 10.3 13.2 9.2 10"
        fill="currentColor"
        fillOpacity="0.3"
      />
      <line x1="12" y1="8" x2="12" y2="3.1" />
      <line x1="14.8" y1="10" x2="20.2" y2="8.8" />
      <line x1="13.7" y1="13.2" x2="17.6" y2="18.2" />
      <line x1="10.3" y1="13.2" x2="6.4" y2="18.2" />
      <line x1="9.2" y1="10" x2="3.8" y2="8.8" />
    </svg>
  );
}

function BasketballIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="12" y1="3" x2="12" y2="21" />
      <path d="M5.6 5.6c4.2 4.2 4.2 8.6 0 12.8" />
      <path d="M18.4 5.6c-4.2 4.2-4.2 8.6 0 12.8" />
    </svg>
  );
}

function CricketIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 17l10-10a2 2 0 0 1 2.8 2.8L9.8 19.8l-2.8-2.8z" fill="currentColor" fillOpacity="0.2" />
      <line x1="17" y1="7" x2="21" y2="3" strokeWidth="2.4" />
      <circle cx="5" cy="6" r="2.5" fill="currentColor" />
    </svg>
  );
}

function CrossedRacquetsBadge({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="#FF685B"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Racquet 1 */}
      <ellipse cx="7.5" cy="7.5" rx="4" ry="4" transform="rotate(-45 7.5 7.5)" />
      <line x1="10.5" y1="10.5" x2="20.5" y2="20.5" strokeWidth="2.4" />
      {/* Racquet 2 */}
      <ellipse cx="16.5" cy="7.5" rx="4" ry="4" transform="rotate(45 16.5 7.5)" />
      <line x1="13.5" y1="10.5" x2="3.5" y2="20.5" strokeWidth="2.4" />
      {/* Sparkle accents */}
      <circle cx="12" cy="3.5" r="1" fill="#FF685B" />
      <circle cx="20.5" cy="12" r="0.8" fill="#FF685B" />
      <circle cx="3.5" cy="12" r="0.8" fill="#FF685B" />
    </svg>
  );
}

export function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  if (pathname === "/") return null;

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) return;
    setSubscribed(true);
    setTimeout(() => {
      setEmail("");
    }, 2500);
  };

  return (
    <footer className="relative w-full bg-[#06070a] text-[#eef0f3] font-sans overflow-hidden border-t border-white/10">
      
      {/* ============================================================== */}
      {/* AMBIENT BACKGROUND GLOW                                         */}
      {/* ============================================================== */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
        <div className="absolute -top-32 -left-20 w-[520px] h-[520px] rounded-full bg-[#192b88]/20 blur-[140px]" />
      </div>

      {/* ============================================================== */}
      {/* SPACIOUS WIDE CONTAINER (Generous Max-Width & Breathing Room)   */}
      {/* ============================================================== */}
      <div className="relative z-10 w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-14 xl:px-16 pointer-events-auto">

        {/* ============================================================ */}
        {/* 1. TOP SPORTS STRIP ALIGNED TO 5-COLUMN BLUEPRINT GRID       */}
        {/* ============================================================ */}
        <div>
          
          {/* Mobile Non-Scrolling Responsive Sports Grid */}
          <div className="py-3 lg:hidden space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-[#ffc300]">
                ONE ARENA · EVERY SPORT
              </span>
              <Link
                href="/tournaments?sport=badminton"
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00] px-3 py-1 text-xs font-black text-[#06070a] transition-all shadow-xs"
              >
                <BadmintonIcon className="h-3.5 w-3.5 text-[#06070a]" />
                <span>Badminton</span>
                <span className="rounded-full bg-[#06070a] text-[#6dff9c] text-[9px] font-black px-1.5 py-0.5 tracking-wider">
                  LIVE
                </span>
              </Link>
            </div>

            {/* Upcoming sports in a clean 2x2 grid on small screens, 4 across on tablet */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
              <Link
                href="/tournaments?sport=tennis"
                className="inline-flex items-center justify-between rounded-full border border-white/12 bg-[#0d1016] hover:border-[#ffc300]/50 px-3 py-1.5 text-xs font-medium text-[#c7dad9] transition-all"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <TennisBallIcon className="h-3.5 w-3.5 text-[#c7dad9] shrink-0" />
                  <span className="truncate">Tennis</span>
                </div>
                <span className="text-[9px] font-bold text-[#6dff9c] shrink-0">LIVE</span>
              </Link>
              <Link
                href="/tournaments?sport=football"
                className="inline-flex items-center justify-between rounded-full border border-white/12 bg-[#0d1016] hover:border-[#ffc300]/50 px-3 py-1.5 text-xs font-medium text-[#c7dad9] transition-all"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <FootballIcon className="h-3.5 w-3.5 text-[#c7dad9] shrink-0" />
                  <span className="truncate">Futsal</span>
                </div>
                <span className="text-[9px] font-bold text-[#6dff9c] shrink-0">LIVE</span>
              </Link>
              <Link
                href="/tournaments?sport=basketball"
                className="inline-flex items-center justify-between rounded-full border border-white/12 bg-[#0d1016] hover:border-[#ffc300]/50 px-3 py-1.5 text-xs font-medium text-[#c7dad9] transition-all"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <BasketballIcon className="h-3.5 w-3.5 text-[#c7dad9] shrink-0" />
                  <span className="truncate">Basketball</span>
                </div>
                <span className="text-[9px] font-bold text-[#6dff9c] shrink-0">LIVE</span>
              </Link>
              <Link
                href="/tournaments?sport=cricket"
                className="inline-flex items-center justify-between rounded-full border border-white/12 bg-[#0d1016] hover:border-[#ffc300]/50 px-3 py-1.5 text-xs font-medium text-[#c7dad9] transition-all"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <CricketIcon className="h-3.5 w-3.5 text-[#c7dad9] shrink-0" />
                  <span className="truncate">Box Cricket</span>
                </div>
                <span className="text-[9px] font-bold text-[#6dff9c] shrink-0">LIVE</span>
              </Link>
            </div>
          </div>

          {/* Desktop 5-column continuous blueprint grid */}
          <div className="hidden lg:grid lg:grid-cols-[1.6fr_1fr_1.1fr_1fr_1.5fr] items-center">
            {/* Col 1 Header */}
            <div className="py-2.5 pr-6 lg:pr-10">
              <span className="text-xs sm:text-sm font-black uppercase tracking-widest text-[#ffc300]">
                ONE ARENA · EVERY SPORT
              </span>
            </div>

            {/* Col 2 Pill: Badminton (LIVE) */}
            <div className="py-2.5 px-4 sm:px-6 lg:px-8">
              <Link
                href="/tournaments?sport=badminton"
                className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00] hover:brightness-110 px-4 py-1.5 text-sm font-black text-[#06070a] transition-all shadow-xs"
              >
                <BadmintonIcon className="h-4 w-4 text-[#06070a]" />
                <span>Badminton</span>
                <span className="rounded-full bg-[#06070a] text-[#6dff9c] text-[10px] font-black px-2 py-0.5 tracking-wider">
                  LIVE
                </span>
              </Link>
            </div>

            {/* Col 3 Pills: Tennis & Futsal */}
            <div className="py-2.5 px-4 sm:px-6 lg:px-8 flex items-center gap-2.5">
              <Link
                href="/tournaments?sport=tennis"
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#0d1016] hover:border-[#ffc300]/50 px-3 py-1.5 text-sm font-medium text-[#c7dad9] hover:text-white transition-all"
              >
                <TennisBallIcon className="h-4 w-4 text-[#c7dad9]" />
                <span>Tennis</span>
                <span className="text-[10px] font-bold text-[#6dff9c]">LIVE</span>
              </Link>
              <Link
                href="/tournaments?sport=football"
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#0d1016] hover:border-[#ffc300]/50 px-3 py-1.5 text-sm font-medium text-[#c7dad9] hover:text-white transition-all"
              >
                <FootballIcon className="h-4 w-4 text-[#c7dad9]" />
                <span>Futsal</span>
                <span className="text-[10px] font-bold text-[#6dff9c]">LIVE</span>
              </Link>
            </div>

            {/* Col 4 Pill: Basketball */}
            <div className="py-2.5 px-4 sm:px-6 lg:px-8">
              <Link
                href="/tournaments?sport=basketball"
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#0d1016] hover:border-[#ffc300]/50 px-3.5 py-1.5 text-sm font-medium text-[#c7dad9] hover:text-white transition-all"
              >
                <BasketballIcon className="h-4 w-4 text-[#c7dad9]" />
                <span>Basketball</span>
                <span className="text-[10px] font-bold text-[#6dff9c]">LIVE</span>
              </Link>
            </div>

            {/* Col 5 Pill: Cricket */}
            <div className="py-2.5 pl-4 sm:pl-6 lg:pl-10">
              <Link
                href="/tournaments?sport=cricket"
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#0d1016] hover:border-[#ffc300]/50 px-3.5 py-1.5 text-sm font-medium text-[#c7dad9] hover:text-white transition-all"
              >
                <CricketIcon className="h-4 w-4 text-[#c7dad9]" />
                <span>Cricket</span>
                <span className="text-[10px] font-bold text-[#6dff9c]">LIVE</span>
              </Link>
            </div>
          </div>

        </div>

        {/* ============================================================ */}
        {/* 2. MAIN 5-COLUMN ARCHITECTURAL BLUEPRINT GRID                */}
        {/* Mobile: 2-column balanced pairs with tight comfortable gaps  */}
        {/* Desktop: Generous 5-column wide architectural spread         */}
        {/* ============================================================ */}
        <div className="grid grid-cols-2 lg:grid-cols-[1.6fr_1fr_1.1fr_1fr_1.5fr] gap-x-4 sm:gap-x-8 lg:gap-x-0 gap-y-4 sm:gap-y-6 lg:gap-y-0 pt-1 lg:pt-0">
          
          {/* ---------------------------------------------------------- */}
          {/* Col 1: Brand & Social (Full-width on mobile row 1)         */}
          {/* ---------------------------------------------------------- */}
          <div className="col-span-2 lg:col-span-1 pt-2 lg:pt-5 pb-1 lg:pb-3 lg:pr-10 space-y-2.5">
            <p className="text-sm sm:text-base text-white/90 leading-snug sm:leading-relaxed max-w-sm font-normal">
              Where every rally counts. Find the court, win the bracket, get your name on the wall.
            </p>

            {/* Signature Accent Bar */}
            <div className="h-1 w-10 rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00]" />

            {/* Social Link - Dedicated Instagram Community Pill */}
            <div className="flex items-center pt-0.5">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Follow Gelavu on Instagram"
                className="group inline-flex items-center gap-2 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 hover:border-[#ffc300]/50 px-3.5 py-1.5 text-xs font-medium text-white/80 hover:text-white transition-all shadow-xs"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5 text-[#ffc300] group-hover:scale-110 transition-transform shrink-0"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                </svg>
                <span>Follow @gelavu</span>
                <span className="text-white/70 group-hover:text-[#ffc300] text-[11px] transition-colors">↗</span>
              </a>
            </div>
          </div>

          {/* ---------------------------------------------------------- */}
          {/* Col 2: PLAY (Mobile Row 2 - Left)                          */}
          {/* ---------------------------------------------------------- */}
          <div className="col-span-1 pt-1 lg:pt-5 pb-1 lg:pb-3 lg:px-6 xl:px-8 space-y-2">
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-black uppercase tracking-wider text-white hover:text-[#ffc300] transition-colors"
            >
              <span>PLAY</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#ffc300]" />
            </Link>
            <div className="space-y-1 sm:space-y-2 pt-0.5 text-xs sm:text-[15px]">
              <div><Link href="/tournaments" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">Find tournaments</Link></div>
              <div><Link href="/locker-room" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">The Locker Room</Link></div>
              <div><Link href="/leaderboard" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">Rankings</Link></div>
              <div><Link href="/profile" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">Player profiles</Link></div>
            </div>
          </div>

          {/* ---------------------------------------------------------- */}
          {/* Col 3: HOST (Mobile Row 2 - Right)                         */}
          {/* ---------------------------------------------------------- */}
          <div className="col-span-1 pt-1 lg:pt-5 pb-1 lg:pb-3 lg:px-6 xl:px-8 space-y-2">
            <Link
              href="/host"
              className="inline-flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-black uppercase tracking-wider text-white hover:text-[#ffc300] transition-colors"
            >
              <span>HOST</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#ffc300]" />
            </Link>
            <div className="space-y-1 sm:space-y-2 pt-0.5 text-xs sm:text-[15px]">
              <div><Link href="/host/tournaments/new" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">Host a tournament</Link></div>
              <div><Link href="/umpire" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">Court QR for umpires</Link></div>
              <div><Link href="/host/verify" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">Verify your venue</Link></div>
              <div><Link href="/host/verify" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">Transparent pricing</Link></div>
            </div>
          </div>

          {/* ---------------------------------------------------------- */}
          {/* Col 4: GELAVU                                              */}
          {/* Mobile: 2-column links row (col-span-2)                    */}
          {/* Desktop: Standard Column 4 (lg:col-span-1)                 */}
          {/* ---------------------------------------------------------- */}
          <div className="col-span-2 lg:col-span-1 pt-1 lg:pt-5 pb-1 lg:pb-3 lg:px-6 xl:px-8 space-y-2">
            <Link
              href="/#how"
              className="inline-flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-black uppercase tracking-wider text-white hover:text-[#ffc300] transition-colors"
            >
              <span>GELAVU</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#ffc300]" />
            </Link>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-x-4 gap-y-1 sm:gap-y-2 pt-0.5 text-xs sm:text-[15px]">
              <div><Link href="/#how" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">About</Link></div>
              <div><Link href="/winners" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">Champions</Link></div>
              <div><Link href="/#contact" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">Help & support</Link></div>
              <div><Link href="/#fairplay" className="text-white/80 hover:text-white transition-colors block py-0.5 font-medium">Fair play code</Link></div>
            </div>
          </div>

          {/* ---------------------------------------------------------- */}
          {/* Col 5: STAY IN THE GAME                                    */}
          {/* Mobile: Full-width spacious newsletter strip (col-span-2)  */}
          {/* Desktop: Standard Column 5 (lg:col-span-1)                 */}
          {/* ---------------------------------------------------------- */}
          <div className="col-span-2 lg:col-span-1 pt-2 lg:pt-5 pb-1 lg:pb-3 lg:pl-10 space-y-2">
            <div className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-black uppercase tracking-wider text-white">
              <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#ffc300] shrink-0" />
              <span>STAY IN THE GAME</span>
            </div>
            <p className="text-xs sm:text-sm text-white/80 leading-snug sm:leading-relaxed font-normal max-w-md">
              New tournaments, draws and winners near you.
            </p>

            {/* Newsletter Subscription Input - Full Width & Comfortable on Mobile */}
            <form onSubmit={handleSubscribe} className="pt-0.5 max-w-md lg:max-w-none">
              {subscribed ? (
                <div className="flex items-center gap-2 p-2.5 rounded-full bg-[#6dff9c]/10 border border-[#6dff9c]/40 text-xs sm:text-sm text-[#6dff9c] font-bold">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>You&apos;re in! Check your inbox soon.</span>
                </div>
              ) : (
                <div className="relative flex items-center rounded-full border border-white/15 bg-[#0d1016] pl-3.5 sm:pl-4 pr-1 sm:pr-1.5 py-1 sm:py-1.5 focus-within:border-[#ffc300]/80 transition-all shadow-inner">
                  <Mail className="h-4 w-4 text-white/70 shrink-0 mr-2 sm:mr-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    aria-label="Your email"
                    className="w-full bg-transparent text-xs sm:text-sm text-white placeholder:text-white/70 outline-none pr-2 font-normal min-w-0"
                  />
                  <button
                    type="submit"
                    aria-label="Subscribe"
                    className="flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 shrink-0 rounded-full bg-gradient-to-r from-[#ffc300] to-[#ff9f00] hover:brightness-110 active:scale-95 text-[#06070a] font-black text-xs transition cursor-pointer shadow-md"
                  >
                    <span>Join</span>
                    <ArrowRight className="h-3.5 w-3.5 stroke-[2.8]" />
                  </button>
                </div>
              )}
            </form>
          </div>

        </div>

        {/* ============================================================ */}
        {/* 3. SLEEK WATERMARK LOGO                                      */}
        {/* Compact, modern footprint proportionate to layout            */}
        {/* ============================================================ */}
        <div className="relative pt-2 sm:pt-3 lg:pt-3 select-none pointer-events-none overflow-visible">
          
          {/* Atmospheric Ambient Glow Overlay */}
          <div className="absolute left-[24%] top-1/2 -translate-x-1/2 -translate-y-1/2 w-[440px] h-[180px] rounded-full bg-white/[0.04] blur-[80px] pointer-events-none" />

          {/* Authentic GELAVU Brand Logo Vector with Winged Trophy Emblem */}
          <div className="relative z-0 w-full flex items-center justify-center translate-y-0 sm:translate-y-1">
            <GelavuWordmarkSvg
              letterColor="#FFFFFF"
              className="w-[45%] sm:w-[52%] lg:w-[58%] max-w-[500px] h-auto max-h-[45px] sm:max-h-[80px] lg:max-h-[125px] overflow-visible"
            />
          </div>
        </div>

        {/* ============================================================ */}
        {/* 4. BOTTOM LEGAL & LOVE STRIP                                 */}
        {/* ============================================================ */}
        <div className="relative z-10 pt-2 sm:pt-3 pb-3 sm:pb-4 flex flex-col md:flex-row items-center justify-between gap-2.5 sm:gap-4 text-xs sm:text-sm text-white/70 font-normal text-center md:text-left">
          <div suppressHydrationWarning>
            © {new Date().getFullYear()} Gelavu Sports Technologies. All rights reserved.
          </div>

          <div className="flex items-center justify-center gap-6 sm:gap-8">
            <Link href="/#terms" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/#terms" className="hover:text-white transition-colors">Terms</Link>
            <Link href="/#terms" className="hover:text-white transition-colors">Refund policy</Link>
          </div>

          <div className="flex items-center justify-center gap-2 font-semibold text-white/90">
            <CrossedRacquetsBadge className="h-4 w-4" />
            <span>Built for the love of the game.</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
