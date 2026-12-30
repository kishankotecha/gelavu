"use client";

import React, { useRef } from "react";
import { useLandingMotion } from "./hooks/useLandingMotion";
import { GelavuHostSection, GelavuRankingsAndFlowSection } from "./GelavuProductSections";
import { PlayNearYou } from "@/features/play-near-you";
import { HeroSection } from "./sections/HeroSection";
import { ArenaSection } from "./sections/ArenaSection";
import { PillarsSection } from "./sections/PillarsSection";
import { ThesisTriadSection } from "./sections/ThesisTriadSection";
import { AlwaysOnSection, QuoteSection } from "./sections/QuoteAlwaysSection";
import { ClosingSection } from "./sections/ClosingSection";
import "./gelavuLanding.css";

interface GelavuLandingProps {
  onOpenJoin: (role: "player" | "host") => void;
}

export function GelavuLanding({ onOpenJoin }: GelavuLandingProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneCanvasRef = useRef<HTMLCanvasElement>(null);

  useLandingMotion(rootRef, sceneCanvasRef);

  return (
    <div ref={rootRef} className="nh-root">
      <canvas ref={sceneCanvasRef} className="nh-scene" aria-hidden="true" />
      <div className="nh-vignette" aria-hidden="true" />

      <main className="nh-main">
        <HeroSection onOpenJoin={onOpenJoin} />
        <ArenaSection />
        <PlayNearYou />
        <PillarsSection />
        <GelavuHostSection onOpenJoin={onOpenJoin} />
        <ThesisTriadSection />
        <AlwaysOnSection />
        <GelavuRankingsAndFlowSection onOpenJoin={onOpenJoin} />
        <QuoteSection />
        <ClosingSection onOpenJoin={onOpenJoin} />
      </main>
    </div>
  );
}
