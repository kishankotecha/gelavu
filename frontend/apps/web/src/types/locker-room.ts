export type RespectTagId =
  | "fair_lines"
  | "great_energy"
  | "great_partner"
  | "rally_machine"
  | "calm_pressure";

export interface RespectTag {
  id: RespectTagId;
  label: string;
  blurb: string;
}

export interface RespectProfile {
  playerId: string;
  playerName: string;
  neighbourhood: string;
  ratingCount: number;
  uniqueOpponents: number;
  badgeUnlocked: boolean;
  topTags: Array<{ id: RespectTagId; count: number }>;
  elo: number;
}

export interface TurfNeighbourhood {
  id: string;
  name: string;
  city: string;
  points: number;
  players: number;
  verifiedWins: number;
  color: string;
  crown?: boolean;
  lat: number;
  lng: number;
}

export interface LoungePhrase {
  id: string;
  label: string;
}

export interface LoungeMessage {
  id: string;
  author: string;
  phraseId?: string;
  text: string;
  at: string;
  isYou?: boolean;
}

export type LockerPillarId =
  | "respect"
  | "turf"
  | "lounge"
  | "crews"
  | "chemistry";

export interface LockerPillar {
  id: LockerPillarId;
  title: string;
  eyebrow: string;
  summary: string;
  why: string;
  status: "live" | "next" | "later";
  href: string;
}