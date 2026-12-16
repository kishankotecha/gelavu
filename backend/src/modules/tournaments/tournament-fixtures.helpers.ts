import { createHash, randomBytes, randomInt } from 'crypto';
import { DrawTeamInputDto } from './dto/fixtures.dto';

export interface GeneratedMatch {
  id: string;
  round: string;
  poolName?: string;
  matchNumber: number;
  team1: string;
  team2: string;
  seed1?: number;
  seed2?: number;
  score: string;
  court: string;
  time: string;
  status: 'UPCOMING' | 'LIVE' | 'COMPLETED';
  winner?: string;
  issueReason?: string;
  qrToken?: string;
  qrCode?: string;
  qrExpired?: boolean;
  qrClaimed?: boolean;
  claimedByDeviceId?: string | null;
  claimedAt?: string | null;
  assignedUmpireName?: string;
  assignedUmpireUserId?: string;
  umpireHistory?: Array<{
    umpireName: string;
    umpireUserId?: string;
    action: 'CLAIMED' | 'TRANSFERRED' | 'COMPLETED';
    at: string;
  }>;
  t1Score?: number;
  t2Score?: number;
  servingSide?: 1 | 2;
  pointsPerSet?: 11 | 15 | 21;
  bestOfSets?: 1 | 3;
  pointHistory?: Array<{ t1: number; t2: number; server: 1 | 2 }>;
}

export function createMatchQrCredentials(matchNumber: number) {
  const codeSuffix = randomBytes(2).toString('hex').toUpperCase();
  return {
    qrToken: randomBytes(12).toString('hex'),
    qrCode: `M${matchNumber}-${codeSuffix}`,
    qrExpired: false,
  };
}

export interface GeneratedPool {
  name: string;
  teams: Array<{ id: string; name: string; seed: number }>;
}

/** Cryptographically unbiased Fisher-Yates shuffle */
export function cryptoShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createFairnessProof(payload: unknown) {
  const verifiableSeed = `0x${randomBytes(12).toString('hex')}`;
  const proofHash = createHash('sha256')
    .update(JSON.stringify({ verifiableSeed, payload }))
    .digest('hex');
  return { verifiableSeed, proofHash };
}

/** Assign impartial seeds: ranked/past-seeded first, remaining shuffled */
export function buildSeededOrder(
  teams: DrawTeamInputDto[],
  pastTopNames: string[],
): Array<{ id: string; name: string; seed: number }> {
  const pastRankMap = new Map<string, number>();
  pastTopNames.forEach((n, idx) => pastRankMap.set(n.toLowerCase(), idx + 1));

  const ranked: Array<{ team: DrawTeamInputDto; rank: number }> = [];
  const unranked: DrawTeamInputDto[] = [];

  for (const t of teams) {
    const pastRank = pastRankMap.get(t.name.toLowerCase());
    if (pastRank !== undefined) {
      ranked.push({ team: t, rank: pastRank });
    } else if (t.seed && t.seed > 0) {
      ranked.push({ team: t, rank: t.seed + 100 });
    } else if (t.rating && t.rating > 0) {
      ranked.push({ team: t, rank: 10000 - t.rating });
    } else {
      unranked.push(t);
    }
  }

  ranked.sort((a, b) => a.rank - b.rank);
  const shuffledUnranked = cryptoShuffle(unranked);
  return [...ranked.map((r) => r.team), ...shuffledUnranked].map((t, idx) => ({
    id: t.id,
    name: t.name,
    seed: idx + 1,
  }));
}

