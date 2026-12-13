// Drawing the moonlit hedge garden: stone paths, leafy walls, the keeper,
// gems, thorns, wisps and the glowing Ember Exit.
import { cellKey } from './maze-generator.js';

export const VIEW = { width: 1280, height: 720, mazeX: 26, mazeY: 104, mazeW: 862, mazeH: 556, panelX: 908, panelW: 346 };

export function mazeLayout(state) {
  const cell = Math.floor(Math.min(VIEW.mazeW / state.config.cols, VIEW.mazeH / state.config.rows));
  const width = cell * state.config.cols;
  const height = cell * state.config.rows;
  return {
    cell,
    originX: VIEW.mazeX + (VIEW.mazeW - width) / 2,
    originY: VIEW.mazeY + (VIEW.mazeH - height) / 2,
    width, height,
  };
}

function hashNoise(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 1274126177) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
}

export function drawBackdrop(ctx, state, now) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#0a2036');
  sky.addColorStop(0.55, '#0c2b33');
  sky.addColorStop(1, '#071a1c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Fireflies drifting over the garden.
  for (let i = 0; i < 46; i++) {
    const fx = (hashNoise(i, 7, 3) * VIEW.width + Math.sin(now * 0.0004 + i) * 18 + VIEW.width) % VIEW.width;
    const fy = hashNoise(i, 11, 5) * VIEW.height + Math.cos(now * 0.0005 + i * 1.7) * 12;
    const glow = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.002 + i * 2.3));
    ctx.globalAlpha = glow * 0.7;
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawMaze(ctx, state, layout, now) {
  const { cell, originX, originY, width, height } = layout;
  ctx.save();
  if (state.shake > 0) {
    const magnitude = state.shake * 14;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  drawStoneFloor(ctx, state, layout);
  drawTrailAndHint(ctx, state, layout, now);
  drawPickupsAndTraps(ctx, state, layout, now);
  drawHedgeWalls(ctx, state, layout);
  drawExitArch(ctx, state, layout, now);
  drawChalkMark(ctx, state, layout, now);
  for (const wisp of state.wisps) drawWisp(ctx, state, layout, wisp, now);
  drawKeeper(ctx, state, layout, now);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,211,77,0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(originX - 5, originY - 5, width + 10, height + 10);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,70,50,${Math.min(0.32, state.flash * 0.6)})`;
    ctx.fillRect(originX, originY, width, height);
  }
}

function drawStoneFloor(ctx, state, layout) {
  const { cell, originX, originY } = layout;
  for (let y = 0; y < state.config.rows; y++) {
    for (let x = 0; x < state.config.cols; x++) {
      const px = originX + x * cell;
      const py = originY + y * cell;
      const checker = (x + y) % 2 === 0;
      ctx.fillStyle = checker ? '#1d4250' : '#183845';
      ctx.fillRect(px, py, cell, cell);
      ctx.fillStyle = checker ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.10)';
      ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
      // Moss flecks on the flagstones.
      ctx.fillStyle = 'rgba(96,190,120,0.35)';
      for (let i = 0; i < 3; i++) {
        const mx = px + hashNoise(x, y, i) * cell;
        const my = py + hashNoise(y, x, i + 9) * cell;
        ctx.beginPath();
        ctx.arc(mx, my, Math.max(1.4, cell * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawTrailAndHint(ctx, state, layout, now) {
  const { cell, originX, originY } = layout;
  // Footprints: where you have already walked glows warm.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (state.trail.length > 1) {
    ctx.strokeStyle = 'rgba(255,184,77,0.27)';
    ctx.lineWidth = Math.max(4, cell * 0.21);
    ctx.beginPath();
    state.trail.forEach((c, i) => {
      const px = originX + (c.x + 0.5) * cell;
      const py = originY + (c.y + 0.5) * cell;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  // Flare sparks: the true route, briefly lit.
  if (state.hintPath.length > 1 && state.elapsed < state.hintUntil) {
    const pulse = 0.65 + 0.35 * Math.sin(now * 0.012);
    ctx.strokeStyle = `rgba(255,211,77,${pulse})`;
    ctx.lineWidth = Math.max(4, cell * 0.17);
    ctx.setLineDash([cell * 0.34, cell * 0.22]);
    ctx.lineDashOffset = -now * 0.05;
    ctx.beginPath();
    state.hintPath.forEach((c, i) => {
      const px = originX + (c.x + 0.5) * cell;
      const py = originY + (c.y + 0.5) * cell;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawPickupsAndTraps(ctx, state, layout, now) {
  const { cell, originX, originY } = layout;
  for (const trap of state.maze.traps) {
    const sprung = state.trapsSprung.has(cellKey(trap.x, trap.y));
    drawThorns(ctx, originX + (trap.x + 0.5) * cell, originY + (trap.y + 0.5) * cell, cell, sprung);
  }
  for (const gem of state.maze.gems) {
    if (state.gemsTaken.has(cellKey(gem.x, gem.y))) continue;
    const bob = Math.sin(now * 0.004 + gem.x * 1.3 + gem.y) * cell * 0.05;
    drawGem(ctx, originX + (gem.x + 0.5) * cell, originY + (gem.y + 0.5) * cell + bob, cell);
  }
  if (!state.hasKey) {
    const k = state.maze.keyCell;
    const bob = Math.sin(now * 0.005) * cell * 0.06;
    drawBrassKey(ctx, originX + (k.x + 0.5) * cell, originY + (k.y + 0.5) * cell + bob, cell);
  }
}

function drawThorns(ctx, cx, cy, cell, sprung) {
  ctx.strokeStyle = sprung ? 'rgba(140,90,80,0.8)' : '#e2604d';
  ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * cell * 0.2 - cell * 0.12, cy + cell * 0.26);
    ctx.quadraticCurveTo(cx + i * cell * 0.2, cy - cell * 0.05, cx + i * cell * 0.2 + cell * 0.1, cy - cell * 0.3);
    ctx.stroke();
  }
  ctx.fillStyle = sprung ? 'rgba(160,110,100,0.9)' : '#ff8a70';
  ctx.beginPath();
  ctx.arc(cx, cy + cell * 0.28, cell * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

function drawGem(ctx, cx, cy, cell) {
  const r = cell * 0.26;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 2.1);
  glow.addColorStop(0, 'rgba(94,231,224,0.55)');
  glow.addColorStop(1, 'rgba(94,231,224,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5ee7e0';
  ctx.strokeStyle = '#d9fffc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.72, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.72, cy);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(cx - r * 0.2, cy - r * 0.3, r * 0.16, 0, Math.PI * 2); ctx.fill();
}

export function drawBrassKey(ctx, cx, cy, cell) {
  const r = cell * 0.3;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 2.4);
  glow.addColorStop(0, 'rgba(255,211,77,0.6)');
  glow.addColorStop(1, 'rgba(255,211,77,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, r * 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = Math.max(3, cell * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx - r * 0.45, cy - r * 0.35, r * 0.52, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.1, cy);
  ctx.lineTo(cx + r * 1.05, cy + r * 0.95);
  ctx.moveTo(cx + r * 0.62, cy + r * 0.55);
  ctx.lineTo(cx + r * 1.02, cy + r * 0.28);
  ctx.moveTo(cx + r * 0.92, cy + r * 0.82);
  ctx.lineTo(cx + r * 1.3, cy + r * 0.55);
  ctx.stroke();
}

function drawExitArch(ctx, state, layout, now) {
  const { cell, originX, originY } = layout;
  const ex = state.maze.exit;
  const cx = originX + (ex.x + 0.5) * cell;
  const cy = originY + (ex.y + 0.5) * cell;
  const pulse = 0.75 + 0.25 * Math.sin(now * 0.006);
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 1.5);
  glow.addColorStop(0, `rgba(255,190,60,${0.75 * pulse})`);
  glow.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, cell * 1.5, 0, Math.PI * 2); ctx.fill();
  // Stone arch with a dawn doorway.
  ctx.fillStyle = state.hasKey ? '#ffca55' : '#c98f3d';
  const w = cell * 0.78, h = cell * 0.92;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy - h * 0.08);
  ctx.quadraticCurveTo(cx, cy - h * 0.72, cx + w / 2, cy - h * 0.08);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = state.hasKey ? '#fff3c4' : '#7a5a33';
  const iw = w * 0.62, ih = h * 0.8;
  ctx.beginPath();
  ctx.moveTo(cx - iw / 2, cy + h / 2);
  ctx.lineTo(cx - iw / 2, cy - ih * 0.05);
  ctx.quadraticCurveTo(cx, cy - ih * 0.62, cx + iw / 2, cy - ih * 0.05);
  ctx.lineTo(cx + iw / 2, cy + h / 2);
  ctx.closePath();
  ctx.fill();
  if (!state.hasKey) {
    ctx.strokeStyle = '#3a2c18';
    ctx.lineWidth = Math.max(3, cell * 0.09);
    ctx.beginPath();
    ctx.moveTo(cx - iw / 2, cy - ih * 0.18); ctx.lineTo(cx + iw / 2, cy + ih * 0.3);
    ctx.moveTo(cx + iw / 2, cy - ih * 0.18); ctx.lineTo(cx - iw / 2, cy + ih * 0.3);
    ctx.stroke();
  }
  ctx.font = `bold ${Math.max(15, cell * 0.42)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(30,18,4,0.9)';
  const labelY = ex.y === 0 ? cy + cell * 0.86 : cy - cell * 0.62;
  ctx.strokeText('EXIT', cx, labelY);
  ctx.fillStyle = '#ffd34d';
  ctx.fillText('EXIT', cx, labelY);
}

function drawHedgeWalls(ctx, state, layout) {
  const { cell, originX, originY } = layout;
  ctx.lineCap = 'round';
  const segments = [];
  for (let y = 0; y < state.config.rows; y++) {
    for (let x = 0; x < state.config.cols; x++) {
      const walls = state.maze.cells[y][x].walls;
      const px = originX + x * cell;
      const py = originY + y * cell;
      if (walls.n) segments.push([px, py, px + cell, py, x, y, 1]);
      if (walls.w) segments.push([px, py, px, py + cell, x, y, 2]);
      if (y === state.config.rows - 1 && walls.s) segments.push([px, py + cell, px + cell, py + cell, x, y, 3]);
      if (x === state.config.cols - 1 && walls.e) segments.push([px + cell, py, px + cell, py + cell, x, y, 4]);
    }
  }
  // Dark hedge body, then a leafy highlight pass.
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass === 0 ? '#0e3d24' : '#1d6b3a';
    ctx.lineWidth = pass === 0 ? Math.max(7, cell * 0.3) : Math.max(4, cell * 0.19);
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segments) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
    ctx.stroke();
  }
  // Leaf speckles + the odd pale flower along the hedge tops.
  for (const [x1, y1, x2, y2, gx, gy, salt] of segments) {
    for (let i = 0; i < 3; i++) {
      const t = hashNoise(gx, gy, salt * 10 + i);
      const lx = x1 + (x2 - x1) * t + (hashNoise(gy, gx, i) - 0.5) * cell * 0.16;
      const ly = y1 + (y2 - y1) * t + (hashNoise(gx, gy, i + 4) - 0.5) * cell * 0.16;
      ctx.fillStyle = i === 2 && hashNoise(gx, gy, salt) > 0.86 ? '#ffb7d5' : 'rgba(120,225,140,0.75)';
      ctx.beginPath();
      ctx.arc(lx, ly, Math.max(1.6, cell * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawChalkMark(ctx, state, layout, now) {
  if (!state.chalk) return;
  const { cell, originX, originY } = layout;
  const cx = originX + (state.chalk.x + 0.5) * cell;
  const cy = originY + (state.chalk.y + 0.5) * cell;
  ctx.strokeStyle = `rgba(255,255,255,${0.7 + 0.3 * Math.sin(now * 0.008)})`;
  ctx.lineWidth = Math.max(3, cell * 0.09);
  const r = cell * 0.21;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
  ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2); ctx.stroke();
}

function drawWisp(ctx, state, layout, wisp, now) {
  const { cell, originX, originY } = layout;
  const cx = originX + (wisp.drawX + 0.5) * cell;
  const cy = originY + (wisp.drawY + 0.5) * cell + Math.sin(now * 0.006 + wisp.phase) * cell * 0.07;
  const r = cell * 0.34;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 2.2);
  glow.addColorStop(0, 'rgba(178,120,255,0.65)');
  glow.addColorStop(1, 'rgba(140,80,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a86fe8';
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.15, r, Math.PI, 0);
  ctx.quadraticCurveTo(cx + r, cy + r * 0.75, cx + r * 0.55, cy + r * 0.45);
  ctx.quadraticCurveTo(cx + r * 0.25, cy + r * 0.95, cx, cy + r * 0.5);
  ctx.quadraticCurveTo(cx - r * 0.25, cy + r * 0.95, cx - r * 0.55, cy + r * 0.45);
  ctx.quadraticCurveTo(cx - r, cy + r * 0.75, cx - r, cy - r * 0.15);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - r * 0.34, cy - r * 0.2, r * 0.17, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.34, cy - r * 0.2, r * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1050';
  ctx.beginPath();
  ctx.arc(cx - r * 0.34, cy - r * 0.16, r * 0.09, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.34, cy - r * 0.16, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

function drawKeeper(ctx, state, layout, now) {
  const { cell, originX, originY } = layout;
  const cx = originX + (state.player.drawX + 0.5) * cell;
  const bob = state.moveAnim ? Math.abs(Math.sin(now * 0.03)) * cell * 0.05 : Math.sin(now * 0.004) * cell * 0.02;
  const cy = originY + (state.player.drawY + 0.5) * cell - bob;
  const r = cell * 0.42;
  const blink = state.elapsed < state.invulnerableUntil && Math.floor(now / 120) % 2 === 0;
  // Lantern light pool.
  const light = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 1.7);
  light.addColorStop(0, 'rgba(255,205,90,0.5)');
  light.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.arc(cx, cy, cell * 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = blink ? 0.45 : 1;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 1.05, r * 0.85, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak.
  ctx.fillStyle = '#e86a2e';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.15);
  ctx.quadraticCurveTo(cx + r * 1.05, cy - r * 0.2, cx + r * 0.8, cy + r * 1.0);
  ctx.quadraticCurveTo(cx, cy + r * 0.72, cx - r * 0.8, cy + r * 1.0);
  ctx.quadraticCurveTo(cx - r * 1.05, cy - r * 0.2, cx, cy - r * 1.15);
  ctx.fill();
  ctx.fillStyle = '#c24e1c';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.15);
  ctx.quadraticCurveTo(cx + r * 0.55, cy - r * 0.1, cx + r * 0.42, cy + r * 0.9);
  ctx.quadraticCurveTo(cx, cy + r * 0.66, cx - r * 0.42, cy + r * 0.9);
  ctx.quadraticCurveTo(cx - r * 0.55, cy - r * 0.1, cx, cy - r * 1.15);
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#f4c48a';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.52, r * 0.52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a3b12';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.66, r * 0.56, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillStyle = '#33200f';
  const look = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] }[state.player.facing];
  ctx.beginPath();
  ctx.arc(cx - r * 0.2 + look[0] * r * 0.1, cy - r * 0.5 + look[1] * r * 0.08, r * 0.09, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.2 + look[0] * r * 0.1, cy - r * 0.5 + look[1] * r * 0.08, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  // Scarf.
  ctx.fillStyle = '#2ea8a0';
  ctx.fillRect(cx - r * 0.5, cy - r * 0.08, r, r * 0.24);
  // Lantern in hand.
  const lx = cx + r * 1.0;
  const ly = cy + r * 0.25 + Math.sin(now * 0.007) * r * 0.06;
  ctx.strokeStyle = '#5a3a16';
  ctx.lineWidth = Math.max(2, cell * 0.05);
  ctx.beginPath(); ctx.moveTo(cx + r * 0.45, cy + r * 0.1); ctx.lineTo(lx, ly - r * 0.42); ctx.stroke();
  ctx.fillStyle = '#ffd34d';
  ctx.strokeStyle = '#8a5a16';
  ctx.lineWidth = 2;
  const lw = r * 0.52, lh = r * 0.66;
  ctx.beginPath(); ctx.rect(lx - lw / 2, ly - lh / 2, lw, lh); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath(); ctx.arc(lx, ly, r * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}
