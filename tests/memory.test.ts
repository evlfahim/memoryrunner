import { describe, it, expect } from 'vitest';
import { generateLevel } from '../src/core/level';
import { MemoryGraph } from '../src/core/memory';

function makeGraph(seed = 42) {
  const level = generateLevel(seed);
  return { level, graph: new MemoryGraph(level) };
}

describe('MemoryGraph', () => {
  it('collects a cue by id once', () => {
    const { graph } = makeGraph();
    const cue = graph.cues[0];
    expect(graph.collectCue(cue.id)?.id).toBe(cue.id);
    expect(graph.collectCue(cue.id)).toBeNull();
    expect(graph.collectCue('nope')).toBeNull();
  });

  it('collects a cue at a position', () => {
    const { graph } = makeGraph();
    const cue = graph.cues[0];
    expect(graph.collectCueAt(cue.pos)?.id).toBe(cue.id);
    expect(graph.collectCueAt(cue.pos)).toBeNull();
  });

  it('reveals doors whose required cue kind is collected', () => {
    const { graph } = makeGraph();
    expect(graph.revealDoors()).toHaveLength(0);
    const door = graph.doors[0];
    const matching = graph.cues.find(c => c.kind === door.requiresCue);
    expect(matching).toBeDefined();
    graph.collectCue(matching!.id);
    const newly = graph.revealDoors();
    expect(newly.some(d => d.id === door.id)).toBe(true);
    expect(graph.isDoorRevealed(door.id)).toBe(true);
  });

  it('does not reveal a door before its cue kind is collected', () => {
    const { graph } = makeGraph();
    const door = graph.doors[0];
    const other = graph.cues.find(c => c.kind !== door.requiresCue);
    if (other) graph.collectCue(other.id);
    // only reveal if no matching cue collected; if a matching cue exists elsewhere, skip
    const matchingCollected = graph.cues.some(c => c.collected && c.kind === door.requiresCue);
    if (!matchingCollected) expect(graph.isDoorRevealed(door.id)).toBe(false);
  });

  it('reroutes only revealed doors with a target', () => {
    const { graph } = makeGraph();
    const door = graph.doors[0];
    expect(graph.reroute(door.pos)).toBeNull();
    const matching = graph.cues.find(c => c.kind === door.requiresCue)!;
    graph.collectCue(matching.id);
    graph.revealDoors();
    const r = graph.reroute(door.pos);
    expect(r?.doorId).toBe(door.id);
    expect(r?.cell).toEqual(door.rerouteTo);
  });

  it('records visited seeds without duplicates', () => {
    const { graph } = makeGraph();
    graph.addVisitedSeed(7);
    graph.addVisitedSeed(7);
    graph.addVisitedSeed(8);
    expect(graph.visitedSeeds).toEqual([7, 8]);
  });

  it('reset clears cues/doors but keeps visited seeds', () => {
    const { graph } = makeGraph();
    graph.addVisitedSeed(1);
    graph.collectCue(graph.cues[0].id);
    graph.revealDoors();
    graph.reset();
    expect(graph.cues.every(c => !c.collected)).toBe(true);
    expect(graph.doors.every(d => !d.revealed)).toBe(true);
    expect(graph.visitedSeeds).toEqual([1]);
  });
});
