import {
  PlayingLevel,
  type PlayerProfile,
} from '../../database/entities/player-profile.entity';

export type GenuineSkillSource = 'HOST' | 'PARTNER' | 'MIXED' | 'SELF';

export type PlayoSkillLabel =
  | 'Beginner'
  | 'Amateur'
  | 'Intermediate'
  | 'Advanced'
  | 'Professional';

export const SKILL_SCORE_LABELS: Record<number, PlayoSkillLabel> = {
  1: 'Beginner',
  2: 'Amateur',
  3: 'Intermediate',
  4: 'Advanced',
  5: 'Professional',
};

const LEVEL_TO_SCORE: Record<PlayingLevel, number> = {
  [PlayingLevel.BEGINNER]: 1,
  [PlayingLevel.AMATEUR]: 2,
  [PlayingLevel.INTERMEDIATE]: 3,
  [PlayingLevel.ADVANCED]: 4,
  [PlayingLevel.PRO]: 5,
};

export interface GenuineSkillSnapshot {
  score: number;
  source: GenuineSkillSource;
  label: PlayoSkillLabel;
  hostAvg: number | null;
  hostCount: number;
  partnerAvg: number | null;
  partnerCount: number;
  isObserved: boolean;
}

export function scoreFromPlayingLevel(level?: PlayingLevel | string | null): number {
  if (!level) return 1;
  return LEVEL_TO_SCORE[level as PlayingLevel] ?? 1;
}

export function labelFromScore(score: number): PlayoSkillLabel {
  if (score >= 4.5) return 'Professional';
  if (score >= 3.5) return 'Advanced';
  if (score >= 2.5) return 'Intermediate';
  if (score >= 1.5) return 'Amateur';
  return 'Beginner';
}

export function bandFromScore(score: number, observed: boolean): string {
  if (!observed) return 'UNRATED';
  return labelFromScore(score).toUpperCase();
}

export function blendGenuineSkill(
  hostAvg: number | null,
  hostCount: number,
  partnerAvg: number | null,
  partnerCount: number,
  selfScore: number,
): { score: number; source: GenuineSkillSource } {
  if (hostCount > 0 && partnerCount > 0 && hostAvg != null && partnerAvg != null) {
    return {
      score: round2(0.7 * hostAvg + 0.3 * partnerAvg),
      source: 'MIXED',
    };
  }
  if (hostCount > 0 && hostAvg != null) {
    return { score: round2(hostAvg), source: 'HOST' };
  }
  if (partnerCount > 0 && partnerAvg != null) {
    return { score: round2(partnerAvg), source: 'PARTNER' };
  }
  return { score: round2(selfScore), source: 'SELF' };
}

export function snapshotFromProfile(
  profile?: PlayerProfile | null,
): GenuineSkillSnapshot {
  const hostCount = profile?.host_skill_count ?? 0;
  const partnerCount = profile?.partner_skill_count ?? 0;
  const hostAvg =
    hostCount > 0 && profile?.host_skill_avg != null
      ? Number(profile.host_skill_avg)
      : null;
  const partnerAvg =
    partnerCount > 0 && profile?.partner_skill_avg != null
      ? Number(profile.partner_skill_avg)
      : null;
  const selfScore = scoreFromPlayingLevel(profile?.playing_level);
  const blended = blendGenuineSkill(
    hostAvg,
    hostCount,
    partnerAvg,
    partnerCount,
    selfScore,
  );
  const isObserved = blended.source !== 'SELF';
  return {
    score: blended.score,
    source: blended.source,
    label: labelFromScore(blended.score),
    hostAvg,
    hostCount,
    partnerAvg,
    partnerCount,
    isObserved,
  };
}

export function clampSkillScore(value: number): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 3;
  return Math.min(5, Math.max(1, n));
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
