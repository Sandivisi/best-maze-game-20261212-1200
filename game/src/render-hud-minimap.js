// The counted run: big HUD chips, the map that fills as you explore,
// tool buttons, objectives and the level-cleared celebration.
import { VIEW, drawBrassKey } from './render-maze.js';
import { exploredPercent, formatClock, runScore } from './game-state.js';
import { cellKey } from './maze-generator.js';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawHud(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('LANTERN LABYRINTH', 26, 44);
  ctx.fillStyle = '#bfe8dd';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText(`Level ${state.level} · ${state.config.name}`, 28, 72);
  const chips = [
    ['TIME', formatClock(state.elapsed), '#ffffff'],
    ['STEPS', `${state.steps} / par ${state.maze.parSteps}`, '#ffffff'],
    ['SCORE', runScore(state).toLocaleString('en-US'), '#ffd34d'],
    ['GEMS', `${state.gemsTaken.size}/${state.maze.gems.length}`, '#5ee7e0'],
    ['KEY', state.hasKey ? 'IN HAND' : 'HIDDEN', state.hasKey ? '#ffd34d' : '#ff9a86'],
  ];
  let chipX = 470;
  for (const [label, value, color] of chips) {
    const w = label === 'STEPS' ? 168 : label === 'SCORE' ? 150 : 128;
    roundedRect(ctx, chipX, 16, w, 66, 12);
    ctx.fillStyle = 'rgba(8,34,44,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,211,77,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fd8c8';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(label, chipX + w / 2, 40);
    ctx.fillStyle = color;
    ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText(value, chipX + w / 2, 71);
    chipX += w + 10;
  }
  ctx.textAlign = 'left';
}

export function drawSidePanel(ctx, state, now) {
  const x = VIEW.panelX;
  const w = VIEW.panelW;
  roundedRect(ctx, x, 104, w, 556, 16);
  ctx.fillStyle = 'rgba(7,30,40,0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,77,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawMinimap(ctx, state, x + 18, 122, w - 36, now);
  drawObjectives(ctx, state, x + 20, 398);
  drawToolButtons(ctx, state, x + 18, 512, w - 36);
}

function drawMinimap(ctx, state, x, y, w, now) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('MAP FILLS AS YOU GO', x, y + 4);
  const percent = exploredPercent(state);
  ctx.fillStyle = '#5ee7e0';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${percent}%`, x + w, y + 4);
  ctx.textAlign = 'left';
  const mapY = y + 16;
  const cell = Math.min(w / state.config.cols, 218 / state.config.rows);
  const mapW = cell * state.config.cols;
  const mapH = cell * state.config.rows;
  const mapX = x + (w - mapW) / 2;
  roundedRect(ctx, mapX - 6, mapY - 6, mapW + 12, mapH + 12, 10);
  ctx.fillStyle = '#0a1c2c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(143,216,200,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let cy = 0; cy < state.config.rows; cy++) {
    for (let cx = 0; cx < state.config.cols; cx++) {
      const px = mapX + cx * cell;
      const py = mapY + cy * cell;
      const key = cellKey(cx, cy);
      if (state.revealed.has(key)) {
        ctx.fillStyle = state.visited.has(key) ? '#2e7d6b' : '#1d5266';
        ctx.fillRect(px, py, cell, cell);
      } else {
        ctx.fillStyle = '#10283c';
        ctx.fillRect(px, py, cell, cell);
      }
    }
  }
  // Walls of the explored part, so the filled map reads as corridors.
  ctx.strokeStyle = '#7dd87d';
  ctx.lineWidth = Math.max(1.6, cell * 0.16);
  ctx.beginPath();
  for (let cy = 0; cy < state.config.rows; cy++) {
    for (let cx = 0; cx < state.config.cols; cx++) {
      if (!state.revealed.has(cellKey(cx, cy))) continue;
      const walls = state.maze.cells[cy][cx].walls;
      const px = mapX + cx * cell;
      const py = mapY + cy * cell;
      if (walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (walls.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (walls.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    }
  }
  ctx.stroke();
  const dot = (cx, cy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mapX + (cx + 0.5) * cell, mapY + (cy + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const gem of state.maze.gems) {
    if (!state.gemsTaken.has(cellKey(gem.x, gem.y)) && state.revealed.has(cellKey(gem.x, gem.y))) {
      dot(gem.x, gem.y, '#5ee7e0', Math.max(2.4, cell * 0.2));
    }
  }
  if (!state.hasKey && state.revealed.has(cellKey(state.maze.keyCell.x, state.maze.keyCell.y))) {
    dot(state.maze.keyCell.x, state.maze.keyCell.y, '#ffd34d', Math.max(3.4, cell * 0.3));
  }
  // The exit star is always on the map: a way out worth finding.
  const ex = mapX + (state.maze.exit.x + 0.5) * cell;
  const ey = mapY + (state.maze.exit.y + 0.5) * cell;
  ctx.fillStyle = '#ffd34d';
  ctx.font = `bold ${Math.max(15, cell * 1.05)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('★', ex, ey + cell * 0.38);
  if (state.chalk) dot(state.chalk.x, state.chalk.y, '#ffffff', Math.max(3, cell * 0.26));
  const pulse = 1 + 0.25 * Math.sin(now * 0.01);
  dot(state.player.x, state.player.y, '#ff8a3d', Math.max(4, cell * 0.34) * pulse);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mapX + (state.player.x + 0.5) * cell, mapY + (state.player.y + 0.5) * cell, Math.max(5.5, cell * 0.46) * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#bfe8dd';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('★ exit    ● you    ● gem    ● key (once seen)', x, mapY + mapH + 28);
}

