import { describe, it, expect } from 'vitest';
import { generateLevel } from '../src/core/level';

describe('generateLevel', () => {
  it('is deterministic by seed', () => {
    const a = generateLevel(42);
    const b = generateLevel(42);
    expect(a).toEqual(b);
  });

  it('differs across seeds', () => {
    const a = generateLevel(1);
    const b = generateLevel(2);
    expect(a.path).not.toEqual(b.path);
  });

  it('produces a path spanning full width with valid cells', () => {
    const lvl = generateLevel(7);
    expect(lvl.path.length).toBe(lvl.width);
    expect(lvl.path[0]).toEqual({ x: 0, y: Math.floor(lvl.height / 2) });
    for (const cell of lvl.path) {
      expect(cell.x).toBeGreaterThanOrEqual(0);
      expect(cell.x).toBeLessThan(lvl.width);
      expect(cell.y).toBeGreaterThanOrEqual(0);
      expect(cell.y).toBeLessThan(lvl.height);
    }
    // path is contiguous (each step is rightward or diagonal-right)
    for (let i = 1; i < lvl.path.length; i++) {
      expect(lvl.path[i].x - lvl.path[i - 1].x).toBe(1);
      expect(Math.abs(lvl.path[i].y - lvl.path[i - 1].y)).toBeLessThanOrEqual(1);
    }
  });

  it('places obstacles, cues, doors on path cells without overlap', () => {
    const lvl = generateLevel(99);
    const pathKeys = new Set(lvl.path.map(c => `${c.x},${c.y}`));
    const seen = new Set<string>();
    for (const o of lvl.obstacles) {
      const k = `${o.pos.x},${o.pos.y}`;
      expect(pathKeys.has(k)).toBe(true);
      expect(seen.has(k)).toBe(false);
      seen.add(k);
    }
    for (const c of lvl.cues) {
      const k = `${c.pos.x},${c.pos.y}`;
      expect(pathKeys.has(k)).toBe(true);
      expect(seen.has(k)).toBe(false);
      seen.add(k);
      expect(c.collected).toBe(false);
    }
    for (const d of lvl.doors) {
      const k = `${d.pos.x},${d.pos.y}`;
      expect(pathKeys.has(k)).toBe(true);
      expect(seen.has(k)).toBe(false);
      seen.add(k);
      expect(d.revealed).toBe(false);
      expect(d.rerouteTo).toBeDefined();
    }
  });

  it('respects custom width/height', () => {
    const lvl = generateLevel(5, { width: 20, height: 5 });
    expect(lvl.width).toBe(20);
    expect(lvl.height).toBe(5);
    expect(lvl.path.length).toBe(20);
  });
});
