// Memory graph — cue collection, door reveal rules, reroute logic.
// Framework-free: no DOM imports.
import type { HiddenDoor, Level, MemoryCue, Vec2 } from './types';

export interface RerouteResult {
  cell: Vec2;
  doorId: string;
}

export class MemoryGraph {
  cues: MemoryCue[];
  doors: HiddenDoor[];
  visitedSeeds: number[];
  totalCuesCollected = 0;
  totalDoorsOpened = 0;

  constructor(level: Level) {
    this.cues = level.cues.map(c => ({ ...c, pos: { ...c.pos } }));
    this.doors = level.doors.map(d => ({ ...d, pos: { ...d.pos }, rerouteTo: d.rerouteTo ? { ...d.rerouteTo } : undefined }));
    this.visitedSeeds = [];
  }

  /** Collect a cue by id. Returns the cue if newly collected, null otherwise. */
  collectCue(id: string): MemoryCue | null {
    const cue = this.cues.find(c => c.id === id);
    if (!cue || cue.collected) return null;
    cue.collected = true;
    this.totalCuesCollected++;
    return cue;
  }

  /** Collect the first uncollected cue at a grid position (e.g. runner reached it). */
  collectCueAt(pos: Vec2): MemoryCue | null {
    const cue = this.cues.find(c => !c.collected && c.pos.x === pos.x && c.pos.y === pos.y);
    if (!cue) return null;
    cue.collected = true;
    this.totalCuesCollected++;
    return cue;
  }

  /** Reveal every door whose required cue kind has been collected. Returns newly revealed doors. */
  revealDoors(): HiddenDoor[] {
    const collectedKinds = new Set(this.cues.filter(c => c.collected).map(c => c.kind));
    const newly: HiddenDoor[] = [];
    for (const door of this.doors) {
      if (!door.revealed && collectedKinds.has(door.requiresCue)) {
        door.revealed = true;
        this.totalDoorsOpened++;
        newly.push(door);
      }
    }
    return newly;
  }

  isDoorRevealed(id: string): boolean {
    const door = this.doors.find(d => d.id === id);
    return !!door && door.revealed;
  }

  /**
   * Reroute logic: if the runner is standing on a revealed door cell that has a
   * reroute target, the path is rerouted to that target. Otherwise null.
   */
  reroute(pos: Vec2): RerouteResult | null {
    const door = this.doors.find(d => d.revealed && d.pos.x === pos.x && d.pos.y === pos.y);
    if (!door || !door.rerouteTo) return null;
    return { cell: { ...door.rerouteTo }, doorId: door.id };
  }

  /** Record a visited seed (persisted across runs). */
  addVisitedSeed(seed: number): void {
    if (!this.visitedSeeds.includes(seed)) this.visitedSeeds.push(seed);
  }

  /** Reset all cues/doors to uncollected/unrevealed (keeps visited seeds and totals). */
  reset(): void {
    for (const c of this.cues) c.collected = false;
    for (const d of this.doors) d.revealed = false;
  }
}