function drawObjectives(ctx, state, x, y) {
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('THE RUN', x, y);
  const lines = [
    [state.hasKey, state.hasKey ? 'Brass key — in hand' : 'Find the brass key (dead end)'],
    [state.status === 'won', 'Reach the golden EXIT arch'],
    [state.gemsTaken.size === state.maze.gems.length, `Ember gems ${state.gemsTaken.size}/${state.maze.gems.length} (+150 each)`],
    [false, `Thorns +5s · wisps +8s · penalties ${state.penaltySeconds}s`],
  ];
  ctx.font = '18px Georgia, serif';
  lines.forEach(([done, text], i) => {
    ctx.fillStyle = done ? '#7dd87d' : '#e8f6f0';
    ctx.fillText(`${done ? '✓' : '○'} ${text}`, x, y + 26 + i * 23);
  });
}

function drawToolButtons(ctx, state, x, y, w) {
  const tools = [
    { id: 'flare', label: `FLARE  [F]`, detail: `route sparks · ${state.flaresLeft} left`, color: '#ffb84d' },
    { id: 'chisel', label: `CHISEL  [C]`, detail: `cut faced hedge · ${state.chiselsLeft} left`, color: '#7dd87d' },
    { id: 'chalk', label: state.chalk ? 'SNAP  [X]' : 'CHALK  [X]', detail: state.chalk ? 'return to your mark' : 'plant a return point', color: '#ffffff' },
  ];
  state.buttons = [];
  const buttonW = (w - 16) / 3;
  tools.forEach((tool, i) => {
    const bx = x + i * (buttonW + 8);
    roundedRect(ctx, bx, y, buttonW, 74, 12);
    ctx.fillStyle = 'rgba(16,58,66,0.95)';
    ctx.fill();
    ctx.strokeStyle = tool.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = tool.color;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(tool.label, bx + buttonW / 2, y + 30);
    ctx.fillStyle = '#cfeee4';
    ctx.font = '14px Georgia, serif';
    wrapCentered(ctx, tool.detail, bx + buttonW / 2, y + 52, buttonW - 10, 16);
    state.buttons.push({ id: tool.id, x: bx, y, w: buttonW, h: 74 });
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fd8c8';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Click a corridor to walk there. Arrows / WASD move.', x, y + 102);
  ctx.fillText('R restarts the level · N next after a win.', x, y + 126);
}

function wrapCentered(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, cx, y + i * lineHeight));
}

export function drawMessageBar(ctx, state) {
  const y = 676;
  roundedRect(ctx, 26, y, 862, 36, 10);
  ctx.fillStyle = 'rgba(7,30,40,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,77,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 20px Georgia, serif';
  const text = state.elapsed < state.messageUntil
    ? state.message
    : 'Arrows / WASD or click to walk · F flare · C chisel · X chalk';
  ctx.fillText(text, 26 + 862 / 2, y + 25);
  ctx.textAlign = 'left';
}

export function drawWinOverlay(ctx, state, now) {
  if (state.status !== 'won') return;
  ctx.fillStyle = 'rgba(4,18,26,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620, h = 420;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  roundedRect(ctx, x, y, w, h, 22);
  const panel = ctx.createLinearGradient(x, y, x, y + h);
  panel.addColorStop(0, '#123a44');
  panel.addColorStop(1, '#0a2733');
  ctx.fillStyle = panel;
  ctx.fill();
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  drawBrassKey(ctx, VIEW.width / 2, y + 62, 52);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('LEVEL CLEARED!', VIEW.width / 2, y + 142);
  const stars = starRating(state);
  ctx.font = '44px Georgia, serif';
  ctx.fillStyle = '#ffd34d';
  ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), VIEW.width / 2, y + 192);
  ctx.fillStyle = '#e8f6f0';
  ctx.font = '24px Georgia, serif';
  const rows = [
    `Time ${formatClock(state.wonAt)}   ·   Steps ${state.steps} (par ${state.maze.parSteps})`,
    `Gems ${state.gemsTaken.size}/${state.maze.gems.length}   ·   Map explored ${exploredPercent(state)}%   ·   Penalties ${state.penaltySeconds}s`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, VIEW.width / 2, y + 238 + i * 36));
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(`SCORE ${runScore(state).toLocaleString('en-US')}`, VIEW.width / 2, y + 332);
  const pulse = 1 + 0.04 * Math.sin(now * 0.008);
  const bw = 300 * pulse, bh = 56;
  roundedRect(ctx, VIEW.width / 2 - bw / 2, y + h - 82, bw, bh, 14);
  ctx.fillStyle = '#e86a2e';
  ctx.fill();
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`NEXT GARDEN  [N]`, VIEW.width / 2, y + h - 45);
  state.buttons.push({ id: 'next', x: VIEW.width / 2 - bw / 2, y: y + h - 82, w: bw, h: bh });
  ctx.textAlign = 'left';
}

function starRating(state) {
  let stars = 1;
  if (state.steps <= state.maze.parSteps * 1.9) stars++;
  if (state.gemsTaken.size >= Math.ceil(state.maze.gems.length * 0.6) && state.penaltySeconds <= 8) stars++;
  return stars;
}
