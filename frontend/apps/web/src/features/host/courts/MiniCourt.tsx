import React from "react";

export type CourtTone = "ready" | "live" | "expired" | "off";

const SURFACE: Record<CourtTone, { ground: string; surround: string; line: string }> = {
  ready: { ground: "#1F7A5C", surround: "#12293B", line: "#FFFFFF" },
  live: { ground: "#10A56F", surround: "#12293B", line: "#FFFFFF" },
  expired: { ground: "#B59A5B", surround: "#12293B", line: "#FFF7E0" },
  off: { ground: "#CBD5E1", surround: "#E2E8F0", line: "#F8FAFC" },
};

/** Official badminton court markings, 1 unit = 10 cm (13.4 m x 6.1 m). */
export function CourtLines({ color = "#fff", width = 1.1 }: { color?: string; width?: number }) {
  return (
    <g fill="none" stroke={color} strokeWidth={width} strokeLinecap="square">
      <rect x="0" y="0" width="134" height="61" />
      <line x1="0" y1="4.6" x2="134" y2="4.6" />
      <line x1="0" y1="56.4" x2="134" y2="56.4" />
      <line x1="47.2" y1="0" x2="47.2" y2="61" />
      <line x1="86.8" y1="0" x2="86.8" y2="61" />
      <line x1="7.6" y1="0" x2="7.6" y2="61" />
      <line x1="126.4" y1="0" x2="126.4" y2="61" />
      <line x1="0" y1="30.5" x2="47.2" y2="30.5" />
      <line x1="86.8" y1="30.5" x2="134" y2="30.5" />
    </g>
  );
}

export function MiniCourt({
  tone,
  live = false,
  className = "",
}: {
  tone: CourtTone;
  live?: boolean;
  className?: string;
}) {
  const c = SURFACE[tone];
  return (
    <svg
      viewBox="-7 -7 148 75"
      aria-hidden
      className={`block h-auto w-full rounded-lg ${className}`}
    >
      <rect x="-7" y="-7" width="148" height="75" fill={c.surround} />
      <rect x="0" y="0" width="134" height="61" fill={c.ground} />
      <CourtLines color={c.line} />
      <line x1="67" y1="-3" x2="67" y2="64" stroke="#fff" strokeWidth="2.2" />
      <circle cx="67" cy="-3" r="1.8" fill="#fff" />
      <circle cx="67" cy="64" r="1.8" fill="#fff" />

      {tone === "off" && (
        <g stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round">
          <line x1="10" y1="8" x2="124" y2="53" />
          <line x1="124" y1="8" x2="10" y2="53" />
        </g>
      )}

      {live && (
        <g>
          <circle
            cx="50"
            cy="24"
            r="3"
            fill="#fff"
            className="origin-center animate-ping [transform-box:fill-box]"
          />
          <circle cx="50" cy="24" r="3" fill="#fff" />
          <circle cx="86" cy="38" r="3" fill="#FDE68A" />
        </g>
      )}
    </svg>
  );
}
