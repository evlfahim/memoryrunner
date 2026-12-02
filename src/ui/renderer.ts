// Canvas renderer — draws the level, runner, cues, doors, obstacles, HUD.
import type { Level, RunnerState, ScoreState } from '../core/types';
import type { MemoryGraph } from '../core/memory';

export const CELL = 56;

export const CUE_COLORS: Record<string, string> = {
  sight: '#ffd166',
  sound: '#4cc9f0',
  touch: '#f72585',
  smell: '#80ed99',
  taste: '#ff9f1c',
};

export interface RenderInfo {
  level: Level;
  path?: readonly { x: number; y: number }[];
  state: RunnerState;
  score: ScoreState;
  memory: MemoryGraph;
  jumping: boolean;
  jumpTimer: number;
  jumpDuration: number;
  paused: boolean;
  finished: boolean;
  dead: boolean;
  time: number;
  reducedMotion?: boolean;
  highContrast?: boolean;
}

export function drawScene(ctx: CanvasRenderingContext2D, info: RenderInfo, canvasW: number, canvasH: number): void {
  const { level, state } = info;
  const hc = !!info.highContrast;
  const bg = hc ? '#000' : '#0d0f1a';
  const pathFill = hc ? '#333' : '#1d2140';
  const camX = Math.max(0, Math.min(level.width * CELL - canvasW, state.pos.x * CELL - canvasW * 0.35));
  const camY = Math.max(0, Math.min(level.height * CELL - canvasH, state.pos.y * CELL - canvasH * 0.5));

  // background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // path cells
  for (const cell of info.path ?? level.path) {
    const sx = cell.x * CELL - camX, sy = cell.y * CELL - camY;
    if (sx < -CELL || sx > canvasW || sy < -CELL || sy > canvasH) continue;
    ctx.fillStyle = pathFill;
    ctx.fillRect(sx + 1, sy + 1, CELL - 2, CELL - 2);
  }

  // doors
  for (const door of info.memory.doors) {
    const sx = door.pos.x * CELL - camX, sy = door.pos.y * CELL - camY;
    if (sx < -CELL || sx > canvasW || sy < -CELL || sy > canvasH) continue;
    if (door.revealed) {
      ctx.fillStyle = '#2a9d8f';
      ctx.fillRect(sx + 6, sy + 4, CELL - 12, CELL - 8);
      ctx.fillStyle = '#0d0f1a';
      ctx.fillRect(sx + 14, sy + 14, CELL - 28, CELL - 18);
    } else {
      ctx.strokeStyle = 'rgba(232,230,240,0.35)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + 8, sy + 6, CELL - 16, CELL - 12);
      ctx.setLineDash([]);
    }
  }

  // obstacles
  for (const obs of level.obstacles) {
    const sx = obs.pos.x * CELL - camX, sy = obs.pos.y * CELL - camY;
    if (sx < -CELL || sx > canvasW || sy < -CELL || sy > canvasH) continue;
    if (obs.kind === 'block') {
      ctx.fillStyle = '#e76f51';
      ctx.fillRect(sx + 10, sy + 10, CELL - 20, CELL - 20);
    } else {
      ctx.fillStyle = '#e9c46a';
      ctx.beginPath();
      ctx.moveTo(sx + 12, sy + CELL - 12);
      ctx.lineTo(sx + CELL / 2, sy + 12);
      ctx.lineTo(sx + CELL - 12, sy + CELL - 12);
      ctx.closePath();
      ctx.fill();
    }
  }

  // cues
  for (const cue of info.memory.cues) {
    if (cue.collected) continue;
    const sx = cue.pos.x * CELL - camX, sy = cue.pos.y * CELL - camY;
    if (sx < -CELL || sx > canvasW || sy < -CELL || sy > canvasH) continue;
    const pulse = info.reducedMotion ? 1 : 1 + 0.15 * Math.sin(info.time * 5 + cue.pos.x);
    ctx.fillStyle = CUE_COLORS[cue.kind] ?? '#fff';
    ctx.beginPath();
    ctx.arc(sx + CELL / 2, sy + CELL / 2, (CELL / 4) * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d0f1a';
    ctx.font = `bold ${Math.floor(CELL / 3)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cue.kind[0].toUpperCase(), sx + CELL / 2, sy + CELL / 2 + 1);
  }

  // runner
  const rx = state.pos.x * CELL - camX + CELL / 2;
  const ry = state.pos.y * CELL - camY + CELL / 2;
  const jumpT = info.jumping ? info.jumpTimer / info.jumpDuration : 0;
  const jumpH = info.jumping ? Math.sin((1 - jumpT) * Math.PI) * CELL * 0.9 : 0;
  ctx.fillStyle = '#f4f1ff';
  ctx.beginPath();
  ctx.arc(rx, ry - jumpH, CELL / 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7b61ff';
  ctx.beginPath();
  ctx.arc(rx, ry - jumpH, CELL / 5, 0, Math.PI * 2);
  ctx.fill();

  drawHud(ctx, info, canvasW);

  if (info.paused) overlay(ctx, canvasW, canvasH, 'PAUSED', 'Press P or tap to resume', hc);
  else if (info.finished) overlay(ctx, canvasW, canvasH, 'FINISHED', 'Press R to restart', hc);
  else if (info.dead) overlay(ctx, canvasW, canvasH, 'GAME OVER', 'Press R to restart', hc);
}

function drawHud(ctx: CanvasRenderingContext2D, info: RenderInfo, canvasW: number): void {
  const { score } = info;
  const hc = !!info.highContrast;
  const hudBg = hc ? '#000' : 'rgba(13,15,26,0.75)';
  const hudText = hc ? '#fff' : '#e8e6f0';
  const hudAccent = '#ffd166';
  ctx.fillStyle = hudBg;
  ctx.fillRect(0, 0, canvasW, 44);
  ctx.fillStyle = hudText;
  ctx.font = 'bold 16px system-ui';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${score.total}`, 12, 22);
  ctx.fillText(`DIST ${score.distance}`, 150, 22);
  ctx.fillText(`CUES ${score.cuesCollected}`, 280, 22);
  ctx.fillText(`DOORS ${score.doorsOpened}`, 410, 22);
  ctx.fillStyle = hudAccent;
  ctx.fillText(`COMBO x${score.multiplier} (${score.combo})`, 560, 22);
}

function overlay(ctx: CanvasRenderingContext2D, w: number, h: number, title: string, sub: string, hc = false): void {
  ctx.fillStyle = hc ? 'rgba(0,0,0,0.85)' : 'rgba(13,15,26,0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = hc ? '#fff' : '#e8e6f0';
  ctx.font = 'bold 42px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, w / 2, h / 2 - 16);
  ctx.font = '18px system-ui';
  ctx.fillStyle = hc ? '#fff' : '#a9a6c0';
  ctx.fillText(sub, w / 2, h / 2 + 26);
}
