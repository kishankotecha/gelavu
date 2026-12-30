import React from "react";

const THESIS_CELLS = [
  {
    num: "01",
    title: "Fair seeded draws",
    body: "Live picker-wheel spins and transparent seeding before the first serve.",
    delay: undefined,
  },
  {
    num: "02",
    title: "Zero-app court QR",
    body: "Scan a court QR to score live. Instant scoreboard sync for every spectator.",
    delay: "120",
  },
  {
    num: "03",
    title: "UPI escrow payouts",
    body: "Entry fees stay protected in Razorpay escrow until matches finish.",
    delay: undefined,
  },
  {
    num: "04",
    title: "Verified player Elo",
    body: "Every match updates your city ranking, reliability score, and Locker Room.",
    delay: "120",
  },
];

export function ThesisTriadSection() {
  return (
    <>
      <section className="nh-thesis" data-morph="6">
        <div className="nh-container">
          <div className="nh-eyebrow" data-reveal="">
            Why Gelavu
          </div>
          <h2 data-flex="70,640,95,700">No spreadsheets. No WhatsApp chaos.</h2>

          <div className="nh-grid-wrap">
            <canvas className="nh-bolt" data-bolt="" aria-hidden="true" />
            <div className="nh-bolt-dot" data-bolt-dot="" aria-hidden="true" />

            <div className="nh-grid">
              {THESIS_CELLS.map((cell, idx) => (
                <React.Fragment key={cell.num}>
                  <div
                    className="nh-cell"
                    data-reveal=""
                    {...(cell.delay ? { "data-delay": cell.delay } : {})}
                  >
                    <div className="n">{cell.num}</div>
                    <h3>{cell.title}</h3>
                    <p>{cell.body}</p>
                  </div>
                  {idx < THESIS_CELLS.length - 1 && (
                    <div className="nh-hsep">
                      <canvas className="nh-hbolt" data-hbolt="" aria-hidden="true" />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <p className="nh-thesis-close" data-scrub="">
            Great tournaments shouldn&apos;t drown in paper draws or payout disputes. Gelavu
            automates matchday ops so the sport stays pure.
          </p>
        </div>
      </section>

      <section className="nh-triad" data-morph="7">
        <div className="nh-container">
          <div className="nh-triad-grid">
            <div className="nh-triad-col" data-triad="">
              <svg className="nh-triad-ico" viewBox="0 0 80 80" fill="none" aria-hidden="true">
                <circle cx="40" cy="40" r="24" stroke="currentColor" strokeWidth="1.5" opacity="0.35" />
                <circle cx="40" cy="40" r="6" fill="currentColor" />
                <g data-m-rot="">
                  <line x1="40" y1="6" x2="40" y2="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <line x1="40" y1="60" x2="40" y2="74" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <line x1="6" y1="40" x2="20" y2="40" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <line x1="60" y1="40" x2="74" y2="40" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </g>
              </svg>
              <div className="nh-triad-rule" data-t-line="" />
              <h3>Precision</h3>
              <p>
                Court-by-court live timers, automatic next-match queues, and zero-lag WebSocket
                scoreboards across every arena.
              </p>
            </div>

            <div className="nh-triad-col" data-triad="">
              <svg className="nh-triad-ico" viewBox="0 0 80 80" fill="none" aria-hidden="true">
                <circle data-m-a="" cx="18" cy="40" r="18" stroke="currentColor" strokeWidth="1.8" />
                <circle data-m-b="" cx="62" cy="40" r="18" stroke="currentColor" strokeWidth="1.8" opacity="0.65" />
              </svg>
              <div className="nh-triad-rule" data-t-line="" />
              <h3>Fair Play</h3>
              <p>
                Verified doubles partners, transparent Razorpay settlements, and genuine skill
                ratings backed by real match results.
              </p>
            </div>

            <div className="nh-triad-col" data-triad="">
              <svg className="nh-triad-ico" viewBox="0 0 80 80" fill="none" aria-hidden="true">
                <circle cx="40" cy="40" r="10" fill="currentColor" />
                {Array.from({ length: 8 }).map((_, i) => {
                  const a = (i * Math.PI) / 4;
                  const x1 = 40 + Math.cos(a) * 18;
                  const y1 = 40 + Math.sin(a) * 18;
                  const x2 = 40 + Math.cos(a) * 34;
                  const y2 = 40 + Math.sin(a) * 34;
                  return (
                    <line
                      key={i}
                      data-m-ray=""
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray="24"
                      strokeDashoffset="24"
                    />
                  );
                })}
              </svg>
              <div className="nh-triad-rule" data-t-line="" />
              <h3>AI-First</h3>
              <p>
                Voice-assisted court scoring, smart draw seeding, and automated tournament support
                concierge built into every screen.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