/** Serpentine distribution into pools (A, B, C, D...) + round-robin + knockout */
export function buildPoolsAndKnockout(
  seeded: Array<{ id: string; name: string; seed: number }>,
  requestedPools?: number,
): { pools: GeneratedPool[]; matches: GeneratedMatch[] } {
  const poolCount = Math.max(
    2,
    Math.min(8, requestedPools || (seeded.length >= 12 ? 4 : 2)),
  );
  const poolNames = 'ABCDEFGH'.split('').slice(0, poolCount);
  const pools: GeneratedPool[] = poolNames.map((l) => ({
    name: `Pool ${l}`,
    teams: [],
  }));

  seeded.forEach((team, idx) => {
    const row = Math.floor(idx / poolCount);
    const col = idx % poolCount;
    const poolIdx = row % 2 === 0 ? col : poolCount - 1 - col;
    pools[poolIdx].teams.push(team);
  });

  const matches: GeneratedMatch[] = [];
  let matchNum = 1;
  for (const pool of pools) {
    for (let i = 0; i < pool.teams.length; i++) {
      for (let j = i + 1; j < pool.teams.length; j++) {
        matches.push({
          id: `pool-${pool.name.replace(/\s+/g, '-').toLowerCase()}-${matchNum}`,
          round: `${pool.name} · Group Stage`,
          poolName: pool.name,
          matchNumber: matchNum++,
          team1: pool.teams[i].name,
          team2: pool.teams[j].name,
          seed1: pool.teams[i].seed,
          seed2: pool.teams[j].seed,
          score: '—',
          court: `Court ${((matchNum - 1) % 4) + 1}`,
          time: 'Group Session',
          status: 'UPCOMING',
        });
      }
    }
  }

  // Add Knockout Semifinals + Final placeholders fed by Pool Winners
  const sfCount = poolCount >= 4 ? 4 : 2;
  if (sfCount === 4) {
    matches.push(
      createKnockoutPlaceholder('Quarter-Final', matchNum++, 'Pool A #1', 'Pool B #2'),
      createKnockoutPlaceholder('Quarter-Final', matchNum++, 'Pool C #1', 'Pool D #2'),
      createKnockoutPlaceholder('Quarter-Final', matchNum++, 'Pool B #1', 'Pool A #2'),
      createKnockoutPlaceholder('Quarter-Final', matchNum++, 'Pool D #1', 'Pool C #2'),
    );
  }
  matches.push(
    createKnockoutPlaceholder('Semi-Final', matchNum++, sfCount === 4 ? 'QF 1 Winner' : 'Pool A #1', sfCount === 4 ? 'QF 2 Winner' : 'Pool B #2'),
    createKnockoutPlaceholder('Semi-Final', matchNum++, sfCount === 4 ? 'QF 3 Winner' : 'Pool B #1', sfCount === 4 ? 'QF 4 Winner' : 'Pool A #2'),
    createKnockoutPlaceholder('Final', matchNum++, 'SF 1 Winner', 'SF 2 Winner'),
  );

  return { pools, matches };
}

/** BWF/BAI pole-separated knockout bracket (top seeds get Byes first) */
export function buildSeededKnockout(
  seeded: Array<{ id: string; name: string; seed: number }>,
): GeneratedMatch[] {
  const n = Math.max(2, seeded.length);
  const bracketSize = Math.pow(2, Math.ceil(Math.log2(n)));
  const slots: Array<{ name: string; seed?: number }> = Array.from(
    { length: bracketSize },
    () => ({ name: 'BYE' }),
  );

  // Place #1 at top (0), #2 at bottom (bracketSize - 1), rest interleaved across halves
  const orderIndices = buildPoleOrder(bracketSize);
  seeded.forEach((team, idx) => {
    slots[orderIndices[idx]] = { name: team.name, seed: team.seed };
  });

  const matches: GeneratedMatch[] = [];
  let matchNum = 1;
  const roundLabel =
    bracketSize >= 16
      ? 'Round of 16'
      : bracketSize === 8
      ? 'Quarter-Final'
      : bracketSize === 4
      ? 'Semi-Final'
      : 'Final';

  for (let i = 0; i < bracketSize; i += 2) {
    const a = slots[i];
    const b = slots[i + 1];
    const isBye = a.name === 'BYE' || b.name === 'BYE';
    matches.push({
      id: `ko-${matchNum}`,
      round: roundLabel,
      matchNumber: matchNum++,
      team1: a.name,
      team2: b.name,
      seed1: a.seed,
      seed2: b.seed,
      score: isBye ? 'BYE (Auto-Advance)' : '—',
      court: `Court ${((matchNum - 1) % 4) + 1}`,
      time: 'Knockout',
      status: isBye ? 'COMPLETED' : 'UPCOMING',
      winner: a.name === 'BYE' ? b.name : b.name === 'BYE' ? a.name : undefined,
    });
  }

  let prevCount = bracketSize / 2;
  while (prevCount > 1) {
    const nextCount = prevCount / 2;
    const label =
      nextCount === 4 ? 'Quarter-Final' : nextCount === 2 ? 'Semi-Final' : 'Final';
    for (let i = 0; i < nextCount; i++) {
      matches.push(
        createKnockoutPlaceholder(
          label,
          matchNum++,
          `Winner M${matchNum - prevCount - 1}`,
          `Winner M${matchNum - prevCount}`,
        ),
      );
    }
    prevCount = nextCount;
  }
  return matches;
}

