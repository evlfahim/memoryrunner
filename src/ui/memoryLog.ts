// Memory-log panel — shows what the runner remembers (cues, doors, seeds).
import type { MemoryGraph } from '../core/memory';
import type { ScoreState } from '../core/types';

export function renderMemoryLog(el: HTMLElement, memory: MemoryGraph, score: ScoreState, seed: number): void {
  const cues = memory.cues;
  const doors = memory.doors;
  const collected = cues.filter(c => c.collected);
  const revealed = doors.filter(d => d.revealed);

  const rows: string[] = [];
  rows.push(`<h2>Memory Log</h2>`);
  rows.push(`<p class="seed">Seed <strong>${seed}</strong></p>`);
  rows.push(`<div class="stat"><span>Cues</span><strong>${collected.length}/${cues.length}</strong></div>`);
  rows.push(`<div class="stat"><span>Doors</span><strong>${revealed.length}/${doors.length}</strong></div>`);
  rows.push(`<div class="stat"><span>Combo</span><strong>x${score.multiplier} (${score.combo})</strong></div>`);
  rows.push(`<div class="stat"><span>Score</span><strong>${score.total}</strong></div>`);

  rows.push(`<h3>Collected cues</h3>`);
  if (collected.length === 0) rows.push(`<p class="empty">Nothing remembered yet.</p>`);
  else {
    rows.push('<ul class="cue-list">');
    for (const c of collected) rows.push(`<li><span class="dot" style="background:${cueColor(c.kind)}"></span>${c.kind}</li>`);
    rows.push('</ul>');
  }

  rows.push(`<h3>Doors</h3>`);
  if (doors.length === 0) rows.push(`<p class="empty">No doors in this level.</p>`);
  else {
    rows.push('<ul class="door-list">');
    for (const d of doors) {
      rows.push(`<li class="${d.revealed ? 'open' : 'locked'}">${d.revealed ? '🔓' : '🔒'} ${d.requiresCue}</li>`);
    }
    rows.push('</ul>');
  }

  rows.push(`<h3>Visited seeds</h3>`);
  const seeds = memory.visitedSeeds;
  rows.push(seeds.length ? `<p class="seeds">${seeds.slice(-8).join(', ')}</p>` : `<p class="empty">—</p>`);

  el.innerHTML = rows.join('');
}

function cueColor(kind: string): string {
  const map: Record<string, string> = {
    sight: '#ffd166', sound: '#4cc9f0', touch: '#f72585', smell: '#80ed99', taste: '#ff9f1c',
  };
  return map[kind] ?? '#fff';
}
