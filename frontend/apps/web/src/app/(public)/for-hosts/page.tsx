import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ShieldCheck,
  Zap,
  QrCode,
  Trophy,
  Smartphone,
  Wallet,
  GitBranch,
  MessageSquare,
} from "lucide-react";
import {
  FEATURED,
  HOST_FAQ,
  HOST_STEPS,
  HOST_STUDIO,
  PRIVATE_ROOM,
  PUBLIC_CIRCUIT,
  WHO_DOES_WHAT,
} from "@/config/host-process";
import { HostPlanPrice } from "@/features/host/HostPlanPrice";
import { HOST_PLANS } from "@/features/host/hostPlans";

export const metadata: Metadata = {
  title: "Multi-Sport Tournament Management Software & Bracket Platform | Gelavu",
  description:
    "The all-in-one tournament management SaaS for Badminton, Pickleball, Padel, Tennis, Table Tennis, Squash, Box Cricket, Futsal, 3x3 Basketball & Volleyball. Automated brackets, 100% UPI escrow, and live QR scoring. Keep 100% of entry fees.",
  keywords: [
    "multi-sport tournament management software",
    "badminton tournament management software",
    "pickleball tournament software India",
    "box cricket turf tournament app",
    "futsal 5s tournament bracket generator",
    "padel tennis table tennis squash fixtures",
    "live QR scoring app for umpires",
    "sports tournament organiser app India",
  ],
  openGraph: {
    title: "Multi-Sport Tournament Management Software & SaaS | Gelavu",
    description:
      "Run Badminton, Pickleball, Box Cricket, Futsal & 6 more sports with automated seeded brackets, 100% UPI escrow, and live mobile QR scoring. Keep 100% of entry fees.",
    url: "https://gelavu.com/for-hosts",
    siteName: "Gelavu",
    locale: "en_IN",
    type: "website",
  },
  alternates: {
    canonical: "https://gelavu.com/for-hosts",
  },
};

const Section = ({
  id,
  badge,
  title,
  sub,
  children,
}: {
  id?: string;
  badge?: string;
  title: string;
  sub?: string;
  children: ReactNode;
}) => (
  <section id={id} aria-labelledby={`${id ?? title}-h`} className="space-y-6">
    <div>
      {badge && (
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffc300] block mb-1.5">
          {badge}
        </span>
      )}
      <h2
        id={`${id ?? title}-h`}
        className="text-2xl font-bold tracking-tight text-[#eef0f3] sm:text-3xl"
      >
        {title}
      </h2>
      {sub && <p className="mt-2 max-w-2xl text-base text-[#b4bac3] font-normal leading-relaxed">{sub}</p>}
    </div>
    {children}
  </section>
);

