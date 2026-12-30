import type { SportType } from "@/types";

export interface SportMeta {
  code: SportType;
  label: string;
  icon: string;
  group: "RACKET" | "TURF" | "TEAM";
  venueUnitLabel: string;
  defaultTitleSample: string;
  defaultCategories: string[];
  equipmentOptions: string[];
  scoringSummary: string;
  recommendedFormat: "KNOCKOUT" | "POOLS_KNOCKOUT" | "ROUND_ROBIN" | "SWISS";
}

export const SPORT_CATALOG: Record<SportType, SportMeta> = {
  BADMINTON: {
    code: "BADMINTON",
    label: "Badminton",
    icon: "🏸",
    group: "RACKET",
    venueUnitLabel: "Courts",
    defaultTitleSample: "Bengaluru City Badminton Grand Slam 2026",
    defaultCategories: ["Men's Singles", "Women's Singles", "Men's Doubles", "Mixed Doubles"],
    equipmentOptions: ["Yonex Aerosensa 30 (Feather)", "Yonex Mavis 350 (Nylon)", "Li-Ning G600 (Feather)"],
    scoringSummary: "Best of 3 × 21 pts (rally point)",
    recommendedFormat: "KNOCKOUT",
  },
  PICKLEBALL: {
    code: "PICKLEBALL",
    label: "Pickleball",
    icon: "🏓",
    group: "RACKET",
    venueUnitLabel: "Courts",
    defaultTitleSample: "Bengaluru Pickleball Open 2026",
    defaultCategories: ["Men's Singles", "Women's Singles", "Men's Doubles", "Mixed Doubles"],
    equipmentOptions: ["Franklin X-40 (Outdoor)", "Dura Fast 40", "Onix Fuse Indoor"],
    scoringSummary: "Best of 3 × 11 pts (win by 2)",
    recommendedFormat: "POOLS_KNOCKOUT",
  },
  PADEL: {
    code: "PADEL",
    label: "Padel",
    icon: "🎾",
    group: "RACKET",
    venueUnitLabel: "Padel Courts",
    defaultTitleSample: "Club Padel Doubles Cup 2026",
    defaultCategories: ["Men's Doubles", "Women's Doubles", "Mixed Doubles"],
    equipmentOptions: ["Head Padel Pro S", "Bullpadel Premium Pro", "Babolat Court"],
    scoringSummary: "Best of 3 sets × 6 games (Golden Point)",
    recommendedFormat: "POOLS_KNOCKOUT",
  },
  TABLE_TENNIS: {
    code: "TABLE_TENNIS",
    label: "Table Tennis",
    icon: "🏓",
    group: "RACKET",
    venueUnitLabel: "Tables",
    defaultTitleSample: "City Table Tennis Masters 2026",
    defaultCategories: ["Men's Singles", "Women's Singles", "Men's Doubles", "U-19 Singles"],
    equipmentOptions: ["DHS D40+ 3-Star", "Butterfly R40+ 3-Star", "Stag Supreme 3-Star"],
    scoringSummary: "Best of 5 × 11 pts",
    recommendedFormat: "KNOCKOUT",
  },
  TENNIS: {
    code: "TENNIS",
    label: "Tennis",
    icon: "🎾",
    group: "RACKET",
    venueUnitLabel: "Tennis Courts",
    defaultTitleSample: "Weekend Hardcourt Tennis Open 2026",
    defaultCategories: ["Men's Singles", "Women's Singles", "Men's Doubles", "Mixed Doubles"],
    equipmentOptions: ["Wilson US Open", "Head Tour XT", "Babolat Team All Court"],
    scoringSummary: "Short sets (Fast4) or Pro-Set to 8",
    recommendedFormat: "KNOCKOUT",
  },
  SQUASH: {
    code: "SQUASH",
    label: "Squash",
    icon: "🥎",
    group: "RACKET",
    venueUnitLabel: "Squash Courts",
    defaultTitleSample: "Metro Squash Classic 2026",
    defaultCategories: ["Men's Singles", "Women's Singles", "Open Singles"],
    equipmentOptions: ["Dunlop Pro Double Yellow Dot", "Dunlop Competition Single Yellow"],
    scoringSummary: "Best of 5 × 11 pts (PAR-11)",
    recommendedFormat: "KNOCKOUT",
  },
  BOX_CRICKET: {
    code: "BOX_CRICKET",
    label: "Box Cricket",
    icon: "🏏",
    group: "TURF",
    venueUnitLabel: "Turfs",
    defaultTitleSample: "Saturday Night Turf Box Cricket Cup 2026",
    defaultCategories: ["6v6 Turf Open", "8v8 Corporate Cup", "Under-23 Turf"],
    equipmentOptions: ["Vicky Hard Tennis Ball", "Nivia Heavy Turf Ball", "Cosco Light Tennis"],
    scoringSummary: "6 or 8 Overs/Innings (Runs / Wickets)",
    recommendedFormat: "POOLS_KNOCKOUT",
  },
  FUTSAL: {
    code: "FUTSAL",
    label: "Futsal / 5s",
    icon: "⚽",
    group: "TURF",
    venueUnitLabel: "Turfs",
    defaultTitleSample: "Midnight 5s Futsal Championship 2026",
    defaultCategories: ["5v5 Turf Open", "7v7 Weekend Cup", "Mixed 5s"],
    equipmentOptions: ["Nivia Shining Star Size 4", "Nike Maestro Futsal", "Kipsta Low-Bounce"],
    scoringSummary: "2 × 15 min halves (Goals + Penalties)",
    recommendedFormat: "POOLS_KNOCKOUT",
  },
  BASKETBALL_3X3: {
    code: "BASKETBALL_3X3",
    label: "3x3 Basketball",
    icon: "🏀",
    group: "TEAM",
    venueUnitLabel: "Half-Courts",
    defaultTitleSample: "Street Hoops 3x3 Jam 2026",
    defaultCategories: ["Men's 3x3 Open", "Women's 3x3 Open", "U-21 Street 3x3"],
    equipmentOptions: ["Wilson FIBA 3x3 Official", "Spalding TF-33"],
    scoringSummary: "First to 21 pts or 10 min clock",
    recommendedFormat: "POOLS_KNOCKOUT",
  },
  VOLLEYBALL: {
    code: "VOLLEYBALL",
    label: "Volleyball",
    icon: "🏐",
    group: "TEAM",
    venueUnitLabel: "Courts",
    defaultTitleSample: "Floodlight 6s Volleyball League 2026",
    defaultCategories: ["Men's 6v6 Open", "Women's 6v6 Open", "Mixed 6s"],
    equipmentOptions: ["Mikasa V200W", "Cosco Acclaim Leather", "Nivia Spikester"],
    scoringSummary: "Best of 3 × 25 pts (Set 3 to 15)",
    recommendedFormat: "POOLS_KNOCKOUT",
  },
};

export const SPORT_LIST: SportMeta[] = Object.values(SPORT_CATALOG);
