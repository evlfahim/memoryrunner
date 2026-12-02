// Core domain types — framework-free, no DOM imports.

export interface Vec2 { x: number; y: number; }

export type CueKind = 'sight' | 'sound' | 'touch' | 'smell' | 'taste';

export interface MemoryCue {
  id: string;
  kind: CueKind;
  pos: Vec2; // grid coords
  collected: boolean;
}

export interface HiddenDoor {
  id: string;
  pos: Vec2; // grid coords (the cell the door sits in)
  requiresCue: CueKind;
  revealed: boolean;
  rerouteTo?: Vec2; // where the path reroutes to when opened
}

export interface Obstacle {
  id: string;
  pos: Vec2;
  kind: 'block' | 'spike';
}

export interface Level {
  seed: number;
  width: number;
  height: number;
  path: Vec2[]; // ordered path cells
  obstacles: Obstacle[];
  doors: HiddenDoor[];
  cues: MemoryCue[];
}

export interface RunnerState {
  pos: Vec2;
  pathIndex: number;
  alive: boolean;
  distance: number;
}

export interface ScoreState {
  distance: number;
  cuesCollected: number;
  doorsOpened: number;
  combo: number;
  multiplier: number;
  total: number;
}

export interface MemoryGraph {
  cues: MemoryCue[];
  doors: HiddenDoor[];
  visitedSeeds: number[];
}
