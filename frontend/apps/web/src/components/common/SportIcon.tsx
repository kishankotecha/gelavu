import React from "react";
import type { SportType } from "@/types";

export function SportIcon({
  sport,
  className = "w-[18px] h-[18px]",
}: {
  sport: SportType;
  className?: string;
}) {
  switch (sport) {
    case "BADMINTON":
      // Classic Shuttlecock: cork base + flared feather skirt
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M9.5 18.5a2.8 2.8 0 0 0 4 0l1.2-1.2-4-4-1.2 1.2a2.8 2.8 0 0 0 0 4Z" fill="currentColor" />
          <path d="M10.7 13.3 15 4l3.5 1.8-2.8 8.7M12.2 14.8 20 8.5 18.5 5.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.8 11.2 16.5 6.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "PICKLEBALL":
      // Paddle + perforated ball with holes
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="2.5" width="10.5" height="12.5" rx="4.5" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9.25 15v6.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="18.2" cy="14.5" r="3.3" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="17.3" cy="13.8" r="0.6" fill="currentColor" />
          <circle cx="19.2" cy="14.2" r="0.6" fill="currentColor" />
          <circle cx="18" cy="15.6" r="0.6" fill="currentColor" />
        </svg>
      );
    case "PADEL":
      // Teardrop perforated padel racket
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 2.5c-4.2 0-7 3.2-7 7.2 0 3.2 2.3 5.5 4.8 6.3h4.4c2.5-.8 4.8-3.1 4.8-6.3 0-4-2.8-7.2-7-7.2Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="10" cy="8" r="0.85" fill="currentColor" />
          <circle cx="14" cy="8" r="0.85" fill="currentColor" />
          <circle cx="12" cy="10.5" r="0.85" fill="currentColor" />
          <circle cx="10" cy="12.5" r="0.85" fill="currentColor" />
          <circle cx="14" cy="12.5" r="0.85" fill="currentColor" />
          <path d="M12 16v5.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case "TABLE_TENNIS":
      // Classic round ping-pong bat + handle + small ball
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="10" cy="9.5" r="6.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" />
          <path d="m14.8 14.3 4.8 4.8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <circle cx="19" cy="5.5" r="2.2" fill="currentColor" />
        </svg>
      );
    case "TENNIS":
      // Oval strung racket + tennis ball
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="10" cy="9.5" rx="5.5" ry="6.8" transform="rotate(-25 10 9.5)" stroke="currentColor" strokeWidth="1.8" />
          <path d="M6.5 8.5h7M7.5 11.5h6M9.5 4.5v10" stroke="currentColor" strokeWidth="1" opacity="0.7" />
          <path d="m14 15.2 4.5 5.3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="18.5" cy="7.5" r="2.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case "SQUASH":
      // Elongated teardrop squash racket + ball
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M11.5 2.5C8 2.5 6 5.4 6 9c0 3.2 2.2 5.4 4.2 6.8l1.3 1.2 1.3-1.2C14.8 14.4 17 12.2 17 9c0-3.6-2-6.5-5.5-6.5Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.8" />
          <path d="M11.5 17v4.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="19" cy="17.5" r="2" fill="currentColor" />
        </svg>
      );
    case "BOX_CRICKET":
      // Cricket stumps + bails + angled cricket bat
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 6v14M8.5 6v14M12 6v14M4.5 6h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="m16.5 4 3.5 3.5-5.2 7.8-2.8-2.8L16.5 4Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="19" cy="18.5" r="2" fill="currentColor" />
        </svg>
      );
    case "FUTSAL":
      // Soccer / Football
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <polygon points="12,7.5 16,10.4 14.5,15 9.5,15 8,10.4" fill="currentColor" />
          <path d="M12 3v4.5M20.5 9.5l-4.5.9M17.5 19.2 14.5 15M6.5 19.2 9.5 15M3.5 9.5l4.5.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "BASKETBALL_3X3":
      // Basketball seams
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 12h18M12 3v18M5.8 5.8a9 9 0 0 1 0 12.4M18.2 5.8a9 9 0 0 0 0 12.4" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "VOLLEYBALL":
      // Volleyball curved panels
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 12c0-4 2-7 5-8.2M12 12c3.5 2 5.5 5 5.2 8.2M12 12c-3.5 2-6.5 1.5-8.5-1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}
