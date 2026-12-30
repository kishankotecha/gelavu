import React from "react";
import { PILLARS } from "../data/landingData";

export function PillarsSection() {
  return (
    <section id="capabilities" className="nh-pillars relative pt-[clamp(120px,20vh,220px)]">
      <div className="nh-container">
        <div className="nh-eyebrow" data-reveal="">
          The Platform
        </div>
        <h2 data-flex="70,660,100,720">Tournament ops, automated.</h2>
        <p className="nh-lede nh-pillars-intro" data-reveal="">
          From online entry to champion posters in one live loop.
        </p>

        <div className="nh-tabs">
          {PILLARS.map((p, idx) => (
            <span key={p.id} className="nh-tab" data-tab={idx}>
              {p.rail}
            </span>
          ))}
        </div>

        <div className="nh-pillars-body">
          <div className="nh-rail-col">
            <div className="nh-rail">
              <div className="nh-rail-track" />
              <div className="nh-rail-fill" data-rail-fill="" />
              <div className="nh-rail-ind" data-rail-ind="" />
              {PILLARS.map((p, idx) => (
                <div key={p.id} className="nh-rail-item" data-rail={idx}>
                  {p.rail}
                </div>
              ))}
            </div>
          </div>

          <div className="nh-panels">
            {PILLARS.map((p, idx) => (
              <article
                key={p.id}
                className="nh-panel"
                data-pillar={idx}
                data-morph={String(idx + 2)}
              >
                <h3 data-flex="75,660,100,720">{p.title}</h3>
                <p className="nh-panel-copy">{p.body}</p>
                <div className="nh-items">
                  {p.chips.map((chip) => (
                    <div key={chip} className="nh-item">
                      <span className="nh-diamond" />
                      <span>{chip}</span>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
