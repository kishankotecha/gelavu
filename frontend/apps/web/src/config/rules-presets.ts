export interface RulePreset {
  id: string;
  name: string;
  pointsPerSet: number;
  maxPoints: number;
  totalSets: number;
  winByTwo: boolean;
  description: string;
}

export const RULES_PRESETS: Record<string, RulePreset[]> = {
  BADMINTON: [
    {
      id: "badminton-standard-21",
      name: "BWF Standard (Best of 3 x 21 Points)",
      pointsPerSet: 21,
      maxPoints: 30,
      totalSets: 3,
      winByTwo: true,
      description: "Official BWF rally point scoring to 21 points, golden point cap at 30.",
    },
    {
      id: "badminton-short-15",
      name: "Fast Format (Best of 3 x 15 Points)",
      pointsPerSet: 15,
      maxPoints: 21,
      totalSets: 3,
      winByTwo: true,
      description: "Fast-paced knockout format to 15 points, max cap at 21.",
    },
    {
      id: "badminton-single-30",
      name: "Single Set to 30 Points",
      pointsPerSet: 30,
      maxPoints: 30,
      totalSets: 1,
      winByTwo: false,
      description: "Sudden death 30 points single set with switch at 15.",
    },
  ],
  PICKLEBALL: [
    {
      id: "pickleball-11",
      name: "Standard 11 Points (Side-out Scoring)",
      pointsPerSet: 11,
      maxPoints: 15,
      totalSets: 3,
      winByTwo: true,
      description: "Official USA Pickleball rule: points scored only on serve to 11, win by 2.",
    },
    {
      id: "pickleball-rally-15",
      name: "Rally Scoring to 15",
      pointsPerSet: 15,
      maxPoints: 17,
      totalSets: 1,
      winByTwo: true,
      description: "Point on every rally, faster rotation for league schedules.",
    },
  ],
  PADEL: [
    {
      id: "padel-best-of-3",
      name: "FIP Standard (Best of 3 Sets × 6 Games)",
      pointsPerSet: 6,
      maxPoints: 7,
      totalSets: 3,
      winByTwo: true,
      description: "Golden point at 40-40, 7-point tiebreak at 6-6.",
    },
    {
      id: "padel-pro-set-9",
      name: "Pro-Set to 9 Games",
      pointsPerSet: 9,
      maxPoints: 9,
      totalSets: 1,
      winByTwo: false,
      description: "Fast club format: first pair to 9 games wins.",
    },
  ],
  TABLE_TENNIS: [
    {
      id: "tt-11-bo5",
      name: "ITTF Standard (Best of 5 × 11 Points)",
      pointsPerSet: 11,
      maxPoints: 21,
      totalSets: 5,
      winByTwo: true,
      description: "2 serves each, win by 2 points per game.",
    },
  ],
  TENNIS: [
    {
      id: "tennis-short-sets",
      name: "Fast4 / Short Sets (Best of 3 × 4 Games)",
      pointsPerSet: 4,
      maxPoints: 5,
      totalSets: 3,
      winByTwo: false,
      description: "No-ad scoring with tiebreak at 3-3 for weekend draws.",
    },
    {
      id: "tennis-pro-set-8",
      name: "Pro-Set to 8 Games",
      pointsPerSet: 8,
      maxPoints: 9,
      totalSets: 1,
      winByTwo: false,
      description: "Single pro-set to 8 games, 7-point tiebreak at 7-7.",
    },
  ],
  SQUASH: [
    {
      id: "squash-par-11",
      name: "PSA PAR-11 (Best of 5 × 11 Points)",
      pointsPerSet: 11,
      maxPoints: 15,
      totalSets: 5,
      winByTwo: true,
      description: "Point-a-rally scoring to 11, win by 2.",
    },
  ],
  BOX_CRICKET: [
    {
      id: "box-cricket-6-overs",
      name: "Turf 6-Over Knockout (6v6 / 8v8)",
      pointsPerSet: 6,
      maxPoints: 999,
      totalSets: 1,
      winByTwo: false,
      description: "6 overs per innings, highest total runs wins; Super Over on tie.",
    },
    {
      id: "box-cricket-8-overs",
      name: "Turf 8-Over League",
      pointsPerSet: 8,
      maxPoints: 999,
      totalSets: 1,
      winByTwo: false,
      description: "8 overs per innings with 2-over powerplay.",
    },
  ],
  FUTSAL: [
    {
      id: "futsal-2x15",
      name: "5s / 7s Turf (2 × 15 Min Halves)",
      pointsPerSet: 15,
      maxPoints: 99,
      totalSets: 2,
      winByTwo: false,
      description: "Total goals across two 15-minute halves; penalties on tie.",
    },
  ],
  BASKETBALL_3X3: [
    {
      id: "bb-3x3-21",
      name: "FIBA 3x3 (First to 21 pts or 10 Min)",
      pointsPerSet: 21,
      maxPoints: 25,
      totalSets: 1,
      winByTwo: false,
      description: "1s & 2s scoring; first team to 21 points or highest after 10 min.",
    },
  ],
  VOLLEYBALL: [
    {
      id: "vb-25-bo3",
      name: "FIVB Rally (Best of 3 × 25 Points)",
      pointsPerSet: 25,
      maxPoints: 35,
      totalSets: 3,
      winByTwo: true,
      description: "Sets 1–2 to 25 points, deciding set 3 to 15 points.",
    },
  ],
};
