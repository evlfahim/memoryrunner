// MemoryRunner entry point — wires the UI shell to the core engine.
import './ui/style.css';
import { generateLevel } from './core/level';
import { RunnerEngine } from './core/engine';
import { drawScene } from './ui/renderer';
import { renderMemoryLog } from './ui/memoryLog';
import { renderLevelSelect } from './ui/levelSelect';
import { renderHighScores } from './ui/highScores';
import { IndexedDBPersistence, MemoryPersistence } from './core/persistence';
import type { HighScoreEntry } from './core/persistence';
import { decodeSeed, shareUrl } from './core/share';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const logEl = document.getElementById('memory-log') as HTMLElement;
const selectEl = document.getElementById('level-select') as HTMLElement;
const scoresEl = document.getElementById('high-scores') as HTMLElement;
const shareBtn = document.getElementById('share-btn') as HTMLButtonElement;
const contrastBtn = document.getElementById('contrast-btn') as HTMLButtonElement;
const statusEl = document.getElementById('status') as HTMLElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let highContrast = localStorage.getItem('mr-high-contrast') === '1';

function applyHighContrast(): void {
  document.documentElement.classList.toggle('high-contrast', highContrast);
  contrastBtn.setAttribute('aria-pressed', String(highContrast));
  contrastBtn.textContent = highContrast ? 'Normal contrast' : 'High contrast';
}

function announce(msg: string): void {
  statusEl.textContent = '';
  setTimeout(() => { statusEl.textContent = msg; }, 30);
}
const ctx = canvas.getContext('2d')!;

const DEFAULT_SEEDS = [1, 7, 42, 1337];

type Mode = 'level' | 'endless';

function initialSeed(): number {
  const fromUrl = decodeSeed(location.href);
  return fromUrl ?? Math.floor(Math.random() * 1e9);
}

let mode: Mode = 'level';
let seed = initialSeed();
let level = generateLevel(seed);
let engine = new RunnerEngine(level);
let last = performance.now();
let time = 0;
let persisted = false;
let highScores: HighScoreEntry[] = [];
let visitedSeeds: number[] = [];
let endlessToken = 0;
let endlessTimer: ReturnType<typeof setTimeout> | null = null;

function cancelEndlessTimer(): void {
  if (endlessTimer !== null) { clearTimeout(endlessTimer); endlessTimer = null; }
}

function getPersistence() {
  try { return new IndexedDBPersistence(); } catch { return new MemoryPersistence(); }
}

async function refreshScores(): Promise<void> {
  try {
    const p = getPersistence();
    highScores = await p.loadHighScores(10);
    const graph = await p.loadMemoryGraph();
    if (graph) visitedSeeds = graph.visitedSeeds;
  } catch { /* ignore */ }
  renderHighScores(scoresEl, highScores, 10);
  renderLevelSelect(selectEl, {
    seeds: Array.from(new Set([...DEFAULT_SEEDS, ...visitedSeeds])).slice(0, 8),
    currentSeed: seed,
    mode,
    onSelect: (s, m) => { mode = m; startRun(s); },
  });
}

async function persistMemory(eng: RunnerEngine): Promise<void> {
  const p = getPersistence();
  const graph = await p.loadMemoryGraph();
  const visited = Array.from(new Set([...(graph?.visitedSeeds ?? []), ...eng.memory.visitedSeeds]));
  await p.saveMemoryGraph({
    visitedSeeds: visited,
    totalCuesCollected: Math.max(graph?.totalCuesCollected ?? 0, eng.memory.totalCuesCollected),
    totalDoorsOpened: Math.max(graph?.totalDoorsOpened ?? 0, eng.memory.totalDoorsOpened),
  });
}

async function persistRun(): Promise<void> {
  if (persisted) return;
  persisted = true;
  try {
    const p = getPersistence();
    await persistMemory(engine);
    await p.saveHighScore({
      seed,
      score: engine.score.total,
      distance: engine.score.distance,
      cuesCollected: engine.score.cuesCollected,
      doorsOpened: engine.score.doorsOpened,
      date: new Date().toISOString(),
    });
    await refreshScores();
  } catch { /* persistence unavailable — ignore */ }
}