function buildPoleOrder(size: number): number[] {
  let order = [0];
  while (order.length < size) {
    const nextSize = order.length * 2;
    const next: number[] = [];
    for (const pos of order) {
      next.push(pos, nextSize - 1 - pos);
    }
    order = next;
  }
  return order;
}

function createKnockoutPlaceholder(
  round: string,
  matchNumber: number,
  team1: string,
  team2: string,
): GeneratedMatch {
  return {
    id: `ko-${matchNumber}`,
    round,
    matchNumber,
    team1,
    team2,
    score: '—',
    court: `Court ${((matchNumber - 1) % 4) + 1}`,
    time: round,
    status: 'UPCOMING',
  };
}

/** Pure Round-Robin / League using unbiased circle-method rotation */
export function buildRoundRobinLeague(
  seeded: Array<{ id: string; name: string; seed: number }>,
): { pools: GeneratedPool[]; matches: GeneratedMatch[] } {
  const list = [...seeded];
  if (list.length % 2 === 1) {
    list.push({ id: 'bye', name: 'BYE', seed: 0 });
  }
  const n = list.length;
  const rounds = n - 1;
  const matches: GeneratedMatch[] = [];
  let matchNum = 1;

  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a.name === 'BYE' || b.name === 'BYE') continue;
      matches.push({
        id: `rr-${matchNum}`,
        round: `League Round ${r + 1}`,
        poolName: 'League Table',
        matchNumber: matchNum++,
        team1: a.name,
        team2: b.name,
        seed1: a.seed,
        seed2: b.seed,
        score: '—',
        court: `Court ${((matchNum - 1) % 4) + 1}`,
        time: `Round ${r + 1}`,
        status: 'UPCOMING',
      });
    }
    // Rotate all except index 0
    const last = list.pop()!;
    list.splice(1, 0, last);
  }

  // Add Semi-Finals (Top 4 League Standings) + Championship Final
  if (seeded.length >= 4) {
    matches.push(
      createKnockoutPlaceholder('Semi-Final', matchNum++, 'League #1', 'League #4'),
      createKnockoutPlaceholder('Semi-Final', matchNum++, 'League #2', 'League #3'),
      createKnockoutPlaceholder('Final', matchNum++, 'SF 1 Winner', 'SF 2 Winner'),
    );
  } else {
    matches.push(
      createKnockoutPlaceholder('Final', matchNum++, 'League #1', 'League #2'),
    );
  }

  return {
    pools: [{ name: 'League Standings', teams: seeded }],
    matches,
  };
}

/** Swiss System: Round 1 top-half vs bottom-half + subsequent winner/loser bracket rounds */
export function buildSwissRounds(
  seeded: Array<{ id: string; name: string; seed: number }>,
): { pools: GeneratedPool[]; matches: GeneratedMatch[] } {
  const matches: GeneratedMatch[] = [];
  let matchNum = 1;
  const half = Math.ceil(seeded.length / 2);

  for (let i = 0; i < half; i++) {
    const a = seeded[i];
    const b = seeded[i + half];
    matches.push({
      id: `swiss-r1-${matchNum}`,
      round: 'Swiss Round 1',
      poolName: 'Swiss Ladder',
      matchNumber: matchNum++,
      team1: a.name,
      team2: b ? b.name : 'BYE (Auto-Win)',
      seed1: a.seed,
      seed2: b?.seed,
      score: b ? '—' : 'BYE (1-0)',
      court: `Court ${((matchNum - 1) % 4) + 1}`,
      time: 'Swiss R1',
      status: b ? 'UPCOMING' : 'COMPLETED',
      winner: b ? undefined : a.name,
    });
  }

  const totalRounds = seeded.length >= 16 ? 4 : 3;
  for (let r = 2; r <= totalRounds; r++) {
    for (let i = 0; i < half; i++) {
      matches.push({
        id: `swiss-r${r}-${matchNum}`,
        round: `Swiss Round ${r}`,
        poolName: 'Swiss Ladder',
        matchNumber: matchNum++,
        team1: `Swiss R${r - 1} Rank #${i * 2 + 1}`,
        team2: `Swiss R${r - 1} Rank #${i * 2 + 2}`,
        score: '—',
        court: `Court ${((matchNum - 1) % 4) + 1}`,
        time: `Swiss R${r}`,
        status: 'UPCOMING',
      });
    }
  }

  return {
    pools: [{ name: 'Swiss Ladder', teams: seeded }],
    matches,
  };
}

