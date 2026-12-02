import { describe, it, expect, beforeEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { IndexedDBPersistence, MemoryPersistence, type MemoryGraphSnapshot, type HighScoreEntry } from '../src/core/persistence';

const snap = (over: Partial<MemoryGraphSnapshot> = {}): MemoryGraphSnapshot => ({
  visitedSeeds: [1, 2, 3],
  totalCuesCollected: 7,
  totalDoorsOpened: 2,
  ...over,
});

const score = (over: Partial<HighScoreEntry> = {}): HighScoreEntry => ({
  seed: 42,
  score: 100,
  distance: 50,
  cuesCollected: 3,
  doorsOpened: 1,
  date: '2026-12-02T00:00:00.000Z',
  ...over,
});

describe('IndexedDBPersistence', () => {
  let adapter: IndexedDBPersistence;

  beforeEach(() => {
    adapter = new IndexedDBPersistence(new IDBFactory());
  });

  it('returns null when no memory graph saved', async () => {
    expect(await adapter.loadMemoryGraph()).toBeNull();
  });

  it('saves and loads memory graph', async () => {
    await adapter.saveMemoryGraph(snap());
    const loaded = await adapter.loadMemoryGraph();
    expect(loaded).not.toBeNull();
    expect(loaded!.visitedSeeds).toEqual([1, 2, 3]);
    expect(loaded!.totalCuesCollected).toBe(7);
    expect(loaded!.totalDoorsOpened).toBe(2);
  });

  it('overwrites memory graph on save', async () => {
    await adapter.saveMemoryGraph(snap({ totalCuesCollected: 1 }));
    await adapter.saveMemoryGraph(snap({ totalCuesCollected: 9 }));
    expect((await adapter.loadMemoryGraph())!.totalCuesCollected).toBe(9);
  });

  it('saves and loads high scores sorted by score desc', async () => {
    await adapter.saveHighScore(score({ score: 50, date: '2026-12-02T00:00:01.000Z' }));
    await adapter.saveHighScore(score({ score: 300, date: '2026-12-02T00:00:02.000Z' }));
    await adapter.saveHighScore(score({ score: 150, date: '2026-12-02T00:00:03.000Z' }));
    const scores = await adapter.loadHighScores();
    expect(scores.map(s => s.score)).toEqual([300, 150, 50]);
  });

  it('respects limit', async () => {
    for (let i = 0; i < 5; i++) {
      await adapter.saveHighScore(score({ score: i * 10, date: `2026-12-02T00:00:0${i}.000Z` }));
    }
    const scores = await adapter.loadHighScores(2);
    expect(scores).toHaveLength(2);
    expect(scores[0].score).toBe(40);
  });

  it('throws without IndexedDB', () => {
    expect(() => new IndexedDBPersistence(undefined as never)).toThrow();
  });
});

describe('MemoryPersistence', () => {
  it('round-trips memory graph and scores', async () => {
    const adapter = new MemoryPersistence();
    expect(await adapter.loadMemoryGraph()).toBeNull();
    await adapter.saveMemoryGraph(snap());
    expect((await adapter.loadMemoryGraph())!.visitedSeeds).toEqual([1, 2, 3]);
    await adapter.saveHighScore(score({ score: 10 }));
    await adapter.saveHighScore(score({ score: 99 }));
    const scores = await adapter.loadHighScores(1);
    expect(scores).toHaveLength(1);
    expect(scores[0].score).toBe(99);
  });
});
