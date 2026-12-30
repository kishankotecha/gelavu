import React from "react";
import { MARQUEE_FEATURES } from "../data/landingData";

export function ArenaSection() {
  return (
    <section
      className="nh-trusted relative py-[clamp(120px,22vh,240px)] pb-[clamp(80px,14vh,160px)]"
      data-morph="1"
    >
      <div className="nh-container">
        <div className="nh-eyebrow" data-reveal="">
          Built For Every Arena
        </div>
        <h2 data-flex="70,640,95,700">
          Everything you need to run packed weekend draws.
        </h2>
      </div>

      <div className="nh-band">
        <div className="nh-marquee" data-marquee="">
          {[0, 1].map((dup) => (
            <div key={dup} className="nh-track" aria-hidden={dup === 1}>
              {MARQUEE_FEATURES.map((feat) => (
                <React.Fragment key={`${dup}-${feat.label}`}>
                  <span className="nh-club-chip">
                    <span className="nh-feat-icon">{feat.renderSvg(String(dup))}</span>
                    <span className="nh-feat-copy">
                      <span className="nh-feat-tag">{feat.tag}</span>
                      <span className="nh-feat-label">{feat.label}</span>
                    </span>
                  </span>
                  <span className="nh-diamond" />
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="nh-container">
        <div className="nh-counts">
          <div className="nh-count" data-reveal="">
            <div className="nh-num white">
              <span data-count="1200">0</span>
              <span className="nh-acc">+</span>
            </div>
            <div className="nh-cap">Matches scored live</div>
          </div>

          <div className="nh-count nh-c2" data-reveal="" data-delay="120">
            <div className="nh-num white">
              <span className="nh-acc">₹</span>
              <span data-count="50">0</span>
              <span className="nh-acc">L+</span>
            </div>
            <div className="nh-cap">Escrow volume protected</div>
          </div>

          <div className="nh-count nh-c3" data-reveal="" data-delay="240">
            <div className="nh-num white">
              <span data-count="100">0</span>
              <span className="nh-acc">%</span>
            </div>
            <div className="nh-cap">Escrow-backed payouts</div>
          </div>
        </div>
      </div>
    </section>
  );
}
