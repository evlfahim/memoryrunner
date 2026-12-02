// Procedural level generator — deterministic by seed, framework-free.
import { mulberry32, rangeInt, pick, shuffle } from './rng';
import type { CueKind, HiddenDoor, Level, MemoryCue, Obstacle, Vec2 } from './types';

export interface LevelOptions {
  width?: number;
  height?: number;
}

const CUE_KINDS: readonly CueKind[] = ['sight', 'sound', 'touch', 'smell', 'taste'];

function key(p: Vec2): string { return `${p.x},${p.y}`; }

export function generateLevel(seed: number, opts: LevelOptions = {}): Level {
  const width = opts.width ?? 60;
  const height = opts.height ?? 7;
  const rng = mulberry32(seed);

  // 1. Build a winding path: mostly rightward, occasional vertical steps.
  const midY = Math.floor(height / 2);
  const path: Vec2[] = [{ x: 0, y: midY }];
  let y = midY;
  for (let x = 1; x < width; x++) {
    // 25% chance to step vertically (clamped to bounds)
    if (rng() < 0.25) {
      const dir = rng() < 0.5 ? -1 : 1;
      const next = y + dir;
      if (next >= 0 && next < height) y = next;
    }
    path.push({ x, y });
  }

  const pathKeys = new Set(path.map(key));

  // 2. Obstacles: spaced along the path, never on the first few cells.
  const obstacles: Obstacle[] = [];
  const obstacleCells = new Set<string>();
  for (let i = 6; i < path.length - 2; i += rangeInt(rng, 4, 7)) {
    const cell = path[i];
    if (obstacleCells.has(key(cell))) continue;
    obstacleCells.add(key(cell));
    obstacles.push({
      id: `obs-${i}`,
      pos: { ...cell },
      kind: rng() < 0.5 ? 'block' : 'spike',
    });
  }

  // 3. Memory cues: spaced along the path, not on obstacle cells.
  const cues: MemoryCue[] = [];
  const cueCells = new Set<string>();
  const usedKinds = shuffle(rng, CUE_KINDS);
  let kindIdx = 0;
  for (let i = 4; i < path.length - 2; i += rangeInt(rng, 5, 9)) {
    const cell = path[i];
    const k = key(cell);
    if (obstacleCells.has(k) || cueCells.has(k)) continue;
    cueCells.add(k);
    const kind = usedKinds[kindIdx % usedKinds.length];
    kindIdx++;
    cues.push({ id: `cue-${i}`, kind, pos: { ...cell }, collected: false });
  }

  // 4. Hidden doors: spaced along the path, not on obstacle/cue cells.
  const doors: HiddenDoor[] = [];
  const doorCells = new Set<string>();
  for (let i = 8; i < path.length - 2; i += rangeInt(rng, 9, 14)) {
    const cell = path[i];
    const k = key(cell);
    if (obstacleCells.has(k) || cueCells.has(k) || doorCells.has(k)) continue;
    doorCells.add(k);
    const kind = pick(rng, CUE_KINDS);
    // reroute target: a side cell adjacent to the door (clamped)
    const side = rng() < 0.5 ? -1 : 1;
    const ry = Math.max(0, Math.min(height - 1, cell.y + side));
    doors.push({
      id: `door-${i}`,
      pos: { ...cell },
      requiresCue: kind,
      revealed: false,
      rerouteTo: { x: Math.min(width - 1, cell.x + 1), y: ry },
    });
  }

  return { seed, width, height, path, obstacles, doors, cues };
}
