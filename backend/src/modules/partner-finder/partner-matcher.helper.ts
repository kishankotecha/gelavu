import type { PlayerProfile } from '../../database/entities/player-profile.entity';
import type { User } from '../../database/entities/user.entity';
import {
  labelFromScore,
  snapshotFromProfile,
} from '../ratings/skill-rating.helpers';

export type VerifiedTier =
  | 'UNRATED'
  | 'BEGINNER'
  | 'AMATEUR'
  | 'INTERMEDIATE'
  | 'ADVANCED'
  | 'PRO';

export interface VerifiedSkillState {
  isRatingVerified: boolean;
  verifiedTier: VerifiedTier;
  tierIndex: number; // -1 for UNRATED, 0..4 for BEGINNER..PRO
  rating: number;
  matchesPlayed: number;
}

const TIER_INDEX: Record<VerifiedTier, number> = {
  UNRATED: -1,
  BEGINNER: 0,
  AMATEUR: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
  PRO: 4,
};

function tierFromGenuineLabel(label: string): VerifiedTier {
  if (label === 'Professional') return 'PRO';
  if (label === 'Advanced') return 'ADVANCED';
  if (label === 'Intermediate') return 'INTERMEDIATE';
  if (label === 'Amateur') return 'AMATEUR';
  return 'BEGINNER';
}

export function getVerifiedSkillState(
  profile?: PlayerProfile | null,
): VerifiedSkillState {
  const matchesPlayed = profile?.matches_played ?? 0;
  const rating = profile?.rating ?? 1200;
  const genuine = snapshotFromProfile(profile);

  if (genuine.isObserved) {
    const verifiedTier = tierFromGenuineLabel(labelFromScore(genuine.score));
    return {
      isRatingVerified: true,
      verifiedTier,
      tierIndex: TIER_INDEX[verifiedTier],
      rating,
      matchesPlayed,
    };
  }

  const isRatingVerified = matchesPlayed > 0 || Boolean(profile?.is_verified);

  if (!isRatingVerified) {
    return {
      isRatingVerified: false,
      verifiedTier: 'UNRATED',
      tierIndex: -1,
      rating,
      matchesPlayed: 0,
    };
  }

  if (rating >= 1850) return { isRatingVerified, verifiedTier: 'PRO', tierIndex: 4, rating, matchesPlayed };
  if (rating >= 1650) return { isRatingVerified, verifiedTier: 'ADVANCED', tierIndex: 3, rating, matchesPlayed };
  if (rating >= 1450) return { isRatingVerified, verifiedTier: 'INTERMEDIATE', tierIndex: 2, rating, matchesPlayed };
  if (rating >= 1250) return { isRatingVerified, verifiedTier: 'AMATEUR', tierIndex: 1, rating, matchesPlayed };
  return { isRatingVerified, verifiedTier: 'BEGINNER', tierIndex: 0, rating, matchesPlayed };
}

function isAggressiveStyle(style?: string | null) {
  return /smash|attack|power|aggress|backcourt/i.test(style || '');
}

function isControlStyle(style?: string | null) {
  return /net|control|defen|rally|drop|all[- ]?round|decept/i.test(style || '');
}

export function categoryFits(
  preferred: string[] | null | undefined,
  wanted?: string,
): boolean {
  if (!wanted?.trim()) return true;
  if (!preferred || preferred.length === 0) return true;
  const needle = wanted.toLowerCase().replace(/\(.*?\)/g, '').trim();
  return preferred.some((item) => {
    const hay = item.toLowerCase();
    return hay.includes(needle) || needle.includes(hay);
  });
}

