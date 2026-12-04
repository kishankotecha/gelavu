"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

const MARQUEE_ITEMS = [
  "LIVE COURT SCORING",
  "THE LOCKER ROOM — COMMUNITY YOU EARN",
  "ENTRY FEES HELD UNTIL YOUR EVENT ENDS",
  "CITY CIRCUIT RANKINGS",
  "ONE-TAP BRACKETS FOR HOSTS",
  "BADMINTON TOURNAMENTS IN BENGALURU",
  "KEEP 100% OF ENTRY FEES",
  "PARTNER POOL FOR DOUBLES",
];

function formatCountdown(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export function CourtHero() {
  const [secondsLeft, setSecondsLeft] = useState(45 * 3600 + 20 * 60 + 19);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative w-full lg:min-h-[680px] xl:min-h-[760px] lg:h-[min(calc(100svh-56px),calc(64vw+60px))] flex flex-col justify-between bg-[#050B14] text-white overflow-hidden"
    >
      {/* =================================================================== */}
      {/* MOBILE & TABLET (< lg): Fluid 4:5 Stage — Zero Cropping, Smooth Scale */}
      {/* =================================================================== */}
      <div className="relative block lg:hidden w-full bg-[#050B14] overflow-hidden">
        {/* Natural 4:5 portrait image — never shifts, never crops at any width below 1024px */}
        <img
          src="/home/Hero%20banner-mobile.png"
          alt="Illuminated badminton shuttlecock lamp casting a warm spotlight onto a miniature badminton court"
          fetchPriority="high"
          className="block w-full h-auto select-none pointer-events-none"
        />

        {/* Soft middle-band scrim inside the spotlight beam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_54%,rgba(5,11,20,0.68)_0%,rgba(5,11,20,0.32)_46%,transparent_72%)]"
        />

        {/* Fluidly Scaled Copy Locked Inside the Bulb-to-Court Spotlight Gap */}
        <div className="absolute inset-x-0 top-[40%] bottom-[24%] z-10 flex flex-col items-center justify-center px-5 text-center">
          <div className="w-full max-w-[min(86vw,520px)]">
            <p className="text-[clamp(9px,2vw,13px)] font-bold uppercase tracking-[0.2em] text-coral mb-[clamp(4px,1.2vw,12px)] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              Bengaluru Badminton Circuit
            </p>

            <h1 className="font-rogenz font-normal uppercase text-[clamp(30px,7.5vw,64px)] tracking-[-0.02em] leading-[0.88] text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.85)]">
              Win The <span className="text-coral">Room.</span>
            </h1>

            <p className="mt-[clamp(6px,1.6vw,14px)] mx-auto text-[clamp(11.5px,2.5vw,17px)] text-white/95 leading-snug max-w-[36ch] drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
              Badminton tournaments in Bengaluru, every weekend, with live court
              scoring, city rankings and one-tap brackets.
            </p>

            <div className="mt-[clamp(6px,1.6vw,14px)] flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <Link
                href="/tournaments"
                className="inline-flex items-center justify-center rounded-full bg-coral hover:bg-[#FF8277] active:scale-[0.98] text-navy font-extrabold text-[clamp(10.5px,2vw,13.5px)] px-[clamp(12px,2.8vw,22px)] py-[clamp(5px,1.1vw,9px)] shadow-[0_8px_28px_rgba(255,104,91,0.4)] transition-all duration-200"
              >
                Claim a slot
              </Link>
              <Link
                href="/live/t-city-league"
                className="inline-flex items-center justify-center rounded-full border border-white/30 bg-[#050B14]/45 hover:bg-white/15 backdrop-blur-md text-white font-semibold text-[clamp(10.5px,2vw,13.5px)] px-[clamp(12px,2.8vw,22px)] py-[clamp(5px,1.1vw,9px)] transition-all duration-200"
              >
                Live scores
              </Link>
            </div>

            <p className="mt-[clamp(6px,1.5vw,14px)] text-[clamp(10.5px,2vw,14px)] text-cream/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              Organiser?{" "}
              <Link
                href="/for-hosts"
                className="font-semibold text-white underline underline-offset-4 decoration-white/70 hover:text-coral transition-colors"
              >
                Host a tournament
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* DESKTOP (lg+): Full-Width Left Stepped Staircase + Right Lamp Stage */}
      {/* =================================================================== */}
      <div className="relative hidden lg:flex flex-1 w-full items-center overflow-hidden">
        <img
          src="/home/Hero%20banner.png"
          alt="Illuminated badminton shuttlecock lamp casting a warm spotlight onto a miniature badminton court"
          fetchPriority="high"
          style={{
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, black 22%, black 100%)",
            maskImage:
              "linear-gradient(to right, transparent 0%, black 22%, black 100%)",
          }}
          className="absolute inset-0 h-full w-full object-cover object-[72%_center] scale-[1.06] select-none pointer-events-none"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[12%] top-[18%] h-72 w-72 rounded-full bg-[#F9C433]/10 blur-3xl animate-[pulse_5s_ease-in-out_infinite]"
        />

        <div className="relative z-10 w-full px-10 xl:px-20 py-10 xl:py-16">
          <div className="max-w-[640px] xl:max-w-[720px] text-left">
            <p
              style={{ animationDelay: "40ms" }}
              className="animate-[fade-up_0.6s_ease-out_both] text-[12px] xl:text-[13px] font-bold uppercase tracking-[0.2em] text-coral mb-4 xl:mb-5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
            >
              Bengaluru Badminton Circuit
            </p>

            <h1
              id="hero-heading"
              style={{ animationDelay: "120ms" }}
              className="animate-[fade-up_0.7s_ease-out_both] font-rogenz font-normal uppercase text-[76px] xl:text-[116px] tracking-[-0.02em] leading-[0.86] text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.85)]"
            >
              <span className="block">Win</span>
              <span className="block pl-14 xl:pl-28">The</span>
              <span className="block pl-28 xl:pl-56 text-coral">Room.</span>
            </h1>

            <p
              style={{ animationDelay: "220ms" }}
              className="animate-[fade-up_0.7s_ease-out_both] mt-7 text-[18px] text-cream/90 leading-relaxed max-w-[40ch]"
            >
              Badminton tournaments in Bengaluru, every weekend, with live court
              scoring, city rankings and one-tap brackets.
            </p>

            <div
              style={{ animationDelay: "300ms" }}
              className="animate-[fade-up_0.7s_ease-out_both] mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Link
                href="/tournaments"
                className="inline-flex items-center justify-center rounded-full bg-coral hover:bg-[#FF8277] active:scale-[0.98] text-navy font-extrabold text-[15px] px-7 py-3.5 shadow-[0_8px_28px_rgba(255,104,91,0.4)] transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-coral focus-visible:outline-offset-2"
              >
                Claim a slot
              </Link>
              <Link
                href="/live/t-city-league"
                className="inline-flex items-center justify-center rounded-full border border-white/30 bg-[#050B14]/45 hover:bg-white/15 backdrop-blur-md text-white font-semibold text-[15px] px-7 py-3.5 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
              >
                Live scores
              </Link>
            </div>

            <p
              style={{ animationDelay: "360ms" }}
              className="animate-[fade-up_0.7s_ease-out_both] mt-6 text-[14px] text-cream/85"
            >
              Organiser?{" "}
              <Link
                href="/for-hosts"
                className="font-semibold text-white underline underline-offset-4 decoration-white/70 hover:text-coral hover:decoration-coral transition-colors"
              >
                Host a tournament
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Feature Preview Marquee Strip */}
      <div className="relative z-20 w-full bg-navy text-white py-3.5 sm:py-4 px-4 overflow-hidden select-none border-t border-white/10">
        <div className="flex w-max animate-marquee gap-8 sm:gap-12 whitespace-nowrap font-sans font-bold text-xs sm:text-[13px] tracking-[0.16em] uppercase text-cream/90">
          <div className="flex items-center gap-8 sm:gap-12">
            {MARQUEE_ITEMS.map((item) => (
              <span key={item} className="flex items-center gap-8 sm:gap-12">
                <span>{item}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-coral" aria-hidden="true" />
              </span>
            ))}
          </div>

          <div className="flex items-center gap-8 sm:gap-12" aria-hidden="true">
            {MARQUEE_ITEMS.map((item) => (
              <span key={`dup-${item}`} className="flex items-center gap-8 sm:gap-12">
                <span>{item}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-coral" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
