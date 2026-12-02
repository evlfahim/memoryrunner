// High-score formatting helpers — framework-free.
import type { HighScoreEntry } from './persistence';

/** Sort entries by score desc (stable) and return a copy. */
export function sortHighScores(entries: HighScoreEntry[]): HighScoreEntry[] {
  return [...entries].sort((a, b) => b.score - a.score);
}

/** One-line summary for a high-score row. */
export function formatHighScore(entry: HighScoreEntry, rank: number): string {
  return `#${rank}  ${entry.score} pts  seed ${entry.seed}  dist ${entry.distance}  cues ${entry.cuesCollected}  doors ${entry.doorsOpened}`;
}