function startRun(newSeed: number): void {
  endlessToken++;
  cancelEndlessTimer();
  const oldEngine = engine;
  seed = newSeed;
  level = generateLevel(seed);
  engine = new RunnerEngine(level, {}, {
    visitedSeeds: oldEngine ? oldEngine.memory.visitedSeeds : undefined,
    totalCuesCollected: oldEngine ? oldEngine.memory.totalCuesCollected : undefined,
    totalDoorsOpened: oldEngine ? oldEngine.memory.totalDoorsOpened : undefined,
  });
  persisted = false;
  if (oldEngine) void persistMemory(oldEngine).catch(() => {});
  const url = new URL(location.href);
  url.searchParams.delete('seed');
  url.hash = `seed=${seed}`;
  history.replaceState(null, '', url);
  renderLevelSelect(selectEl, {
    seeds: Array.from(new Set([...DEFAULT_SEEDS, ...visitedSeeds])).slice(0, 8),
    currentSeed: seed,
    mode,
    onSelect: (s, m) => { mode = m; startRun(s); },
  });
}

function restart(): void { startRun(seed); }

function nextEndless(): void {
  const newSeed = Math.floor(Math.random() * 1e9);
  startRun(newSeed);
}

function scheduleEndlessAdvance(runEngine: RunnerEngine, token: number): void {
  cancelEndlessTimer();
  endlessTimer = setTimeout(() => {
    endlessTimer = null;
    if (token !== endlessToken) return; // stale — user restarted/changed seed
    if (engine !== runEngine) return; // run was replaced
    if (mode !== 'endless') return;
    nextEndless();
  }, 1200);
}

function loop(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  engine.update(dt);
  if (!engine.state.alive && !persisted) void persistRun();
  if (engine.finished && mode === 'endless' && !persisted) {
    // persist then auto-advance after a short beat
    const runEngine = engine;
    const token = endlessToken;
    void persistRun().then(() => scheduleEndlessAdvance(runEngine, token));
  }
  drawScene(ctx, {
    level: engine.level,
    path: engine.path,
    state: engine.state,
    score: engine.score,
    memory: engine.memory,
    jumping: engine.jumping,
    jumpTimer: engine.jumpTimeLeft,
    jumpDuration: engine.opts.jumpDuration,
    paused: engine.paused,
    finished: engine.finished,
    dead: engine.dead,
    time,
    reducedMotion: reduceMotion.matches,
    highContrast,
  }, canvas.width, canvas.height);
  renderMemoryLog(logEl, engine.memory, engine.score, seed);
  for (const ev of engine.events) {
    if (ev.type === 'cue') announce(`Cue collected: ${ev.kind}`);
    else if (ev.type === 'door') announce('Door opened');
    else if (ev.type === 'obstacle') announce('Game over');
    else if (ev.type === 'finish') announce('Level finished');
  }
  engine.events = [];
  requestAnimationFrame(loop);
}

function onKey(e: KeyboardEvent): void {
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); engine.jump(); }
  else if (e.code === 'KeyP') { engine.paused ? engine.resume() : engine.pause(); announce(engine.paused ? 'Paused' : 'Resumed'); }
  else if (e.code === 'KeyR') { restart(); announce('Run restarted'); }
  else if (e.code === 'KeyC') { toggleContrast(); }
}

function onPointer(): void {
  if (engine.paused) { engine.resume(); return; }
  if (!engine.state.alive) { restart(); return; }
  engine.jump();
}

function toggleContrast(): void {
  highContrast = !highContrast;
  localStorage.setItem('mr-high-contrast', highContrast ? '1' : '0');
  applyHighContrast();
  announce(highContrast ? 'High contrast on' : 'High contrast off');
}

contrastBtn.addEventListener('click', toggleContrast);

shareBtn.addEventListener('click', async () => {
  const url = shareUrl(location.href, seed);
  try {
    await navigator.clipboard.writeText(url);
    shareBtn.textContent = 'Link copied!';
  } catch {
    shareBtn.textContent = url;
  }
  setTimeout(() => { shareBtn.textContent = 'Copy share link'; }, 1500);
});

window.addEventListener('hashchange', () => {
  const s = decodeSeed(location.href);
  if (s !== null && s !== seed) startRun(s);
});

window.addEventListener('keydown', onKey);
canvas.addEventListener('pointerdown', onPointer);

applyHighContrast();
void refreshScores();
requestAnimationFrame(loop);
