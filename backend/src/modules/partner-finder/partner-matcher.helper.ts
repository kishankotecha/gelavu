import type { PlayerProfile } from '../../database/entities/player-profile.entity';
import type { User } from '../../database/entities/user.entity';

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

export function getVerifiedSkillState(
  profile?: PlayerProfile | null,
): VerifiedSkillState {
  const matchesPlayed = profile?.matches_played ?? 0;
  const rating = profile?.rating ?? 1200;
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

export function evaluateCompatibility(
  me: User,
  candidate: User,
): { compatible: boolean; blockReason?: string; score: number; reasons: string[] } {
  const mySkill = getVerifiedSkillState(me.player_profile);
  const candSkill = getVerifiedSkillState(candidate.player_profile);

  // 1. Strict Anti-Mismatch & Verified-Play Guardrail
  if (!mySkill.isRatingVerified) {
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

  let score = 40;
  const reasons: string[] = [];

  if (me.city_id && candidate.city_id && me.city_id === candidate.city_id) {
    score += 22;
    reasons.push('Same city');
  }

  const myArea = (me.player_profile?.area || '').trim().toLowerCase();
  const candArea = (candidate.player_profile?.area || '').trim().toLowerCase();
  if (myArea && candArea && (myArea === candArea || myArea.includes(candArea) || candArea.includes(myArea))) {
    score += 18;
    reasons.push(`Nearby (${candidate.player_profile?.area})`);
  }

  if (mySkill.isRatingVerified && candSkill.isRatingVerified) {
    const eloDiff = Math.abs(mySkill.rating - candSkill.rating);
    score += Math.max(0, 15 - Math.round(eloDiff / 12));
    reasons.push(`Verified ELO Δ${eloDiff}`);
  } else if (!mySkill.isRatingVerified && !candSkill.isRatingVerified) {
    score += 10;
    reasons.push('Both newcomer-matched (0 platform matches)');
  }

  const myHand = me.player_profile?.dominant_hand;
  const candHand = candidate.player_profile?.dominant_hand;
  if (myHand && candHand && myHand !== candHand) {
    score += 8;
    reasons.push('Left + Right hand court coverage');
  }

  const myStyle = me.player_profile?.play_style;
  const candStyle = candidate.player_profile?.play_style;
  if (
    (isAggressiveStyle(myStyle) && isControlStyle(candStyle)) ||
    (isControlStyle(myStyle) && isAggressiveStyle(candStyle))
  ) {
    score += 7;
    reasons.push('Smasher + Net control synergy');
  }

  const rel = Number(candidate.player_profile?.reliability_score ?? 100);
  if (rel >= 95 && candSkill.matchesPlayed >= 1) {
    score += 4;
    reasons.push(`${rel.toFixed(0)}% reliable`);
  }

  return {
    compatible: true,
    score: Math.min(99, score),
    reasons,
  };
}
