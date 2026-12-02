// High-score table panel — renders local high scores into an element.
import type { HighScoreEntry } from '../core/persistence';
import { sortHighScores, formatHighScore } from '../core/highscores';

export function renderHighScores(el: HTMLElement, entries: HighScoreEntry[], limit = 10): void {
  const sorted = sortHighScores(entries).slice(0, limit);
  const rows: string[] = ['<h3>High Scores</h3>'];
  if (sorted.length === 0) {
    rows.push('<p class="empty">No scores yet — finish a run to record one.</p>');
  } else {
    rows.push('<ol class="highscore-list">');
    sorted.forEach((e, i) => rows.push(`<li>${formatHighScore(e, i + 1)}</li>`));
    rows.push('</ol>');
  }
  el.innerHTML = rows.join('');
}
