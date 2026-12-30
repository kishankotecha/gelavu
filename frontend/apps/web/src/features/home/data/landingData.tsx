import React from "react";

export interface MarqueeFeature {
  tag: string;
  label: string;
  renderSvg: (uid: string) => React.ReactNode;
}

export interface PillarItem {
  id: string;
  rail: string;
  title: string;
  body: string;
  chips: string[];
}

export const MARQUEE_FEATURES: MarqueeFeature[] = [
  {
    tag: "REGISTRATION",
    label: "Sports Event Registration",
    renderSvg: (uid) => (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`nh-g1-${uid}`} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.55" stopColor="#c5cad2" />
            <stop offset="1" stopColor="#ffc300" />
          </linearGradient>
        </defs>
        <rect x="8" y="10" width="48" height="44" rx="12" fill={`url(#nh-g1-${uid})`} fillOpacity="0.14" stroke={`url(#nh-g1-${uid})`} strokeWidth="2.4" />
        <path d="M8 22h48" stroke={`url(#nh-g1-${uid})`} strokeWidth="2.2" />
        <rect x="18" y="5" width="5" height="10" rx="2.5" fill="#ffc300" />
        <rect x="41" y="5" width="5" height="10" rx="2.5" fill="#ffc300" />
        <path d="m22 37 6.5 6.5L43 29" stroke="#6dff9c" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    tag: "FIXTURES",
    label: "Automated Bracket Maker",
    renderSvg: (uid) => (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`nh-g2-${uid}`} x1="6" y1="10" x2="58" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#ffc300" />
          </linearGradient>
        </defs>
        <rect x="6" y="10" width="16" height="12" rx="4" fill="#ffffff" fillOpacity="0.16" stroke="#ffffff" strokeWidth="2.2" />
        <rect x="6" y="42" width="16" height="12" rx="4" fill="#ffffff" fillOpacity="0.16" stroke="#ffffff" strokeWidth="2.2" />
        <path d="M22 16h11v32H22M33 32h11" stroke={`url(#nh-g2-${uid})`} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="51" cy="32" r="8" fill="#ffc300" fillOpacity="0.22" stroke="#ffc300" strokeWidth="2.6" />
        <path d="m51 27.5 1.4 2.8 3.1.4-2.2 2.2.5 3.1-2.8-1.5-2.8 1.5.5-3.1-2.2-2.2 3.1-.4Z" fill="#ffc300" />
      </svg>
    ),
  },
  {
    tag: "SCORING",
    label: "Live Court Scoreboard",
    renderSvg: () => (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect x="6" y="12" width="52" height="40" rx="10" fill="#ffffff" fillOpacity="0.1" stroke="#eef0f3" strokeWidth="2.4" />
        <line x1="32" y1="12" x2="32" y2="52" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="2" />
        <rect x="12" y="21" width="14" height="22" rx="4" fill="#ffc300" fillOpacity="0.2" stroke="#ffc300" strokeWidth="2.2" />
        <rect x="38" y="21" width="14" height="22" rx="4" fill="#6dff9c" fillOpacity="0.18" stroke="#6dff9c" strokeWidth="2.2" />
        <circle cx="50" cy="12" r="5" fill="#6dff9c" />
      </svg>
    ),
  },
  {
    tag: "PAYOUTS",
    label: "UPI Prize Pool Escrow",
    renderSvg: (uid) => (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`nh-g4-${uid}`} x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffc300" />
            <stop offset="1" stopColor="#ff8c00" />
          </linearGradient>
        </defs>
        <path d="M32 6 10 15v16c0 13.5 9.2 23.8 22 27 12.8-3.2 22-13.5 22-27V15L32 6Z" fill={`url(#nh-g4-${uid})`} fillOpacity="0.16" stroke={`url(#nh-g4-${uid})`} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M23 22h18M23 29h18M29 22c4.4 0 6.8 2 6.8 5.1 0 3.3-2.6 5.6-7.4 5.6H24l10.8 11.8" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    tag: "OFFICIATING",
    label: "QR & AI Match Umpire",
    renderSvg: () => (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M10 20v-6a4 4 0 0 1 4-4h6M44 10h6a4 4 0 0 1 4 4v6M10 44v6a4 4 0 0 0 4 4h6M44 54h6a4 4 0 0 0 4-4v-6" stroke="#eef0f3" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="18" y="18" width="11" height="11" rx="2.5" fill="#ffffff" />
        <rect x="35" y="18" width="11" height="11" rx="2.5" fill="#ffc300" />
        <rect x="18" y="35" width="11" height="11" rx="2.5" fill="#6dff9c" />
        <path d="M36 36h9v9h-5" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    tag: "ALL SPORTS",
    label: "Multi-Sport Club League",
    renderSvg: () => (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="23" fill="#ffffff" fillOpacity="0.08" stroke="#eef0f3" strokeWidth="2.4" />
        <ellipse cx="32" cy="32" rx="10" ry="23" stroke="#ffc300" strokeWidth="2.2" />
        <path d="M9 32h46M14 19c10 4.5 26 4.5 36 0M14 45c10-4.5 26-4.5 36 0" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="2" />
      </svg>
    ),
  },
  {
    tag: "DRAWS",
    label: "Live Picker Wheel Draw",
    renderSvg: () => (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="34" r="21" fill="#ffc300" fillOpacity="0.12" stroke="#eef0f3" strokeWidth="2.6" />
        <path d="M32 13v42M11 34h42M17.2 19.2l29.6 29.6M46.8 19.2 17.2 48.8" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1.8" />
        <circle cx="32" cy="34" r="6" fill="#ffc300" />
        <path d="m32 4-5.5 9h11L32 4Z" fill="#6dff9c" />
      </svg>
    ),
  },
  {
    tag: "FORMATS",
    label: "Knockout & Pool Fixtures",
    renderSvg: () => (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect x="8" y="10" width="20" height="20" rx="5" fill="#ffffff" fillOpacity="0.14" stroke="#eef0f3" strokeWidth="2.2" />
        <rect x="8" y="34" width="20" height="20" rx="5" fill="#ffffff" fillOpacity="0.14" stroke="#eef0f3" strokeWidth="2.2" />
        <path d="M28 20h10l7 12-7 12H28M45 32h11" stroke="#ffc300" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="56" cy="32" r="4.5" fill="#6dff9c" />
      </svg>
    ),
  },
];

