// MemoryRunner entry point — wires the UI shell to the core engine.
import './ui/style.css';
import { generateLevel } from './core/level';
import { RunnerEngine } from './core/engine';
import { drawScene, CELL } from './ui/renderer';
import { renderMemoryLog } from './ui/memoryLog';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const logEl = document.getElementById('memory-log') as HTMLElement;
const ctx = canvas.getContext('2d')!;

const seed = (() => {
  const m = /[?&#]seed=(\d+)/.exec(location.search + location.hash);
  return m ? parseInt(m[1], 10) : Math.floor(Math.random() * 1e9);
})();

let level = generateLevel(seed);
let engine = new RunnerEngine(level);
let last = performance.now();
let time = 0;

function restart(): void {
  level = generateLevel(seed);
  engine = new RunnerEngine(level);
}

function loop(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  engine.update(dt);
  drawScene(ctx, {
    level: engine.level,
    state: engine.state,
    score: engine.score,
    memory: engine.memory,
    jumping: engine.jumping,
    jumpTimer: engine.jumpTimeLeft,
    jumpDuration: engine.opts.jumpDuration,
    paused: engine.paused,
    finished: engine.events.some(e => e.type === 'finish') && !engine.state.alive,
    dead: !engine.state.alive && !engine.events.some(e => e.type === 'finish'),
    time,
  }, canvas.width, canvas.height);
  renderMemoryLog(logEl, engine.memory, engine.score, seed);
  engine.events = [];
  requestAnimationFrame(loop);
}

function onKey(e: KeyboardEvent): void {
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); engine.jump(); }
  else if (e.code === 'KeyP') { engine.paused ? engine.resume() : engine.pause(); }
  else if (e.code === 'KeyR') { restart(); }
}

function onPointer(): void {
  if (engine.paused) { engine.resume(); return; }
  if (!engine.state.alive) { restart(); return; }
  engine.jump();
}

window.addEventListener('keydown', onKey);
canvas.addEventListener('pointerdown', onPointer);

requestAnimationFrame(loop);
