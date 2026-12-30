"use client";

import React from "react";

export function PageRevealTransition({
  pathname,
  children,
}: {
  pathname: string;
  children: React.ReactNode;
}) {
  return (
    <div key={pathname} className="nh-haikei-page relative">
      {/* Haikei-inspired layered organic wave sweep on route change */}
      <div className="nh-haikei-veil pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <path
            fill="#0d1016"
            fillOpacity="0.92"
            d="M0,192L60,176C120,160,240,128,360,133.3C480,139,600,181,720,197.3C840,213,960,203,1080,176C1200,149,1320,107,1380,85.3L1440,64L1440,320L0,320Z"
          />
          <path
            fill="#ffc300"
            fillOpacity="0.16"
            d="M0,224L80,213.3C160,203,320,181,480,186.7C640,192,800,224,960,218.7C1120,213,1280,171,1360,149.3L1440,128L1440,320L0,320Z"
          />
          <path
            fill="#06070a"
            d="M0,256L90,245.3C180,235,360,213,540,213.3C720,213,900,235,1080,234.7C1260,235,1350,213,1440,192L1440,320L0,320Z"
          />
        </svg>
      </div>
      {children}
    </div>
  );
}
