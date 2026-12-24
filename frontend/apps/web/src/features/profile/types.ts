export type BackendPlayingLevel =
  | "BEGINNER"
  | "AMATEUR"
  | "INTERMEDIATE"
  | "ADVANCED"
  | "PRO";

export type BackendDominantHand = "RIGHT" | "LEFT";

export interface CityOption {
  id: string;
  name: string;
  slug: string;
  state: string;
}

export interface BackendPlayerProfile {
  user_id: string;
  playing_level: BackendPlayingLevel;
  play_style: string | null;
  dominant_hand: BackendDominantHand;
  area: string | null;
  preferred_categories: string[] | null;
  circuit_rank: number | null;
  rating: number;
  tournaments_played: number;
  titles_won: number;
  matches_played: number;
  matches_won: number;
  reliability_score: string | number;
  bio: string | null;
  is_verified: boolean;
  host_skill_avg?: number | null;
  host_skill_count?: number;
  partner_skill_avg?: number | null;
  partner_skill_count?: number;
  genuine_skill_score?: number | null;
  genuine_skill_source?: string;
}

export interface BackendUserProfile {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  city_id: string | null;
  roles: string[];
  active_mode: "PLAY" | "HOST";
  preferred_language: string;
  privacy_settings: Record<string, unknown> | null;
  player_profile?: BackendPlayerProfile | null;
}

export const PLAYING_LEVEL_OPTIONS: {
  id: BackendPlayingLevel;
  label: string;
  hint: string;
  band: string;
}[] = [
  { id: "BEGINNER", label: "Beginner", hint: "Learning basics & footwork", band: "1000–1199" },
  { id: "AMATEUR", label: "Amateur", hint: "Casual club & weekend games", band: "1200–1399" },
  { id: "INTERMEDIATE", label: "Intermediate", hint: "Consistent rallies & doubles rotation", band: "1400–1599" },
  { id: "ADVANCED", label: "Advanced", hint: "Competitive open & district draws", band: "1600–1799" },
  { id: "PRO", label: "Pro", hint: "State / national ranked circuit", band: "1800+" },
];

export const PREFERRED_CATEGORY_OPTIONS = [
  "Singles",
  "Men's Doubles",
  "Women's Doubles",
  "Mixed Doubles",
] as const;
