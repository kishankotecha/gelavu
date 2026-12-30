import React from "react";

export function AlwaysOnSection() {
  return (
    <section id="about" className="nh-always" data-morph="8">
      <div className="nh-container">
        <div className="nh-eyebrow" data-reveal="">
          About Gelavu
        </div>

        <div className="nh-always-top" data-flex="75,660,96,720">
          Matchday Control,
        </div>

        <div className="nh-always-row">
          <h2 className="nh-always-h2" data-neon="">
            Always On
          </h2>

          <div className="nh-ecg" aria-hidden="true">
            <svg viewBox="0 0 720 110" preserveAspectRatio="none">
              <path
                d="M0 64 L320 64 L340 64 L352 52 L364 64 L405 64 L416 82 L430 12 L444 96 L456 64 L490 64 L506 46 L522 64 L720 64"
                fill="none"
                stroke="rgba(57, 255, 122, 0.16)"
                strokeWidth="2"
              />
              <path
                data-ecg-head=""
                className="nh-ecg-head"
                d="M0 64 L320 64 L340 64 L352 52 L364 64 L405 64 L416 82 L430 12 L444 96 L456 64 L490 64 L506 46 L522 64 L720 64"
                fill="none"
                stroke="#39ff7a"
                strokeWidth="2.5"
              />
            </svg>
          </div>
        </div>

        <div className="nh-always-cols" data-reveal="">
          <p>
            Built for India&apos;s racket arenas and weekend turfs—from Badminton, Pickleball,
            Padel, Table Tennis, Tennis &amp; Squash to Box Cricket, Futsal, 3x3 Basketball &amp;
            Volleyball—keeping every court, draw, and entry fee synced in real time.
          </p>
          <p>
            From automated Razorpay UPI escrow and sport-specific court-QR scoring to verified
            player ELO rankings, every tournament runs smoothly from first serve or kickoff to
            final trophy.
          </p>
        </div>
      </div>
    </section>
  );
}

export function QuoteSection() {
  return (
    <section className="nh-quote" data-morph="9">
      <div className="nh-container">
        <figure>
          <div className="nh-quote-mark" data-reveal="" aria-hidden="true">
            &ldquo;
          </div>
          <blockquote data-scrub="">
            We ran a 64-team weekend open across six courts without a single printed sheet or
            payout argument. Players loved the live court QR boards and instant bracket updates.
          </blockquote>
          <figcaption data-reveal="">
            <span className="nh-quote-avatar" aria-hidden="true">
              AB
            </span>
            <div>
              <div className="nh-quote-author">Apex Badminton Academy</div>
              <div className="nh-quote-role">Bengaluru Circuit Host</div>
            </div>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
