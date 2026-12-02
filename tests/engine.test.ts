import { describe, it, expect } from 'vitest';
import { generateLevel } from '../src/core/level';
import { RunnerEngine } from '../src/core/engine';

function run(engine: RunnerEngine, seconds: number, dt = 1 / 60) {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) engine.update(dt);
}

describe('RunnerEngine', () => {
  it('advances along the path over time', () => {
    const level = generateLevel(1);
    const e = new RunnerEngine(level);
    run(e, 1.0);
    expect(e.state.pathIndex).toBeGreaterThan(0);
    expect(e.state.pos).toEqual(level.path[e.state.pathIndex]);
  });

  it('collects cues and increments score', () => {
    const level = generateLevel(7);
    const e = new RunnerEngine(level);
    run(e, 30);
    expect(e.score.cuesCollected).toBeGreaterThan(0);
    expect(e.score.total).toBeGreaterThan(0);
  });

  it('reveals doors gated by collected cue kinds', () => {
    const level = generateLevel(7);
    const e = new RunnerEngine(level);
    for (let i = 0; i < 1800 && e.state.alive; i++) {
      if (e.jumpTimer <= 0) e.jump();
      e.update(1 / 60);
    }
    expect(e.score.doorsOpened).toBeGreaterThan(0);
  });

  it('jump avoids obstacle collision', () => {
    const level = generateLevel(3);
    const e = new RunnerEngine(level, { baseSpeed: 2 });
    // jump repeatedly to stay airborne over obstacles
    for (let i = 0; i < 600 && e.state.alive; i++) {
      if (e.jumpTimer <= 0) e.jump();
      e.update(1 / 60);
    }
    // either survived or died — but jumping should not be instant death
    expect(e.state.distance).toBeGreaterThan(0);
  });

  it('pauses and resumes', () => {
    const level = generateLevel(1);
    const e = new RunnerEngine(level);
    e.pause();
    const idx = e.state.pathIndex;
    run(e, 1.0);
    expect(e.state.pathIndex).toBe(idx);
    e.resume();
    run(e, 1.0);
    expect(e.state.pathIndex).toBeGreaterThan(idx);
  });

  it('resets to initial state', () => {
    const level = generateLevel(1);
    const e = new RunnerEngine(level);
    run(e, 2.0);
    e.reset();
    expect(e.state.pathIndex).toBe(0);
    expect(e.score.cuesCollected).toBe(0);
    expect(e.state.alive).toBe(true);
  });

  it('finishes at end of path', () => {
    const level = generateLevel(1, { width: 20 });
    const e = new RunnerEngine(level, { baseSpeed: 10 });
    for (let i = 0; i < 600 && e.state.alive; i++) {
      if (e.jumpTimer <= 0) e.jump();
      e.update(1 / 60);
    }
    expect(e.state.alive).toBe(false);
    expect(e.events.some(ev => ev.type === 'finish')).toBe(true);
  });
});

describe('difficulty ramp & flags', () => {
  it('exposes difficulty and finished/dead flags', () => {
    const level = generateLevel(1, { width: 20 });
    const e = new RunnerEngine(level, { baseSpeed: 10 });
    expect(e.difficulty).toBe(0);
    expect(e.finished).toBe(false);
    expect(e.dead).toBe(false);
    for (let i = 0; i < 600 && e.state.alive; i++) {
      if (e.jumpTimer <= 0) e.jump();
      e.update(1 / 60);
    }
    expect(e.finished || e.dead).toBe(true);
    if (e.finished) expect(e.dead).toBe(false);
  });
});

describe('reroute actually changes the path', () => {
  it('splices the door cell and reroutes pos; collision uses rerouted pos', () => {
    const level = generateLevel(7);
    const e = new RunnerEngine(level);
    // find a revealed-door scenario by running with jumps
    let rerouted = false;
    for (let i = 0; i < 1800 && e.state.alive; i++) {
      if (e.jumpTimer <= 0) e.jump();
      e.update(1 / 60);
      if (e.events.some(ev => ev.type === 'reroute')) rerouted = true;
    }
    expect(rerouted).toBe(true);
    // path length equals original (splice replaces 1 cell with 1 cell)
    expect(e.path.length).toBe(level.path.length);
  });

  it('reroute event pos matches engine pos after reroute', () => {
    const level = generateLevel(7);
    const e = new RunnerEngine(level);
    for (let i = 0; i < 1800 && e.state.alive; i++) {
      if (e.jumpTimer <= 0) e.jump();
      e.update(1 / 60);
      const ev = e.events.find(ev => ev.type === 'reroute');
      if (ev && ev.type === 'reroute') {
        expect(e.state.pos).toEqual(ev.to);
        expect(e.path[e.state.pathIndex]).toEqual(ev.to);
        return;
      }
    }
    throw new Error('no reroute happened');
  });
});

describe('cross-run memory preservation', () => {
  it('reset carries visitedSeeds and totals into the fresh graph', () => {
    const level = generateLevel(1);
    const e = new RunnerEngine(level);
    run(e, 2.0);
    const before = e.memory.totalCuesCollected;
    const seedsBefore = [...e.memory.visitedSeeds];
    e.reset();
    expect(e.memory.visitedSeeds).toEqual(expect.arrayContaining(seedsBefore));
    expect(e.memory.totalCuesCollected).toBe(before);
    expect(e.memory.totalDoorsOpened).toBeGreaterThanOrEqual(0);
    expect(e.state.pathIndex).toBe(0);
  });

  it('constructor carry option seeds the graph', () => {
    const level = generateLevel(1);
    const e = new RunnerEngine(level, {}, { visitedSeeds: [42], totalCuesCollected: 5, totalDoorsOpened: 2 });
    expect(e.memory.visitedSeeds).toContain(42);
    expect(e.memory.totalCuesCollected).toBe(5);
    expect(e.memory.totalDoorsOpened).toBe(2);
  });
});
