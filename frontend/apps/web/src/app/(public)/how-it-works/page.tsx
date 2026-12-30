import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  QrCode,
  ShieldCheck,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";

export const metadata: Metadata = {
  title: "How Gelavu Works | Multi-Sport Tournament Registration, QR Scoring & UPI Escrow",
  description:
    "See how Gelavu automates Badminton, Pickleball, Padel, Tennis, Table Tennis, Squash, Box Cricket, Futsal, 3x3 Basketball & Volleyball tournaments from registration to UPI escrow payout.",
  alternates: {
    canonical: "https://gelavu.com/how-it-works",
  },
};

const PLAYER_STEPS = [
  {
    step: "01",
    tag: "DISCOVER",
    title: "Find verified tournaments near you",
    body: "Filter by city, sport, skill division, and live slot availability. View venue pins on the interactive map before entering.",
    icon: Users,
  },
  {
    step: "02",
    tag: "ESCROW CHECKOUT",
    title: "Lock your slot in 10 seconds",
    body: "Pay via Razorpay UPI, cards, or split-pay with your doubles partner. Fees stay protected in escrow with automatic 100% refunds if cancelled.",
    icon: ShieldCheck,
  },
  {
    step: "03",
    tag: "PLAY & RISE",
    title: "Live court QR scores & city ELO",
    body: "Get instant court assignments, follow live point-by-point scores without installing any app, and climb official multi-sport rankings.",
    icon: Trophy,
  },
];

const HOST_FLOW = [
  {
    step: "01",
    title: "Activate Host Studio",
    body: "Pick Starter Pass (₹499), Monthly Pro (₹1,999), or Annual Ace (₹14,999) — one plan unlocks all 10 sports.",
    icon: Wallet,
  },
  {
    step: "02",
    title: "Launch Public Circuit or Private Room",
    body: "Public Circuit lists your event for online UPI player checkout. Private Room lets you manage invite-only rosters and offline cash.",
    icon: Users,
  },
  {
    step: "03",
    title: "Generate Brackets & Assign Courts",
    body: "Run live picker-wheel draws, Knockout, Pool + Playoff, or Swiss fixtures with smart rest-time scheduling.",
    icon: GitBranch,
  },
  {
    step: "04",
    title: "Score via Court QR & Settle Payouts",
    body: "Share a single court QR with umpires for live scoring, auto-generate winner cards, and receive 100% of entry fees via UTR.",
    icon: QrCode,
  },
];

const SPORTS_LIST = [
  "Badminton",
  "Pickleball",
  "Padel",
  "Table Tennis",
  "Tennis",
  "Squash",
  "Box Cricket 6v6",
  "Futsal / 5s",
  "3x3 Basketball",
  "Volleyball",
];

export default function HowItWorksPage() {
  return (
    <main className="min-h-screen bg-transparent px-4 py-16 sm:px-8 sm:py-24 text-[#eef0f3]">
      <div className="mx-auto max-w-6xl space-y-20">
        {/* Hero */}
        <header className="space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffc300]">
            How Gelavu Works
          </p>
          <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-white sm:text-6xl leading-[0.98]">
            One live loop from <span className="text-[#ffc300]">entry</span> to{" "}
            <span className="text-[#6dff9c]">champion.</span>
          </h1>
          <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-[#b4bac3]">
            Whether you are entering a weekend singles draw or hosting a 64-team turf cup,
            Gelavu automates registration, brackets, court-QR scoring, and Razorpay UPI escrow
            across 10 sports.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-2 rounded-full bg-[#ffc300] px-6 py-3 text-sm font-semibold text-[#06070a] transition hover:bg-white"
            >
              Explore Tournaments
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/host-activate"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-medium text-[#eef0f3] transition hover:border-white"
            >
              Activate Host Studio
            </Link>
          </div>
        </header>

        {/* For Players */}
        <section className="space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffc300]">
              For Players &amp; Squads
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
              Three steps to the court
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {PLAYER_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.step}
                  className="rounded-2xl border border-white/15 bg-[#0d1016]/85 p-6 flex flex-col justify-between gap-5 backdrop-blur-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-extrabold text-[#ffc300]">{item.step}</span>
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9aa0a9]">
                        <Icon className="h-3.5 w-3.5 text-[#ffc300]" />
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-[#b4bac3]">{item.body}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* For Hosts */}
        <section className="space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffc300]">
              For Hosts, Academies &amp; Turfs
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
              Launch and settle without spreadsheets
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {HOST_FLOW.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-white/15 bg-[#0d1016]/85 p-6 flex gap-4 backdrop-blur-sm"
                >
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#ffc300]/15 text-[#ffc300]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffc300]">
                      Step {item.step}
                    </p>
                    <h3 className="text-lg font-bold text-white">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-[#b4bac3]">{item.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 10 Sports + Transparent Fee Summary */}
        <section className="rounded-3xl border border-white/15 bg-[#0d1016]/90 p-6 sm:p-10 backdrop-blur-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffc300]">
                10 Supported Sports · Capped Fees
              </p>
              <h2 className="mt-1.5 text-2xl font-bold text-white">
                Built for every racket court and turf arena
              </h2>
            </div>
            <Link
              href="/for-hosts"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ffc300] hover:text-white transition-colors"
            >
              View full Host Plans &amp; FAQ
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {SPORTS_LIST.map((sport) => (
              <span
                key={sport}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-1.5 text-xs font-semibold text-[#eef0f3]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#6dff9c]" />
                {sport}
              </span>
            ))}
          </div>

          <p className="text-sm text-[#b4bac3] leading-relaxed">
            Hosts keep <strong className="text-white">100% of entry fees</strong> on Public
            Circuit events. Players pay a small, capped convenience fee (₹39 under ₹500 · ₹59 for
            ₹500–₹1,499 · ₹79 for ₹1,500+ team entries) held safely in Razorpay UPI escrow.
          </p>
        </section>
      </div>
    </main>
  );
}
