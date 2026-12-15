// Pure hunt logic for The Clockmaker's Vault: finds, misses, hints, the
// clock, combo scoring and stars. No DOM here, so tests drive it directly.
import { resolveDiffs } from './scene-catalog.js';

export const MISS_TIME_PENALTY = 5;
export const HINT_LIMIT = 3;
export const HINT_SCORE_COST = 150;

export const DIFFICULTIES = {
  relaxed: { label: 'Relaxed', timeScale: 1.45, hints: 4, blurb: 'Long clock, four hints' },
  steady: { label: 'Steady', timeScale: 1, hints: 3, blurb: 'The intended hunt' },
  brisk: { label: 'Brisk', timeScale: 0.72, hints: 2, blurb: 'Short clock, two hints' },
};

export function createHunt(scene, difficultyKey = 'steady') {
  const difficulty = DIFFICULTIES[difficultyKey];
  if (!difficulty) throw new Error(`unknown difficulty: ${difficultyKey}`);
  const totalTime = Math.round(scene.time * difficulty.timeScale);
  return {
    scene,
    difficultyKey,
    diffs: resolveDiffs(scene),
    found: new Set(),
    hinted: new Set(),
    hintsLeft: difficulty.hints,
    score: 0,
    combo: 0,
    bestCombo: 0,
    misses: 0,
    timeLeft: totalTime,
    totalTime,
    paused: false,
    status: 'playing', // playing | won | lost
    lastFindAt: null,
  };
}

export function remainingCount(hunt) {
  return hunt.diffs.length - hunt.found.size;
}

export function attemptSpot(hunt, x, y) {
  if (hunt.status !== 'playing' || hunt.paused) return { result: 'done' };
  let nearest = null;
  let nearestDist = Infinity;
  for (const diff of hunt.diffs) {
    const dist = Math.hypot(x - diff.x, y - diff.y);
    if (dist <= diff.r && dist < nearestDist) {
      nearest = diff;
      nearestDist = dist;
    }
  }
  if (nearest && hunt.found.has(nearest.id)) {
    return { result: 'already', diff: nearest };
  }
  if (nearest) {
    hunt.found.add(nearest.id);
    hunt.combo += 1;
    hunt.bestCombo = Math.max(hunt.bestCombo, hunt.combo);
    const gained = 100 + 25 * (hunt.combo - 1);
    hunt.score += gained;
    if (remainingCount(hunt) === 0) {
      hunt.status = 'won';
      hunt.score += Math.round(hunt.timeLeft) * 2;
    }
    return { result: 'found', diff: nearest, gained };
  }
  hunt.misses += 1;
  hunt.combo = 0;
  hunt.timeLeft = Math.max(0, hunt.timeLeft - MISS_TIME_PENALTY);
  if (hunt.timeLeft <= 0) hunt.status = 'lost';
  return { result: 'miss' };
}

export function useHint(hunt) {
  if (hunt.status !== 'playing' || hunt.hintsLeft <= 0) return null;
  const fresh = hunt.diffs.find((d) => !hunt.found.has(d.id) && !hunt.hinted.has(d.id));
  const target = fresh ?? hunt.diffs.find((d) => !hunt.found.has(d.id));
  if (!target) return null;
  hunt.hintsLeft -= 1;
  hunt.hinted.add(target.id);
  hunt.score = Math.max(0, hunt.score - HINT_SCORE_COST);
  hunt.combo = 0;
  return target;
}

export function tickHunt(hunt, dtSeconds) {
  if (hunt.status !== 'playing' || hunt.paused) return hunt;
  hunt.timeLeft = Math.max(0, hunt.timeLeft - dtSeconds);
  if (hunt.timeLeft <= 0) hunt.status = 'lost';
  return hunt;
}

export function starsFor(hunt) {
  if (hunt.status !== 'won') return 0;
  let stars = 1;
  if (hunt.misses <= 2) stars += 1;
  if (hunt.timeLeft >= hunt.totalTime * 0.22) stars += 1;
  return stars;
}
