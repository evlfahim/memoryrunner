// Level select / endless mode — small UI panel.
import type { HighScoreEntry } from '../core/persistence';

export interface LevelSelectOptions {
  seeds: number[];
  currentSeed: number;
  mode: 'level' | 'endless';
  onSelect: (seed: number, mode: 'level' | 'endless') => void;
}

export function renderLevelSelect(el: HTMLElement, opts: LevelSelectOptions): void {
  const { seeds, currentSeed, mode, onSelect } = opts;
  el.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'level-select';

  const title = document.createElement('h3');
  title.textContent = 'Level Select';
  wrap.appendChild(title);

  const modeRow = document.createElement('div');
  modeRow.className = 'mode-row';
  for (const m of ['level', 'endless'] as const) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mode-btn' + (mode === m ? ' active' : '');
    btn.textContent = m === 'level' ? 'Level' : 'Endless';
    btn.setAttribute('aria-pressed', String(mode === m));
    btn.addEventListener('click', () => onSelect(currentSeed, m));
    modeRow.appendChild(btn);
  }
  wrap.appendChild(modeRow);

  const seedRow = document.createElement('div');
  seedRow.className = 'seed-row';
  for (const s of seeds) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seed-btn' + (s === currentSeed ? ' active' : '');
    btn.textContent = String(s);
    btn.setAttribute('aria-pressed', String(s === currentSeed));
    btn.addEventListener('click', () => onSelect(s, mode));
    seedRow.appendChild(btn);
  }
  const randomBtn = document.createElement('button');
  randomBtn.type = 'button';
  randomBtn.className = 'seed-btn random';
  randomBtn.textContent = '🎲';
  randomBtn.title = 'Random seed';
  randomBtn.addEventListener('click', () => onSelect(Math.floor(Math.random() * 1e9), mode));
  seedRow.appendChild(randomBtn);
  wrap.appendChild(seedRow);

  el.appendChild(wrap);
}
