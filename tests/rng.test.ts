import { describe, it, expect } from 'vitest';
import { mulberry32, rangeInt, pick, shuffle } from '../src/core/rng';

describe('mulberry32', () => {
  it('is deterministic for the same seed', () => {
    const a = mulberry32(42); const b = mulberry32(42);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });
  it('differs across seeds', () => {
    const a = mulberry32(1); const b = mulberry32(2);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).not.toEqual(seqB);
  });
  it('produces values in [0,1)', () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('handles seed 0 and large seeds', () => {
    expect(() => mulberry32(0)()).not.toThrow();
    expect(() => mulberry32(0xffffffff)()).not.toThrow();
  });
});

describe('rangeInt', () => {
  it('stays within inclusive bounds', () => {
    const rng = mulberry32(99);
    for (let i = 0; i < 500; i++) {
      const v = rangeInt(rng, 3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
      expect(Number.isInteger(v)).toBe(true);
    }
  });
});

describe('pick', () => {
  it('throws on empty array', () => {
    expect(() => pick(mulberry32(1), [])).toThrow();
  });
  it('returns an element of the array', () => {
    const rng = mulberry32(5);
    const items = ['a', 'b', 'c'] as const;
    for (let i = 0; i < 50; i++) expect(items).toContain(pick(rng, items));
  });
});

describe('shuffle', () => {
  it('keeps the same elements', () => {
    const rng = mulberry32(11);
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = shuffle(rng, items);
    expect(out.slice().sort()).toEqual(items.slice().sort());
  });
  it('does not mutate the input', () => {
    const rng = mulberry32(11);
    const items = [1, 2, 3, 4];
    const copy = [...items];
    shuffle(rng, items);
    expect(items).toEqual(copy);
  });
});
