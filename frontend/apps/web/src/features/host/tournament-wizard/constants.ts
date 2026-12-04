export const STANDARD_TIERS = new Set([
  "Open / State Level",
  "Intermediate+ (Club)",
  "Intermediate",
  "Beginner / Recreational",
  "Corporate / IT Park",
  "Age Group (U-11 to U-19)",
  "Masters 35+",
]);

export const TIER_OPTIONS = [
  { value: "Open / State Level", label: "Open / State Level", badge: "Open" },
  { value: "Intermediate+ (Club)", label: "Intermediate+ (Club)", badge: "Intermediate+" },
  { value: "Intermediate", label: "Intermediate", badge: "Intermediate" },
  { value: "Beginner / Recreational", label: "Beginner / Recreational", badge: "Beginner" },
  { value: "Corporate / IT Park", label: "Corporate / IT Park", badge: "Corporate" },
  { value: "Age Group (U-11 to U-19)", label: "Age Group (U-11 to U-19)", badge: "Junior" },
  { value: "Masters 35+", label: "Masters 35+", badge: "Veterans" },
];

export const DIVISION_CATALOGUE: {
  id: string;
  title: string;
  subtitle: string;
  code: "MD" | "XD" | "MS" | "RD" | "WS" | "40+" | "WD";
}[] = [
  { id: "Men's Doubles - BYOP", title: "Men's Doubles · BYOP", subtitle: "Bring your partner", code: "MD" },
  { id: "Mixed Doubles", title: "Mixed Doubles", subtitle: "1 male + 1 female", code: "XD" },
  { id: "Men's Singles", title: "Men's Singles", subtitle: "1v1 knockout", code: "MS" },
  { id: "Random wheel doubles", title: "Random wheel doubles", subtitle: "Solo players paired live", code: "RD" },
  { id: "Women's Singles", title: "Women's Singles", subtitle: "1v1 knockout", code: "WS" },
  { id: "Masters 40+", title: "Masters 40+", subtitle: "Veteran category", code: "40+" },
];

export const SCORING_OPTIONS = [
  { value: "Best of 3 to 21 (BWF)", label: "Best of 3 to 21 (BWF)", badge: "Standard" },
  { value: "Best of 3 to 15 (Fast Sprint)", label: "Best of 3 to 15 (Fast Sprint)", badge: "Fast" },
  { value: "Single Set to 30 (Golden Point)", label: "Single Set to 30 (Golden Point)", badge: "Sprint" },
];

export const SHUTTLECOCK_OPTIONS = [
  { value: "Yonex Aerosensa AS-30", label: "Yonex Aerosensa AS-30", badge: "Feather" },
  { value: "Yonex Aerosensa AS-50", label: "Yonex Aerosensa AS-50", badge: "Premium" },
  { value: "Li-Ning G800", label: "Li-Ning G800", badge: "Tournament" },
  { value: "Yonex Mavis 350", label: "Yonex Mavis 350", badge: "Nylon" },
];

export const AMENITY_OPTIONS = [
  "Parking",
  "Air-conditioned",
  "Changing rooms",
  "First aid",
  "Spectator gallery",
];

export type TournamentFormatCode =
  | "POOLS_KNOCKOUT"
  | "KNOCKOUT"
  | "ROUND_ROBIN"
  | "SWISS"
  | "COMPASS";

export const TOURNAMENT_FORMAT_OPTIONS: {
  value: TournamentFormatCode;
  label: string;
  badge: string;
  desc: string;
}[] = [
  {
    value: "POOLS_KNOCKOUT",
    label: "Pools + Knockout (BWF Group Stage)",
    badge: "Popular",
    desc: "Serpentine Pools (A–D) → Round-Robin → QF / SF / Final",
  },
  {
    value: "KNOCKOUT",
    label: "Knockout (Single Elimination)",
    badge: "Fast",
    desc: "BWF pole separation, top-seed Byes, 1 loss eliminates",
  },
  {
    value: "ROUND_ROBIN",
    label: "Round Robin / League",
    badge: "League",
    desc: "Every player/pair plays every other once; ranked by wins",
  },
  {
    value: "SWISS",
    label: "Swiss System",
    badge: "No Elim",
    desc: "Fixed rounds; winners play winners, zero early knockouts",
  },
  {
    value: "COMPASS",
    label: "Compass Draw (East + West)",
    badge: "2+ Matches",
    desc: "Main East bracket + West consolation for Round-1 losers",
  },
];

export interface EditSnapshot {
  title: string;
  tier: string;
  startDate: string;
  endDate: string;
  venueName: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  prizePool: number;
  champion: number;
  runnerUp: number;
  semiFinalists: number;
}
