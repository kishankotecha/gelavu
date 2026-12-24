export interface PartnerMatchCandidate {
  id: string;
  name: string;
  avatarUrl?: string | null;
  cityName: string;
  area?: string | null;
  dominantHand: "RIGHT" | "LEFT";
  playStyle?: string | null;
  preferredCategories: string[];
  reliabilityScore: number;
  rating: number;
  matchesPlayed: number;
  verifiedTier: string;
  isRatingVerified: boolean;
  hostSkillAvg?: number | null;
  hostSkillCount?: number;
  genuineSkillLabel?: string;
  genuineSkillSource?: string;
  compatibilityScore: number;
  aiReasons: string[];
  pendingRequestId?: string | null;
}

export interface PartnerSkillSummary {
  isRatingVerified: boolean;
  verifiedTier: string;
  rating: number;
  matchesPlayed: number;
}
