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
  { value: "Single Set to 21 (Knockout)", label: "Single Set to 21 (Knockout)", badge: "Quick" },
  { value: "__CUSTOM__", label: "Custom format (adjust sets & points)", badge: "Custom" },
];

export const SHUTTLE_TYPES = ["Feather", "Nylon"] as const;
export type ShuttleType = (typeof SHUTTLE_TYPES)[number];

export const SHUTTLE_MODELS_BY_TYPE: Record<
  ShuttleType,
  { value: string; label: string; badge: string }[]
> = {
  Feather: [
    { value: "Yonex Aerosensa AS-30", label: "Yonex Aerosensa AS-30", badge: "BWF Grade" },
    { value: "Yonex Aerosensa AS-50", label: "Yonex Aerosensa AS-50", badge: "Pro Grade" },
    { value: "Yonex Aerosensa AS-2", label: "Yonex Aerosensa AS-2", badge: "Club" },
    { value: "Li-Ning G800 / G900", label: "Li-Ning G800 / G900", badge: "Tournament" },
    { value: "Victor Master Ace", label: "Victor Master Ace", badge: "Pro" },
    { value: "__CUSTOM__", label: "Custom feather shuttle", badge: "Custom" },
  ],
  Nylon: [
    { value: "Yonex Mavis 350", label: "Yonex Mavis 350", badge: "Popular" },
    { value: "Yonex Mavis 300", label: "Yonex Mavis 300", badge: "Club" },
    { value: "Yonex Mavis 2000", label: "Yonex Mavis 2000", badge: "Pro Nylon" },
    { value: "Li-Ning Bolt / N60", label: "Li-Ning Bolt / N60", badge: "Durable" },
    { value: "Bring Your Own Nylon", label: "Bring Your Own Nylon", badge: "Casual" },
    { value: "__CUSTOM__", label: "Custom nylon shuttle", badge: "Custom" },
  ],
};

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
  value: string;
  label: string;
  badge: string;
  desc: string;
}[] = [
  {
    value: "POOLS_KNOCKOUT",
    label: "Pools + Knockout (BWF Group Stage)",
    badge: "Popular",
    desc: "Players split into groups (A–D), play everyone in their group, top finishers advance to QF / SF / Final.",
  },
  {
    value: "KNOCKOUT",
    label: "Knockout (Single Elimination)",
    badge: "Fast",
    desc: "Win to advance, 1 loss eliminates. Top seeds are placed on opposite sides; fastest 1-day format.",
  },
  {
    value: "ROUND_ROBIN",
    label: "Round Robin / League",
    badge: "League",
    desc: "Every player or pair plays every other once. Standings decided by total wins & point difference.",
  },
  {
    value: "SWISS",
    label: "Swiss System",
    badge: "No Elim",
    desc: "Fixed number of rounds where winners face winners each round — nobody is knocked out early.",
  },
  {
    value: "COMPASS",
    label: "Compass Draw (East + West)",
    badge: "2+ Matches",
    desc: "Main bracket (East) plus consolation bracket (West) so Round-1 losers still play another match.",
  },
  {
    value: "__CUSTOM_FORMAT__",
    label: "Custom / New Format",
    badge: "Add-on",
    desc: "Need Double Elimination, Team Tie, or Box League? Define your own custom format here.",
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
