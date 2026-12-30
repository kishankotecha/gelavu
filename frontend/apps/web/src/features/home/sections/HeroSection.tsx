import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface HeroSectionProps {
  onOpenJoin: (role: "player" | "host") => void;
}

const HERO_STATS = [
  { value: "100%", label: "UPI Escrow Safe" },
  { value: "0", label: "App Installs Needed" },
  { value: "24/7", label: "Live Court Sync" },
  { value: "AI", label: "Voice Umpire" },
];

export function HeroSection({ onOpenJoin }: HeroSectionProps) {
  return (
    <section
      className="nh-hero relative flex min-h-screen flex-col justify-end overflow-hidden pt-[120px] pb-10 max-[1079px]:justify-center max-[1079px]:py-[140px] max-[1079px]:pb-[72px] max-[699px]:pt-24 max-[699px]:pb-12"
      data-morph="0"
    >
      <div className="nh-container w-full">
        <h1>
          <span className="nh-silver" data-hero-line="">
            Own Every
          </span>
          <span className="nh-hero-line2" data-hero-line="">
            Tournament.
          </span>
        </h1>

        <div className="mt-[clamp(28px,5vh,56px)] flex flex-wrap items-end justify-between gap-10">
          <div className="flex max-w-[460px] flex-col gap-7" data-hero-sub="">
            <p className="nh-lede m-0">
              India&apos;s #1 multi-sport tournament app for Badminton, Pickleball, Padel, Table
              Tennis, Tennis, Squash, Box Cricket, Futsal, 3x3 Basketball &amp; Volleyball. Online
              registration, court-QR live scoring, and UPI escrow payouts.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/tournaments" className="nh-btn nh-btn-primary">
                Explore Tournaments
                <ArrowRight size={16} />
              </Link>
              <button
                type="button"
                onClick={() => onOpenJoin("host")}
                className="nh-btn nh-btn-ghost"
              >
                Host a Tournament
              </button>
            </div>
          </div>

          <div className="nh-stats">
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="nh-stat">
                <div className="v nh-silver">{stat.value}</div>
                <div className="l">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
