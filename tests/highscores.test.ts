import { describe, it, expect } from 'vitest';
import { sortHighScores, formatHighScore } from '../src/core/highscores';
import type { HighScoreEntry } from '../src/core/persistence';

const e = (score: number, seed = 1): HighScoreEntry => ({ seed, score, distance: 10, cuesCollected: 2, doorsOpened: 1, date: '2026-01-01' });

describe('highscores', () => {
  it('sorts descending by score', () => {
    const out = sortHighScores([e(10), e(30), e(20)]);
    expect(out.map(x => x.score)).toEqual([30, 20, 10]);
  });
  it('does not mutate input', () => {
    const input = [e(10), e(30)];
    sortHighScores(input);
    expect(input[0].score).toBe(10);
  });
  it('formats a row with rank', () => {
    expect(formatHighScore(e(42, 7), 1)).toContain('#1');
    expect(formatHighScore(e(42, 7), 1)).toContain('seed 7');
  });
});
