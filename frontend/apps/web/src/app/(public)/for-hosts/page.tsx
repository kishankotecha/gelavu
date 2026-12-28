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
  title: "Badminton Tournament Management Software & Bracket Platform | Gelavu",
  description:
    "The all-in-one tournament management SaaS for sports clubs, academies and organizers. Automated seeded brackets, 100% escrow UPI payments, live mobile QR umpire scoring, and automated WhatsApp broadcasts. Keep 100% of entry fees.",
  keywords: [
    "badminton tournament management software",
    "sports tournament software",
    "tournament bracket generator",
    "host badminton tournament",
    "live scoring app for umpires",
    "badminton tournament software Bengaluru",
    "badminton tournament organiser app India",
  ],
  openGraph: {
    title: "Badminton Tournament Management Software & SaaS | Gelavu",
    description:
      "Automated seeded brackets, 100% escrow UPI payments, live mobile QR umpire scoring, and automated WhatsApp broadcasts. Keep 100% of entry fees.",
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
        <span className="text-xs font-black uppercase tracking-widest text-coral block mb-1">
          {badge}
        </span>
      )}
      <h2
        id={`${id ?? title}-h`}
        className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
      >
        {title}
      </h2>
      {sub && <p className="mt-1.5 max-w-2xl text-base text-slate-300 font-normal">{sub}</p>}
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
      <div className="min-h-screen bg-navy pb-24 text-white selection:bg-[#FF685B] selection:text-black">
        <div className="mx-auto w-full max-w-5xl space-y-20 px-4 py-12 sm:px-6 sm:py-20">
          
          {/* Hero Section */}
          <header className="space-y-6">
            <p className="text-xs font-black uppercase tracking-wider text-coral">For hosts</p>
            <h1 className="text-balance text-4xl font-black tracking-tight leading-tight text-white sm:text-6xl">
              Run your tournament.
              <br />
              Keep the payout.
            </h1>

            <p className="max-w-2xl text-lg leading-relaxed text-slate-300 font-medium">
              Activate Host Studio once, then choose Public Circuit for marketplace play or Private Room when you want to add players and collect cash yourself.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/host/verify"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-coral px-5 py-3 text-sm font-bold text-navy cursor-pointer"
              >
                Activate Host Studio <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#comparison"
                className="inline-flex h-13 items-center rounded-full border-2 border-white/20 bg-white/5 px-7 text-sm font-bold text-white transition hover:bg-white/10 hover:border-white/40"
              >
                Compare vs spreadsheets
              </a>
            </div>

            {/* Trust Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-white/10">
              <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-4 border border-white/10">
                <span className="block text-2xl font-black text-white">100%</span>
                <span className="text-xs font-bold text-slate-400">Entry fee payout to host</span>
              </div>
              <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-4 border border-white/10">
                <span className="block text-2xl font-black text-coral">10-sec</span>
                <span className="text-xs font-bold text-slate-400">Instant UPI player checkout</span>
              </div>
              <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-4 border border-white/10">
                <span className="block text-2xl font-black text-white">0 apps</span>
                <span className="text-xs font-bold text-slate-400">Mobile QR scoring for umpires</span>
              </div>
              <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-4 border border-white/10">
                <span className="block text-2xl font-black text-white">1-click</span>
                <span className="text-xs font-bold text-slate-400">Seeded bracket generator</span>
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
              <div className="rounded-2xl border-2 border-navy/10 bg-white p-6 shadow-xl hover:border-coral/50 transition-all text-navy">
                <div className="h-11 w-11 rounded-xl bg-coral text-navy flex items-center justify-center font-black mb-4">
                  <Zap className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-navy">Automated Seeded Brackets</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Generate knockout and league fixtures automatically. Seeds are placed based on verified Circuit Elo ratings to eliminate bracket bias.
                </p>
              </div>

              <div className="rounded-2xl border-2 border-navy/10 bg-white p-6 shadow-xl hover:border-coral/50 transition-all text-navy">
                <div className="h-11 w-11 rounded-xl bg-coral text-navy flex items-center justify-center font-black mb-4">
                  <QrCode className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-navy">Mobile QR Umpire Scoring</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Umpires scan a QR code on their phone to score points in real-time. No apps to download, no expensive tablets required at court-side.
                </p>
              </div>

              <div className="rounded-2xl border-2 border-navy/10 bg-white p-6 shadow-xl hover:border-coral/50 transition-all text-navy">
                <div className="h-11 w-11 rounded-xl bg-coral text-navy flex items-center justify-center font-black mb-4">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-navy">100% Escrow Protection</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Say goodbye to fake UPI screenshot receipts. All player fees are collected via automated payment gateway and paid straight to your bank account.
                </p>
              </div>

              <div className="rounded-2xl border-2 border-navy/10 bg-white p-6 shadow-xl hover:border-coral/50 transition-all text-navy">
                <div className="h-11 w-11 rounded-xl bg-coral text-navy flex items-center justify-center font-black mb-4">
                  <Smartphone className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-navy">Instant WhatsApp Match Calls</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Automated WhatsApp messages notify players 10 minutes before their match and announce court allocations, ending venue shouting.
                </p>
              </div>

              <div className="rounded-2xl border-2 border-navy/10 bg-white p-6 shadow-xl hover:border-coral/50 transition-all text-navy">
                <div className="h-11 w-11 rounded-xl bg-coral text-navy flex items-center justify-center font-black mb-4">
                  <Trophy className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-navy">Official Circuit Elo Sync</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Your tournament counts toward official city rankings. Serious athletes prioritize your events to earn verified city seed points.
                </p>
              </div>

              <div className="rounded-2xl border-2 border-navy/10 bg-white p-6 shadow-xl hover:border-coral/50 transition-all text-navy">
                <div className="h-11 w-11 rounded-xl bg-coral text-navy flex items-center justify-center font-black mb-4">
                  <Wallet className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-navy">Instant Winner Posters</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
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
                See how Gelavu eliminates the operational headache of organizing amateur badminton events.
              </p>
            </div>

            <div className="overflow-x-auto rounded-3xl border-2 border-navy/10 bg-white shadow-2xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-cream border-b border-navy/10 text-xs uppercase font-black text-navy">
                  <tr>
                    <th className="p-4 sm:p-5">Feature</th>
                    <th className="p-4 sm:p-5 text-navy/60">Google Forms + WhatsApp</th>
                    <th className="p-4 sm:p-5 text-navy/60">Legacy Desktop Software</th>
                    <th className="p-4 sm:p-5 bg-navy text-white font-black border-l border-navy">
                      Gelavu Tournament SaaS
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/10 text-navy">
                  <tr className="hover:bg-cream/40 transition-colors">
                    <td className="p-4 sm:p-5 font-bold">Player Registration &amp; UPI Payments</td>
                    <td className="p-4 sm:p-5 text-navy/60">Manual screenshot chasing, fake UPI proofs, chaotic reconciliation</td>
                    <td className="p-4 sm:p-5 text-navy/60">No Indian payment gateways, cash on the day</td>
                    <td className="p-4 sm:p-5 bg-coral/10 font-black text-navy border-l border-coral/30">
                      ⚡ 10-sec UPI &amp; card checkout, automated waitlists &amp; escrow security
                    </td>
                  </tr>
                  <tr className="hover:bg-cream/40 transition-colors">
                    <td className="p-4 sm:p-5 font-bold">Brackets &amp; Fixture Draws</td>
                    <td className="p-4 sm:p-5 text-navy/60">Manual paper/Excel draws with seed disputes and scheduling chaos</td>
                    <td className="p-4 sm:p-5 text-navy/60">Complex 90s desktop UI, slow bye calculations</td>
                    <td className="p-4 sm:p-5 bg-coral/10 font-black text-navy border-l border-coral/30">
                      🎯 1-click automated seeded brackets with court-by-court scheduling matrix
                    </td>
                  </tr>
                  <tr className="hover:bg-cream/40 transition-colors">
                    <td className="p-4 sm:p-5 font-bold">Court Umpire Scoring</td>
                    <td className="p-4 sm:p-5 text-navy/60">Paper scorecards, shouting names across courts</td>
                    <td className="p-4 sm:p-5 text-navy/60">Requires dedicated laptops at each court table</td>
                    <td className="p-4 sm:p-5 bg-coral/10 font-black text-navy border-l border-coral/30">
                      📱 Mobile QR scan—no app install needed. Live point-by-point telemetry
                    </td>
                  </tr>
                  <tr className="hover:bg-cream/40 transition-colors">
                    <td className="p-4 sm:p-5 font-bold">Match Calls &amp; Player Updates</td>
                    <td className="p-4 sm:p-5 text-navy/60">Chaotic WhatsApp spam, players missing their slots</td>
                    <td className="p-4 sm:p-5 text-navy/60">Only printed noticeboard charts</td>
                    <td className="p-4 sm:p-5 bg-coral/10 font-black text-navy border-l border-coral/30">
                      💬 Automated WhatsApp notifications when courts free up
                    </td>
                  </tr>
                  <tr className="hover:bg-cream/40 transition-colors">
                    <td className="p-4 sm:p-5 font-bold">Winner Posters &amp; Social Fame</td>
                    <td className="p-4 sm:p-5 text-navy/60">Hours spent editing templates on Canva after a 12-hour day</td>
                    <td className="p-4 sm:p-5 text-navy/60">Basic plain-text results export</td>
                    <td className="p-4 sm:p-5 bg-coral/10 font-black text-navy border-l border-coral/30">
                      🏆 1-click high-res branded winner cards ready for Instagram &amp; WhatsApp
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Steps */}
          <Section badge="Fast Onboarding" id="how" title="How it works" sub="From signing up to getting paid in four simple steps.">
            <ol className="grid gap-4 sm:grid-cols-2">
              {HOST_STEPS.map((s, i) => (
                <li
                  key={s.title}
                  className="flex gap-4 rounded-2xl border-2 border-navy/10 bg-white p-5 shadow-xl text-navy"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-coral text-sm font-extrabold text-navy">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-navy">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-navy/60">{s.text}</p>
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
                      className="mx-auto hidden h-5 w-5 self-center text-slate-400 md:block"
                      aria-hidden="true"
                    />
                  )}
                  <div className="rounded-2xl border-2 border-navy/10 bg-white p-5 shadow-xl text-navy">
                    <h3 className="text-base font-extrabold text-navy">{who}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-navy/60">{text}</p>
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
                  className={`relative rounded-2xl border-2 bg-white p-6 shadow-xl text-navy flex flex-col justify-between ${
                    plan.popular ? "border-coral" : "border-navy/10"
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute top-0 right-0 bg-coral text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-xl rounded-tr-xl">
                      Most Popular
                    </div>
                  )}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        {plan.billingCycle}
                      </p>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800 whitespace-nowrap">
                        {plan.savingsBadge}
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-extrabold text-navy">{plan.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{plan.tagline}</p>

                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-3xl font-black text-navy tabular-nums">
                        ₹{plan.price.toLocaleString("en-IN")}
                      </span>
                      <span className="text-sm font-bold text-slate-400 line-through tabular-nums">
                        ₹{plan.listPrice.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-coral mt-0.5">
                      {plan.maxTournaments} tournaments max · {plan.perEventText}
                    </p>

                    <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm text-slate-700 font-medium">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={`/host/verify?plan=${plan.code}`}
                    className={`mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-black transition-all ${
                      plan.popular
                        ? "bg-coral text-white hover:brightness-105 shadow-md"
                        : "bg-navy text-white hover:bg-slate-800"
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
              <div className="rounded-2xl border-2 border-coral bg-white p-6 shadow-xl text-navy relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-coral text-white text-[10px] font-black uppercase px-3 py-1 rounded-bl-xl">
                  Marketplace
                </div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{PUBLIC_CIRCUIT.period}</p>
                <div className="mt-1.5 flex items-baseline justify-between gap-3">
                  <h3 className="text-lg font-extrabold text-navy">{PUBLIC_CIRCUIT.name}</h3>
                  <span className="text-coral font-black text-xl whitespace-nowrap">{PUBLIC_CIRCUIT.price}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1 mb-4">Players discover the event and pay online. You keep 100% of entry fees.</p>
                <ul className="space-y-2.5 text-sm text-slate-700 font-medium">
                  {PUBLIC_CIRCUIT.points.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border-2 border-navy/10 bg-white p-6 shadow-xl text-navy">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{PRIVATE_ROOM.period}</p>
                <div className="mt-1.5 flex items-start justify-between gap-3">
                  <h3 className="text-lg font-extrabold text-navy">{PRIVATE_ROOM.name}</h3>
                  <HostPlanPrice product="PRIVATE_ROOM_PASS" fallback={PRIVATE_ROOM.price} />
                </div>
                <p className="text-xs text-slate-500 mt-1 mb-4">Custom lobby for academies that already have their own players and cash desk.</p>
                <ul className="space-y-2.5 text-sm text-slate-700 font-medium">
                  {PRIVATE_ROOM.points.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="rounded-2xl border-2 border-navy/10 bg-white p-6 shadow-xl text-navy">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold text-navy">Featured listing add-on</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Optional Public Circuit boost for city homepage placement.</p>
                </div>
                <HostPlanPrice product="FEATURED_LISTING" fallback={FEATURED.price} prefix="+ " />
              </div>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 text-sm text-slate-700 font-medium">
                {FEATURED.points.map((p) => (
                  <li key={p} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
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
                <div key={title} className="rounded-2xl border-2 border-navy/10 bg-white p-6 shadow-xl text-navy">
                  <h3 className="text-base font-extrabold text-navy">{title}</h3>
                  <ul className="mt-3 space-y-2 text-sm text-slate-700">
                    {items.map((i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-coral"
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

          {/* Umpires */}
          <Section badge="Court-side Staff" id="umpires" title="Umpires are your team">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-6 text-white sm:p-8 shadow-xl">
              <ul className="grid gap-4 text-sm leading-relaxed text-slate-300 sm:grid-cols-2">
                <li className="flex items-start gap-2.5">
                  <span className="text-coral font-bold">•</span>
                  <span>You choose and manage your own umpires and court officials.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-coral font-bold">•</span>
                  <span>Invite each umpire by email or link. They receive a dedicated mobile scoring link for your event.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-coral font-bold">•</span>
                  <span>Umpires enter points via phone QR. They cannot see financial or player private contact data.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-coral font-bold">•</span>
                  <span>You can reassign or revoke an umpire badge in 1 click at any time.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-coral font-bold">•</span>
                  <span>Gelavu does not recruit or certify umpires—you maintain full quality control.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-coral font-bold">•</span>
                  <span>Every point change is timestamped and logged, making line call disputes simple to resolve.</span>
                </li>
              </ul>
            </div>
          </Section>

          {/* FAQ */}
          <Section badge="Questions & Answers" id="faq" title="Frequently asked host questions">
            <div className="divide-y divide-navy/10 overflow-hidden rounded-3xl border-2 border-navy/10 bg-white shadow-xl text-navy">
              {HOST_FAQ.map((f) => (
                <details key={f.q} className="group p-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-navy">
                    {f.q}
                    <span
                      aria-hidden="true"
                      className="text-slate-400 font-bold transition group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-navy/60">{f.a}</p>
                </details>
              ))}
            </div>
          </Section>

          {/* CTA Footer */}
          <footer className="rounded-3xl border border-white/15 bg-white/5 backdrop-blur-md text-white p-8 sm:p-12 text-center shadow-2xl relative overflow-hidden">
            <div className="relative z-10 max-w-2xl mx-auto space-y-4">
              <span className="text-xs font-black uppercase tracking-widest text-coral">
                Start in 3 minutes
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Ready to host your next badminton tournament?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-lg mx-auto">
                Activate Host Studio, pick Public Circuit or Private Room, and run the event with automated brackets and live scoring.
              </p>
              <div className="pt-2">
                <Link
                  href="/host/verify"
                  className="inline-flex h-13 items-center gap-2 rounded-full bg-coral px-8 text-sm font-black text-white transition hover:brightness-105 shadow-md hover:shadow-xl hover:-translate-y-0.5 transform cursor-pointer"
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
