/* Progress saved on this device: best score, best stars in one wave, and total stars across all waves.
   Total stars is what later surfer, board and location unlocks will spend against. */
export interface Progress { bestScore: number; bestStars: number; totalStars: number; waves: number; }
export interface RunResult { progress: Progress; newBestScore: boolean; newBestStars: boolean; }

const KEY = 'surfit.progress.v1';
const EMPTY: Progress = { bestScore: 0, bestStars: 0, totalStars: 0, waves: 0 };
const num = (v: unknown) => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0);

export function loadProgress(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { bestScore: num(raw.bestScore), bestStars: Math.min(3, num(raw.bestStars)), totalStars: num(raw.totalStars), waves: num(raw.waves) };
  } catch (_) { return { ...EMPTY }; }
}

/* Records one finished wave and returns what changed. Saving can fail (private mode, storage full);
   the card still shows the right numbers for this session. */
export function recordRun(score: number, stars: number): RunResult {
  const prev = loadProgress();
  score = Math.max(0, Math.round(score));
  const progress: Progress = {
    bestScore: Math.max(prev.bestScore, score),
    bestStars: Math.max(prev.bestStars, stars),
    totalStars: prev.totalStars + stars,
    waves: prev.waves + 1,
  };
  try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch (_) { /* not saved */ }
  return { progress, newBestScore: score > prev.bestScore && score > 0, newBestStars: stars > prev.bestStars };
}
