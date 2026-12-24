import { cryptoShuffle } from './tournament-fixtures.helpers';

export interface PairablePlayer {
  name: string;
  phone?: string;
  skillLevel?: string;
  genuineScore?: number;
  genuineSource?: string;
  observed?: boolean;
}

export interface FormedPair {
  id: string;
  name: string;
  players: string;
  skillNote: string;
}

const BAND_ORDER = [
  'UNRATED',
  'BEGINNER',
  'AMATEUR',
  'INTERMEDIATE',
  'ADVANCED',
  'PROFESSIONAL',
];

function bandOf(player: PairablePlayer): string {
  if (!player.observed) return 'UNRATED';
  const score = Number(player.genuineScore ?? 0);
  if (score >= 4.5) return 'PROFESSIONAL';
  if (score >= 3.5) return 'ADVANCED';
  if (score >= 2.5) return 'INTERMEDIATE';
  if (score >= 1.5) return 'AMATEUR';
  return 'BEGINNER';
}

/**
 * Random within a genuine skill band, then leftover players from neighbouring bands.
 * Pairing stays impartial inside a band while avoiding Beginner + Pro accidents.
 */
export function pairPlayersByGenuineSkill(players: PairablePlayer[]): FormedPair[] {
  const remaining = players.filter((p) => p.name?.trim());
  const buckets = new Map<string, PairablePlayer[]>();
  for (const band of BAND_ORDER) buckets.set(band, []);
  for (const p of remaining) {
    buckets.get(bandOf(p))!.push(p);
  }

  const leftovers: PairablePlayer[] = [];
  const pairs: FormedPair[] = [];
  let pairNo = 1;

  const pushPair = (a: PairablePlayer, b?: PairablePlayer) => {
    const note = b
      ? skillNote(a, b)
      : 'Solo bye — odd player left after skill-banded shuffle';
    pairs.push({
      id: `pair-${pairNo++}`,
      name: b ? `${a.name} & ${b.name}` : `${a.name} (Wildcard / Solo Bye)`,
      players: b ? `${a.name} + ${b.name}` : a.name,
      skillNote: note,
    });
  };

  for (const band of BAND_ORDER) {
    const shuffled = cryptoShuffle(buckets.get(band) ?? []);
    for (let i = 0; i < shuffled.length; i += 2) {
      if (shuffled[i + 1]) pushPair(shuffled[i], shuffled[i + 1]);
      else leftovers.push(shuffled[i]);
    }
  }

  const sortedLeftovers = [...leftovers].sort(
    (a, b) => Number(a.genuineScore ?? 0) - Number(b.genuineScore ?? 0),
  );
  const shuffledLeftovers = cryptoShuffle(sortedLeftovers);
  // Keep leftover pairing close in skill: sort by score after a light shuffle of equals.
  shuffledLeftovers.sort(
    (a, b) => Number(a.genuineScore ?? 0) - Number(b.genuineScore ?? 0),
  );

  for (let i = 0; i < shuffledLeftovers.length; i += 2) {
    pushPair(shuffledLeftovers[i], shuffledLeftovers[i + 1]);
  }

  return pairs;
}

function skillNote(a: PairablePlayer, b: PairablePlayer): string {
  const aLabel = a.skillLevel || (a.observed ? 'Rated' : 'Unrated');
  const bLabel = b.skillLevel || (b.observed ? 'Rated' : 'Unrated');
  const gap = Math.abs(Number(a.genuineScore ?? 0) - Number(b.genuineScore ?? 0));
  if (!a.observed && !b.observed) {
    return 'Both still unrated by hosts — paired randomly among newcomers';
  }
  if (gap <= 0.6) {
    return `Close genuine level (${aLabel} + ${bLabel})`;
  }
  return `Nearest available levels (${aLabel} + ${bLabel})`;
}