export const PILLARS: PillarItem[] = [
  {
    id: "tournaments",
    rail: "Tournaments",
    title: "Online Tournament Registration",
    body: "Launch Public Circuit opens or Private Rooms in 2 minutes. Automated slot caps, waitlists, and instant UPI checkout.",
    chips: [
      "Public & Private Rooms",
      "Multi-sport divisions",
      "Auto slot caps",
      "1-tap player check-in",
    ],
  },
  {
    id: "umpire",
    rail: "AI Umpire",
    title: "Court QR & Live Scoring",
    body: "Scan a court QR to score point-by-point with AI voice assist. Zero app installs, live spectator sync.",
    chips: [
      "One-scan court QR",
      "AI voice scoring",
      "Live scoreboard sync",
      "Verified umpire logs",
    ],
  },
  {
    id: "draws",
    rail: "Live Draws",
    title: "Automated Bracket Generator",
    body: "Run live picker-wheel draws or seeded pools, knockout, and Swiss fixtures that advance automatically.",
    chips: [
      "Live picker-wheel draw",
      "Pools, Knockout & Swiss",
      "Auto-advancing brackets",
      "Instant champion cards",
    ],
  },
  {
    id: "escrow",
    rail: "Escrow",
    title: "100% UPI Escrow Payouts",
    body: "Every entry fee clears through Razorpay escrow. Players get refund protection; hosts get clean UTR settlements.",
    chips: [
      "Razorpay UPI escrow",
      "UTR-backed payouts",
      "Split-pay doubles",
      "Dispute protection",
    ],
  },
];
