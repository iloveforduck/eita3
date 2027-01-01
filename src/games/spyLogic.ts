export interface SpyPlayerLite {
  id: string;
  name: string;
  isBot?: boolean;
}

export interface SpyRoleAssignment {
  playerId: string;
  isSpy: boolean;
  role: string;
  locationId: string | null;
  locationName: string | null;
}

export function generateRoomCode(length = 4): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function assignSpyRoles(
  players: SpyPlayerLite[],
  spyCount: number,
  location: { id: string; name: string; roles: string[] },
  randomFn: () => number = Math.random
): SpyRoleAssignment[] {
  if (players.length === 0) return [];
  const clampedSpies = Math.max(1, Math.min(spyCount, Math.max(1, players.length - 1)));
  const indices = players.map((_, idx) => idx);

  // Fisher-Yates shuffle
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  const spyIndexSet = new Set(indices.slice(0, clampedSpies));
  const shuffledRoles = [...location.roles];
  for (let i = shuffledRoles.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [shuffledRoles[i], shuffledRoles[j]] = [shuffledRoles[j], shuffledRoles[i]];
  }

  let roleCursor = 0;
  return players.map((player, idx) => {
    if (spyIndexSet.has(idx)) {
      return {
        playerId: player.id,
        isSpy: true,
        role: 'جاسوس',
        locationId: null,
        locationName: null,
      };
    }
    const role = shuffledRoles[roleCursor % shuffledRoles.length] || 'شهروند';
    roleCursor++;
    return {
      playerId: player.id,
      isSpy: false,
      role,
      locationId: location.id,
      locationName: location.name,
    };
  });
}

export interface VoteTallyResult {
  accusedId: string | null;
  counts: Record<string, number>;
  isTie: boolean;
}

export function tallyVotes(votes: Record<string, string>): VoteTallyResult {
  const counts: Record<string, number> = {};
  for (const targetId of Object.values(votes)) {
    if (!targetId || targetId === 'skip') continue;
    counts[targetId] = (counts[targetId] || 0) + 1;
  }

  let maxVotes = 0;
  let leaders: string[] = [];
  for (const [id, count] of Object.entries(counts)) {
    if (count > maxVotes) {
      maxVotes = count;
      leaders = [id];
    } else if (count === maxVotes) {
      leaders.push(id);
    }
  }

  if (leaders.length === 0) {
    return { accusedId: null, counts, isTie: false };
  }
  if (leaders.length > 1) {
    return { accusedId: null, counts, isTie: true };
  }
  return { accusedId: leaders[0], counts, isTie: false };
}

export function resolveSpyGuess(guessedLocationId: string, actualLocationId: string): 'spy' | 'citizens' {
  return guessedLocationId === actualLocationId ? 'spy' : 'citizens';
}

export function resolveVoteOutcome(
  accusedId: string | null,
  spyIds: string[]
): { winner: 'spy' | 'citizens'; reason: 'spy_caught' | 'wrong_accusal' | 'no_consensus' } {
  if (!accusedId) {
    return { winner: 'spy', reason: 'no_consensus' };
  }
  if (spyIds.includes(accusedId)) {
    return { winner: 'citizens', reason: 'spy_caught' };
  }
  return { winner: 'spy', reason: 'wrong_accusal' };
}