/** Compass Draw: East (Main) + West (Consolation) so everyone plays 2+ matches */
export function buildCompassDraw(
  seeded: Array<{ id: string; name: string; seed: number }>,
): GeneratedMatch[] {
  const mainMatches = buildSeededKnockout(seeded).map((m) => ({
    ...m,
    round: `East (Main) · ${m.round}`,
  }));
  const firstRound = mainMatches.filter((m) => m.round.includes(mainMatches[0].round));
  let matchNum = mainMatches.length + 1;
  const westMatches: GeneratedMatch[] = [];

  for (let i = 0; i < firstRound.length; i += 2) {
    const m1 = firstRound[i];
    const m2 = firstRound[i + 1];
    if (!m1 || !m2) continue;
    westMatches.push({
      id: `west-${matchNum}`,
      round: 'West (Consolation) · R1',
      matchNumber: matchNum++,
      team1: `Loser M#${m1.matchNumber}`,
      team2: `Loser M#${m2.matchNumber}`,
      score: '—',
      court: `Court ${((matchNum - 1) % 4) + 1}`,
      time: 'Consolation',
      status: 'UPCOMING',
    });
  }

  return [...mainMatches, ...westMatches];
}

/** Auto-resolve Pool/League Top-2 qualifiers & Knockout winners into downstream slots */
export function advanceQualifiersAndWinners(
  pools: GeneratedPool[],
  matches: GeneratedMatch[],
): GeneratedMatch[] {
  const tokenMap = new Map<string, string>();

  // 1. Compute live standings per Pool / League
  for (const pool of pools) {
    const rows = pool.teams.map((t) => ({ name: t.name, seed: t.seed, w: 0, pts: 0 }));
    const poolMatches = matches.filter(
      (m) => m.poolName === pool.name || (pool.name === 'League Standings' && m.poolName === 'League Table'),
    );
    const anyCompleted = poolMatches.some((m) => m.status === 'COMPLETED');
    if (!anyCompleted) continue;

    for (const m of poolMatches) {
      if (m.status !== 'COMPLETED' || !m.winner) continue;
      const r1 = rows.find((r) => r.name === m.team1);
      const r2 = rows.find((r) => r.name === m.team2);
      if (r1 && m.winner === m.team1) { r1.w += 1; r1.pts += 2; }
      if (r2 && m.winner === m.team2) { r2.w += 1; r2.pts += 2; }
    }
    rows.sort((a, b) => b.pts - a.pts || b.w - a.w || a.seed - b.seed);

    const prefix = pool.name === 'League Standings' ? 'League' : pool.name;
    rows.forEach((r, idx) => {
      tokenMap.set(`${prefix} #${idx + 1}`, r.name);
    });
  }

  // 2. Map completed QF / SF / M# winners
  const qfMatches = matches.filter((m) => m.round === 'Quarter-Final');
  qfMatches.forEach((m, i) => {
    if (m.status === 'COMPLETED' && m.winner) tokenMap.set(`QF ${i + 1} Winner`, m.winner);
  });
  const sfMatches = matches.filter((m) => m.round === 'Semi-Final');
  sfMatches.forEach((m, i) => {
    if (m.status === 'COMPLETED' && m.winner) tokenMap.set(`SF ${i + 1} Winner`, m.winner);
  });
  for (const m of matches) {
    if (m.status === 'COMPLETED' && m.winner) tokenMap.set(`Winner M${m.matchNumber}`, m.winner);
  }

  return matches.map((m) => ({
    ...m,
    team1: tokenMap.get(m.team1) ?? m.team1,
    team2: tokenMap.get(m.team2) ?? m.team2,
  }));
}