export default function ForHostsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "Gelavu Tournament Manager",
        applicationCategory: "SportsApplication, BusinessApplication",
        operatingSystem: "Web, Mobile Web",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR",
          description: "Free to launch. Keep 100% of tournament entry fees.",
        },
        featureList: [
          "10 sports supported: Badminton, Pickleball, Padel, Table Tennis, Tennis, Squash, Box Cricket, Futsal, 3x3 Basketball & Volleyball",
          "Automated seeded bracket generator",
          "10-second UPI and card player registration",
          "Mobile QR court umpire live point scoring",
          "Automated WhatsApp match queue broadcasts",
          "Automated player Elo updates and city leaderboard sync",
          "100% bank payout of player entry fees within 5 business days",
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: HOST_FAQ.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.a,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="min-h-screen bg-transparent pb-24 text-white selection:bg-[#FF685B] selection:text-black">
        <div className="mx-auto w-full max-w-5xl space-y-20 px-4 py-12 sm:px-6 sm:py-20">
          
          {/* Hero Section */}
          <header className="space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffc300]">For Hosts</p>
            <h1 className="text-balance text-4xl font-bold tracking-tight leading-[1.02] text-[#eef0f3] sm:text-6xl">
              Run your tournament.
              <br />
              <span className="text-[#ffc300]">Keep the payout.</span>
            </h1>

            <p className="max-w-2xl text-lg leading-relaxed text-[#b4bac3]">
              Built for Badminton, Pickleball, Padel, Table Tennis, Tennis, Squash, Box Cricket, Futsal, 3x3 Basketball &amp; Volleyball. Activate Host Studio once under a single plan—then choose Public Circuit for online UPI escrow or Private Room for offline cash rosters.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/host-activate"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#ffc300] px-6 py-3 text-sm font-semibold text-[#06070a] transition hover:bg-white cursor-pointer"
              >
                Activate Host Studio <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#comparison"
                className="inline-flex items-center rounded-full border border-white/20 bg-white/[0.03] px-6 py-3 text-sm font-medium text-[#eef0f3] transition hover:border-white"
              >
                Compare vs spreadsheets
              </a>
            </div>

            {/* Trust Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-white/10">
              <div className="bg-[#0d1016]/85 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
                <span className="block text-2xl font-bold text-[#eef0f3]">100%</span>
                <span className="text-xs font-medium text-[#9aa0a9]">Entry fee payout to host</span>
              </div>
              <div className="bg-[#0d1016]/85 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
                <span className="block text-2xl font-bold text-[#ffc300]">10-sec</span>
                <span className="text-xs font-medium text-[#9aa0a9]">Instant UPI player checkout</span>
              </div>
              <div className="bg-[#0d1016]/85 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
                <span className="block text-2xl font-bold text-[#eef0f3]">0 apps</span>
                <span className="text-xs font-medium text-[#9aa0a9]">Mobile QR scoring for umpires</span>
              </div>
              <div className="bg-[#0d1016]/85 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
                <span className="block text-2xl font-bold text-[#eef0f3]">1-click</span>
                <span className="text-xs font-medium text-[#9aa0a9]">Seeded bracket generator</span>
              </div>
            </div>
          </header>

          {/* Core Feature Pillars */}
          <Section
            badge="Tournament Operating System"
            title="Everything an academy or organizer needs on match day"
            sub="Replace paper sheets, WhatsApp group chaos, and Excel draw disputes with purpose-built software."
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-white/15 bg-[#0d1016]/85 backdrop-blur-sm p-6 hover:border-[#ffc300]/45 transition-all">
                <div className="h-11 w-11 rounded-xl bg-[#ffc300]/15 text-[#ffc300] flex items-center justify-center mb-4">
                  <Zap className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#eef0f3]">Automated Seeded Brackets</h3>
                <p className="mt-2 text-sm text-[#b4bac3] leading-relaxed">
                  Generate knockout and league fixtures automatically. Seeds are placed based on verified Circuit Elo ratings to eliminate bracket bias.
                </p>
              </div>

              <div className="rounded-2xl border border-white/15 bg-[#0d1016]/85 backdrop-blur-sm p-6 hover:border-[#ffc300]/45 transition-all">
                <div className="h-11 w-11 rounded-xl bg-[#ffc300]/15 text-[#ffc300] flex items-center justify-center mb-4">
                  <QrCode className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#eef0f3]">Mobile QR Umpire Scoring</h3>
                <p className="mt-2 text-sm text-[#b4bac3] leading-relaxed">
                  Umpires scan a QR code on their phone to score points in real-time. No apps to download, no expensive tablets required at court-side.
                </p>
              </div>

              <div className="rounded-2xl border border-white/15 bg-[#0d1016]/85 backdrop-blur-sm p-6 hover:border-[#ffc300]/45 transition-all">
                <div className="h-11 w-11 rounded-xl bg-[#ffc300]/15 text-[#ffc300] flex items-center justify-center mb-4">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#eef0f3]">100% Escrow Protection</h3>
                <p className="mt-2 text-sm text-[#b4bac3] leading-relaxed">
                  Say goodbye to fake UPI screenshot receipts. All player fees are collected via automated payment gateway and paid straight to your bank account.
                </p>
              </div>

              <div className="rounded-2xl border border-white/15 bg-[#0d1016]/85 backdrop-blur-sm p-6 hover:border-[#ffc300]/45 transition-all">
                <div className="h-11 w-11 rounded-xl bg-[#ffc300]/15 text-[#ffc300] flex items-center justify-center mb-4">
                  <Smartphone className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#eef0f3]">Instant WhatsApp Match Calls</h3>
                <p className="mt-2 text-sm text-[#b4bac3] leading-relaxed">
                  Automated WhatsApp messages notify players 10 minutes before their match and announce court allocations, ending venue shouting.
                </p>
              </div>

              <div className="rounded-2xl border border-white/15 bg-[#0d1016]/85 backdrop-blur-sm p-6 hover:border-[#ffc300]/45 transition-all">
                <div className="h-11 w-11 rounded-xl bg-[#ffc300]/15 text-[#ffc300] flex items-center justify-center mb-4">
                  <Trophy className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#eef0f3]">Official Circuit Elo Sync</h3>
                <p className="mt-2 text-sm text-[#b4bac3] leading-relaxed">
                  Your tournament counts toward official city rankings. Serious athletes prioritize your events to earn verified city seed points.
                </p>
              </div>

              <div className="rounded-2xl border border-white/15 bg-[#0d1016]/85 backdrop-blur-sm p-6 hover:border-[#ffc300]/45 transition-all">
                <div className="h-11 w-11 rounded-xl bg-[#ffc300]/15 text-[#ffc300] flex items-center justify-center mb-4">
                  <Wallet className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#eef0f3]">Instant Winner Posters</h3>
                <p className="mt-2 text-sm text-[#b4bac3] leading-relaxed">
                  At final whistle, Gelavu auto-generates high-resolution social media winner graphics for your club&apos;s Instagram and player stories.
                </p>
              </div>
            </div>
          </Section>

          {/* Competitive Comparison Matrix */}
          <section id="comparison" className="space-y-6 pt-4">
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-coral block">
                Competitive Comparison
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl mt-1">
                Why clubs &amp; tournament directors switch to Gelavu
              </h2>
              <p className="mt-1.5 max-w-2xl text-base text-slate-300 font-normal">
                See how Gelavu eliminates the operational headache of organizing multi-sport tournaments.
              </p>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-white/15 bg-[#0d1016] shadow-2xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/[0.04] border-b border-white/10 text-xs uppercase font-black text-[#eef0f3]">
                  <tr>
                    <th className="p-4 sm:p-5">Feature</th>
                    <th className="p-4 sm:p-5 text-[#b4bac3]">Google Forms + WhatsApp</th>
                    <th className="p-4 sm:p-5 text-[#b4bac3]">Legacy Desktop Software</th>
                    <th className="p-4 sm:p-5 bg-[#ffc300]/15 text-[#ffc300] font-black border-l border-white/10">
                      Gelavu Tournament SaaS
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-[#eef0f3]">
                  <tr className="hover:bg-white/[0.03] transition-colors">
                    <td className="p-4 sm:p-5 font-bold">Player Registration &amp; UPI Payments</td>
                    <td className="p-4 sm:p-5 text-[#b4bac3]">Manual screenshot chasing, fake UPI proofs, chaotic reconciliation</td>
                    <td className="p-4 sm:p-5 text-[#b4bac3]">No Indian payment gateways, cash on the day</td>
                    <td className="p-4 sm:p-5 bg-[#ffc300]/[0.06] font-bold text-white border-l border-[#ffc300]/30">
                      <span className="flex items-start gap-2.5">
                        <Zap className="h-4 w-4 shrink-0 text-[#ffc300] mt-0.5" aria-hidden="true" />
                        <span>10-sec UPI &amp; card checkout, automated waitlists &amp; escrow security</span>
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-white/[0.03] transition-colors">
                    <td className="p-4 sm:p-5 font-bold">Brackets &amp; Fixture Draws</td>
                    <td className="p-4 sm:p-5 text-[#b4bac3]">Manual paper/Excel draws with seed disputes and scheduling chaos</td>
                    <td className="p-4 sm:p-5 text-[#b4bac3]">Complex 90s desktop UI, slow bye calculations</td>
                    <td className="p-4 sm:p-5 bg-[#ffc300]/[0.06] font-bold text-white border-l border-[#ffc300]/30">
                      <span className="flex items-start gap-2.5">
                        <GitBranch className="h-4 w-4 shrink-0 text-[#ffc300] mt-0.5" aria-hidden="true" />
                        <span>1-click automated seeded brackets with court-by-court scheduling matrix</span>
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-white/[0.03] transition-colors">
                    <td className="p-4 sm:p-5 font-bold">Court Umpire Scoring</td>
                    <td className="p-4 sm:p-5 text-[#b4bac3]">Paper scorecards, shouting names across courts</td>
                    <td className="p-4 sm:p-5 text-[#b4bac3]">Requires dedicated laptops at each court table</td>
                    <td className="p-4 sm:p-5 bg-[#ffc300]/[0.06] font-bold text-white border-l border-[#ffc300]/30">
                      <span className="flex items-start gap-2.5">
                        <QrCode className="h-4 w-4 shrink-0 text-[#ffc300] mt-0.5" aria-hidden="true" />
                        <span>Mobile QR scan—no app install needed. Live point-by-point telemetry</span>
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-white/[0.03] transition-colors">
                    <td className="p-4 sm:p-5 font-bold">Match Calls &amp; Player Updates</td>
                    <td className="p-4 sm:p-5 text-[#b4bac3]">Chaotic WhatsApp spam, players missing their slots</td>
                    <td className="p-4 sm:p-5 text-[#b4bac3]">Only printed noticeboard charts</td>
                    <td className="p-4 sm:p-5 bg-[#ffc300]/[0.06] font-bold text-white border-l border-[#ffc300]/30">
                      <span className="flex items-start gap-2.5">
                        <MessageSquare className="h-4 w-4 shrink-0 text-[#ffc300] mt-0.5" aria-hidden="true" />
                        <span>Automated WhatsApp notifications when courts free up</span>
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-white/[0.03] transition-colors">
                    <td className="p-4 sm:p-5 font-bold">Winner Posters &amp; Social Fame</td>
                    <td className="p-4 sm:p-5 text-[#b4bac3]">Hours spent editing templates on Canva after a 12-hour day</td>
                    <td className="p-4 sm:p-5 text-[#b4bac3]">Basic plain-text results export</td>
                    <td className="p-4 sm:p-5 bg-[#ffc300]/[0.06] font-bold text-white border-l border-[#ffc300]/30">
                      <span className="flex items-start gap-2.5">
                        <Trophy className="h-4 w-4 shrink-0 text-[#ffc300] mt-0.5" aria-hidden="true" />
                        <span>1-click high-res branded winner cards ready for Instagram &amp; WhatsApp</span>
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Steps */}
          <Section badge="Fast Onboarding" id="how" title="How it works" sub="From signing up to getting paid in clear, predictable steps.">
            <ol className="grid gap-4 sm:grid-cols-2">
              {HOST_STEPS.map((s, i) => (
                <li
                  key={s.title}
                  className="flex gap-4 rounded-2xl border border-white/15 bg-[#0d1016]/85 backdrop-blur-sm p-5 text-[#eef0f3]"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#ffc300] text-sm font-bold text-[#06070a]">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-[#eef0f3]">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#b4bac3]">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          {/* Money Flow */}
          <Section
            badge="Transparent Financials"
            id="money"
            title="How the money works"
            sub="Public Circuit uses player checkout and escrow. Private Room is a paid host lobby with offline cash collection."
          >
            <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
              {[
                ["Public Circuit player", "Pays the entry fee plus a small Gelavu fee online via UPI or Card."],
                [
                  "Gelavu Escrow",
                  "On Public Circuit, Gelavu holds entry fees and releases 100% to the host after the event.",
                ],
                ["Private Room host", "Pays the Room Pass, adds players, and collects cash offline. Entry money stays with the host."],
              ].map(([who, text], i) => (
                <div key={who} className="contents">
                  {i > 0 && (
                    <ArrowRight
                      className="mx-auto hidden h-5 w-5 self-center text-[#ffc300] md:block"
                      aria-hidden="true"
                    />
                  )}
                  <div className="rounded-2xl border border-white/15 bg-[#0d1016]/85 backdrop-blur-sm p-5 text-[#eef0f3]">
                    <h3 className="text-base font-bold text-[#eef0f3]">{who}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#b4bac3]">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          {/* Pricing */}
          <Section
            badge="Clean product pricing"
            id="pricing"
            title="Host Studio Plans &amp; Event Products"
            sub="Start with 2 tournaments on Starter Pass, or save up to 60% with Monthly Pro &amp; Annual Ace. Prices include GST."
          >
            {/* 3 Host Subscription Tiers */}
            <div className="grid gap-4 md:grid-cols-3">
              {HOST_PLANS.map((plan) => (
                <div
                  key={plan.code}
                  className={`relative rounded-2xl border bg-[#0d1016]/90 backdrop-blur-sm p-6 text-[#eef0f3] flex flex-col justify-between ${
                    plan.popular ? "border-[#ffc300]/70" : "border-white/15"
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute top-0 right-0 bg-[#ffc300] text-[#06070a] text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-bl-xl rounded-tr-xl">
                      Most Popular
                    </div>
                  )}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#9aa0a9]">
                        {plan.billingCycle}
                      </p>
                      <span className="rounded-full bg-[#6dff9c]/15 border border-[#6dff9c]/30 px-2.5 py-0.5 text-[10px] font-bold text-[#6dff9c] whitespace-nowrap">
                        {plan.savingsBadge}
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#eef0f3]">{plan.name}</h3>
                    <p className="text-xs text-[#9aa0a9] mt-0.5">{plan.tagline}</p>

                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-[#eef0f3] tabular-nums">
                        ₹{plan.price.toLocaleString("en-IN")}
                      </span>
                      <span className="text-sm font-medium text-[#7c828c] line-through tabular-nums">
                        ₹{plan.listPrice.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-[#ffc300] mt-0.5">
                      {plan.maxTournaments} tournaments max · {plan.perEventText}
                    </p>

                    <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-sm text-[#b4bac3]">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#6dff9c]" aria-hidden="true" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={`/host-activate?plan=${plan.code}`}
                    className={`mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold transition-all ${
                      plan.popular
                        ? "bg-[#ffc300] text-[#06070a] hover:bg-white shadow-md"
                        : "bg-white/10 text-[#eef0f3] hover:bg-white/20 border border-white/15"
                    }`}
                  >
                    <span>Get {plan.name}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>

            {/* 2 Event Products + Add-on */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[#ffc300]/50 bg-[#0d1016]/90 backdrop-blur-sm p-6 text-[#eef0f3] relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-[#ffc300] text-[#06070a] text-[10px] font-bold uppercase px-3 py-1 rounded-bl-xl">
                  Marketplace
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#9aa0a9]">{PUBLIC_CIRCUIT.period}</p>
                <div className="mt-1.5 flex items-baseline justify-between gap-3">
                  <h3 className="text-lg font-bold text-[#eef0f3]">{PUBLIC_CIRCUIT.name}</h3>
                  <span className="text-[#ffc300] font-bold text-xl whitespace-nowrap">{PUBLIC_CIRCUIT.price}</span>
                </div>
                <p className="text-xs text-[#9aa0a9] mt-1 mb-4">Players discover the event and pay online. You keep 100% of entry fees.</p>
                <ul className="space-y-2.5 text-sm text-[#b4bac3]">
                  {PUBLIC_CIRCUIT.points.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#ffc300]" aria-hidden="true" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-6 text-[#eef0f3]">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#9aa0a9]">{PRIVATE_ROOM.period}</p>
                <div className="mt-1.5 flex items-start justify-between gap-3">
                  <h3 className="text-lg font-bold text-[#eef0f3]">{PRIVATE_ROOM.name}</h3>
                  <HostPlanPrice product="PRIVATE_ROOM_PASS" fallback={PRIVATE_ROOM.price} />
                </div>
                <p className="text-xs text-[#9aa0a9] mt-1 mb-4">Custom lobby for academies that already have their own players and cash desk.</p>
                <ul className="space-y-2.5 text-sm text-[#b4bac3]">
                  {PRIVATE_ROOM.points.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#6dff9c]" aria-hidden="true" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-6 text-[#eef0f3]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#eef0f3]">Featured listing add-on</h3>
                  <p className="text-xs text-[#9aa0a9] mt-0.5">Optional Public Circuit boost for city homepage placement.</p>
                </div>
                <HostPlanPrice product="FEATURED_LISTING" fallback={FEATURED.price} prefix="+ " />
              </div>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 text-sm text-[#b4bac3]">
                {FEATURED.points.map((p) => (
                  <li key={p} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#ffc300]" aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </Section>

          {/* Roles */}
          <Section badge="Clear Boundaries" title="Who does what" sub="Gelavu provides the technology platform. You manage the physical event.">
            <div className="grid gap-4 md:grid-cols-2">
              {(
                [
                  ["Gelavu does", WHO_DOES_WHAT.gelavu],
                  ["You do", WHO_DOES_WHAT.host],
                ] as const
              ).map(([title, items]) => (
                <div key={title} className="rounded-2xl border border-white/15 bg-[#0d1016]/85 backdrop-blur-sm p-6 text-[#eef0f3]">
                  <h3 className="text-base font-bold text-[#eef0f3]">{title}</h3>
                  <ul className="mt-3 space-y-2 text-sm text-[#b4bac3]">
                    {items.map((i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#ffc300]"
                          aria-hidden="true"
                        />
                        {i}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>

          {/* FAQ */}
          <Section badge="Questions & Answers" id="faq" title="Frequently asked host questions">
            <div className="divide-y divide-white/10 overflow-hidden rounded-3xl border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm text-[#eef0f3]">
              {HOST_FAQ.map((f) => (
                <details key={f.q} className="group p-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-[#eef0f3]">
                    {f.q}
                    <span
                      aria-hidden="true"
                      className="text-[#ffc300] font-bold transition group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-[#b4bac3]">{f.a}</p>
                </details>
              ))}
            </div>
          </Section>

          {/* CTA Footer */}
          <footer className="rounded-3xl border border-white/15 bg-[#0d1016]/90 backdrop-blur-md text-[#eef0f3] p-8 sm:p-12 text-center relative overflow-hidden">
            <div className="relative z-10 max-w-2xl mx-auto space-y-4">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffc300]">
                Start in 3 minutes
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#eef0f3]">
                Ready to host your next multi-sport tournament?
              </h2>
              <p className="text-sm text-[#b4bac3] leading-relaxed max-w-lg mx-auto">
                Activate Host Studio, pick Public Circuit or Private Room, and run the event with automated brackets and live scoring.
              </p>
              <div className="pt-2">
                <Link
                  href="/host-activate"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ffc300] px-8 text-sm font-semibold text-[#06070a] transition hover:bg-white cursor-pointer"
                >
                  Activate Host Studio <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </>
  );
}