export function evaluateCompatibility(
  me: User,
  candidate: User,
  category?: string,
): { compatible: boolean; blockReason?: string; score: number; reasons: string[] } {
  const mySkill = getVerifiedSkillState(me.player_profile);
  const candSkill = getVerifiedSkillState(candidate.player_profile);
  const myGenuine = snapshotFromProfile(me.player_profile);
  const candGenuine = snapshotFromProfile(candidate.player_profile);

  if (!categoryFits(candidate.player_profile?.preferred_categories, category)) {
    return {
      compatible: false,
      blockReason: 'This player is not looking for that doubles category.',
      score: 0,
      reasons: [],
    };
  }

  if (myGenuine.isObserved || candGenuine.isObserved) {
    if (!myGenuine.isObserved || !candGenuine.isObserved) {
      return {
        compatible: false,
        blockReason:
          'Career-rated players are suggested only with other career-rated partners.',
        score: 0,
        reasons: [],
      };
    }
    const careerGap = Math.abs(myGenuine.score - candGenuine.score);
    if (careerGap > 0.6) {
      return {
        compatible: false,
        blockReason: `Career skill gap too wide (${myGenuine.label} vs ${candGenuine.label}).`,
        score: 0,
        reasons: [],
      };
    }
  } else if (!mySkill.isRatingVerified) {
    if (candSkill.isRatingVerified && candSkill.tierIndex >= 2) {
      return {
        compatible: false,
        blockReason: 'Unrated players cannot be matched with verified Intermediate/Advanced/Pro players.',
        score: 0,
        reasons: [],
      };
    }
  } else {
    if (!candSkill.isRatingVerified && mySkill.tierIndex >= 2) {
      return {
        compatible: false,
        blockReason: 'Verified competitive players require match-proven partners.',
        score: 0,
        reasons: [],
      };
    }
    if (candSkill.isRatingVerified) {
      const eloGap = Math.abs(mySkill.rating - candSkill.rating);
      if (Math.abs(mySkill.tierIndex - candSkill.tierIndex) > 1 || eloGap > 180) {
        return {
          compatible: false,
          blockReason: `Skill gap too wide (${mySkill.rating} vs ${candSkill.rating} ELO).`,
          score: 0,
          reasons: [],
        };
      }
    }
  }

  let score = 28;
  const reasons: string[] = [];

  if (me.city_id && candidate.city_id && me.city_id === candidate.city_id) {
    score += 10;
    reasons.push('Same city');
  }

  const myArea = (me.player_profile?.area || '').trim().toLowerCase();
  const candArea = (candidate.player_profile?.area || '').trim().toLowerCase();
  if (myArea && candArea && (myArea === candArea || myArea.includes(candArea) || candArea.includes(myArea))) {
    score += 12;
    reasons.push(`Nearby (${candidate.player_profile?.area})`);
  }

  if (myGenuine.isObserved && candGenuine.isObserved) {
    const gap = Math.abs(myGenuine.score - candGenuine.score);
    score += Math.max(0, Math.round(28 * (1 - gap / 0.6)));
    reasons.push(
      `Host/partner level ${myGenuine.label} ↔ ${candGenuine.label}`,
    );
  } else if (mySkill.isRatingVerified && candSkill.isRatingVerified) {
    const eloDiff = Math.abs(mySkill.rating - candSkill.rating);
    score += Math.max(0, 18 - Math.round(eloDiff / 10));
    reasons.push(`Verified ELO Δ${eloDiff}`);
  } else if (!mySkill.isRatingVerified && !candSkill.isRatingVerified) {
    score += 8;
    reasons.push('Both newcomer-matched (0 platform matches)');
  }

  if (categoryFits(candidate.player_profile?.preferred_categories, category) && category) {
    score += 6;
    reasons.push(`Both open to ${category}`);
  }

  const myHand = me.player_profile?.dominant_hand;
  const candHand = candidate.player_profile?.dominant_hand;
  if (myHand && candHand && myHand !== candHand) {
    score += 5;
    reasons.push('Left + Right hand court coverage');
  }

  const myStyle = me.player_profile?.play_style;
  const candStyle = candidate.player_profile?.play_style;
  if (
    (isAggressiveStyle(myStyle) && isControlStyle(candStyle)) ||
    (isControlStyle(myStyle) && isAggressiveStyle(candStyle))
  ) {
    score += 5;
    reasons.push('Smasher + Net control synergy');
  }

  const rel = Number(candidate.player_profile?.reliability_score ?? 100);
  if (rel >= 95 && candSkill.matchesPlayed >= 1) {
    score += 3;
    reasons.push(`${rel.toFixed(0)}% reliable`);
  }

  return {
    compatible: true,
    score: Math.min(94, score),
    reasons,
  };
}
