// Runner engine — auto-run, collision, cue pickup, door trigger, score/combo.
// Framework-free: no DOM imports.
import { MemoryGraph } from './memory';
import type { Level, RunnerState, ScoreState, Vec2 } from './types';

export interface EngineOptions {
  baseSpeed?: number;      // cells per second
  maxSpeed?: number;       // cap
  jumpDuration?: number;   // seconds airborne
  comboWindow?: number;    // seconds between cues to keep combo
  maxMultiplier?: number;
}

export interface EngineCarry {
  visitedSeeds?: number[];
  totalCuesCollected?: number;
  totalDoorsOpened?: number;
}

export type EngineEvent =
  | { type: 'cue'; cueId: string; kind: string }
  | { type: 'door'; doorId: string }
  | { type: 'reroute'; doorId: string; to: Vec2 }
  | { type: 'obstacle' }
  | { type: 'finish' };

const DEFAULTS: Required<EngineOptions> = {
  baseSpeed: 4,
  maxSpeed: 12,
  jumpDuration: 0.45,
  comboWindow: 3,
  maxMultiplier: 5,
};

export class RunnerEngine {
  readonly level: Level;
  readonly memory: MemoryGraph;
  private pathCells: Vec2[];
  readonly opts: Required<EngineOptions>;

  state: RunnerState;
  score: ScoreState;
  events: EngineEvent[] = [];

  private moveAcc = 0;
  private jumpTimer = 0;
  private elapsed = 0;
  private lastCueTime = -Infinity;
  private cueScore = 0;
  private doorScore = 0;
  private finishedFlag = false;
  paused = false;

  constructor(level: Level, opts: EngineOptions = {}, carry?: EngineCarry) {
    this.level = level;
    this.opts = { ...DEFAULTS, ...opts };
    this.memory = new MemoryGraph(level);
    this.pathCells = level.path.map(p => ({ ...p }));
    this.state = { pos: { ...level.path[0] }, pathIndex: 0, alive: true, distance: 0 };
    this.score = { distance: 0, cuesCollected: 0, doorsOpened: 0, combo: 0, multiplier: 1, total: 0 };
    if (carry?.visitedSeeds) {
      for (const s of carry.visitedSeeds) this.memory.addVisitedSeed(s);
    }
    this.memory.addVisitedSeed(level.seed);
    this.memory.totalCuesCollected = carry?.totalCuesCollected ?? 0;
    this.memory.totalDoorsOpened = carry?.totalDoorsOpened ?? 0;
  }

  get speed(): number {
    const ramp = 1 + this.state.distance * 0.004;
    return Math.min(this.opts.maxSpeed, this.opts.baseSpeed * ramp);
  }

  /** 0..1 difficulty ramp based on distance (speed + density). */
  get difficulty(): number {
    return Math.min(1, this.state.distance / 120);
  }

  get path(): readonly Vec2[] { return this.pathCells; }

  get finished(): boolean { return this.finishedFlag; }
  get dead(): boolean { return !this.state.alive && !this.finishedFlag; }

  get jumping(): boolean { return this.jumpTimer > 0; }
  get jumpTimeLeft(): number { return this.jumpTimer; }

  jump(): void {
    if (!this.state.alive || this.paused) return;
    if (this.jumpTimer <= 0) this.jumpTimer = this.opts.jumpDuration;
  }

  pause(): void { this.paused = true; }
  resume(): void { this.paused = false; }

  reset(): void {
    const old = this.memory;
    const fresh = new RunnerEngine(this.level, this.opts, {
      visitedSeeds: old.visitedSeeds,
      totalCuesCollected: old.totalCuesCollected,
      totalDoorsOpened: old.totalDoorsOpened,
    });
    this.state = fresh.state;
    this.score = fresh.score;
    this.memory = fresh.memory;
    this.pathCells = fresh.pathCells;
    this.events = [];
    this.moveAcc = 0;
    this.jumpTimer = 0;
    this.elapsed = 0;
    this.lastCueTime = -Infinity;
    this.cueScore = 0;
    this.doorScore = 0;
    this.finishedFlag = false;
    this.paused = false;
  }

  private recomputeTotal(): void {
    this.score.total = this.score.distance + this.cueScore + this.doorScore;
  }

  private onEnterCell(cell: Vec2): void {
    // door trigger + reroute (path actually changes)
    const reroute = this.memory.reroute(cell);
    if (reroute) {
      // splice the door cell out of the path and insert the reroute target
      this.pathCells.splice(this.state.pathIndex, 1, { ...reroute.cell });
      this.state.pos = { ...reroute.cell };
      this.events.push({ type: 'reroute', doorId: reroute.doorId, to: { ...reroute.cell } });
      cell = this.state.pos;
    }

    // cue pickup
    const cue = this.memory.collectCueAt(cell);
    if (cue) {
      const gap = this.elapsed - this.lastCueTime;
      this.score.combo = gap <= this.opts.comboWindow ? this.score.combo + 1 : 1;
      this.lastCueTime = this.elapsed;
      this.score.multiplier = Math.min(this.opts.maxMultiplier, 1 + Math.floor((this.score.combo - 1) / 3));
      this.score.cuesCollected++;
      this.cueScore += 50 * this.score.multiplier;
      this.events.push({ type: 'cue', cueId: cue.id, kind: cue.kind });
    }

    // door reveal (cue-gated)
    const revealed = this.memory.revealDoors();
    for (const door of revealed) {
      this.score.doorsOpened++;
      this.doorScore += 100 * this.score.multiplier;
      this.events.push({ type: 'door', doorId: door.id });
    }

    // obstacle collision (uses rerouted position)
    if (!this.jumping) {
      const obs = this.level.obstacles.find(o => o.pos.x === cell.x && o.pos.y === cell.y);
      if (obs) {
        this.state.alive = false;
        this.events.push({ type: 'obstacle' });
      }
    }
  }

  update(dt: number): void {
    if (this.paused || !this.state.alive || this.finishedFlag) return;
    this.elapsed += dt;
    if (this.jumpTimer > 0) this.jumpTimer = Math.max(0, this.jumpTimer - dt);

    this.moveAcc += dt * this.speed;
    while (this.moveAcc >= 1 && this.state.alive) {
      this.moveAcc -= 1;
      const next = this.state.pathIndex + 1;
      if (next >= this.pathCells.length) {
        this.finishedFlag = true;
        this.state.alive = false;
        this.events.push({ type: 'finish' });
        break;
      }
      this.state.pathIndex = next;
      this.state.pos = { ...this.pathCells[next] };
      this.state.distance = next;
      this.score.distance = next;
      this.onEnterCell(this.state.pos);
      this.recomputeTotal();
    }
  }
}
