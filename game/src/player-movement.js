// Stepping through the hedge: smooth cell-to-cell glides, bump feedback,
// pickups, thorn traps, the locked exit and the win.
import { directionByName } from './level-config.js';
import { cellKey } from './maze-generator.js';
import { revealAround, say } from './game-state.js';
import { sounds } from './audio-synth.js';
import { burstParticles, addFloater } from './render-effects.js';

const STEP_SECONDS = 0.115;

export function queueMove(state, directionName) {
  if (state.status !== 'playing') return;
  state.autoPath = [];
  if (state.moveQueue.length < 3) state.moveQueue.push(directionName);
}

export function updatePlayer(state, dt) {
  if (state.status !== 'playing') return;
  if (!state.moveAnim && state.autoPath.length) {
    const next = state.autoPath.shift();
    const dx = next.x - state.player.x;
    const dy = next.y - state.player.y;
    const name = dx === 1 ? 'east' : dx === -1 ? 'west' : dy === 1 ? 'south' : 'north';
    state.moveQueue.push(name);
  }
  if (!state.moveAnim && state.moveQueue.length) {
    beginStep(state, state.moveQueue.shift());
  }
  if (state.moveAnim) {
    const anim = state.moveAnim;
    anim.t += dt / STEP_SECONDS;
    const t = Math.min(1, anim.t);
    const eased = t * t * (3 - 2 * t);
    state.player.drawX = anim.fromX + (anim.toX - anim.fromX) * eased;
    state.player.drawY = anim.fromY + (anim.toY - anim.fromY) * eased;
    if (t >= 1) {
      state.moveAnim = null;
      arriveAtCell(state);
    }
  }
}

function beginStep(state, directionName) {
  const direction = directionByName(directionName);
  state.player.facing = directionName;
  const { x, y } = state.player;
  const cell = state.maze.cells[y][x];
  if (cell.walls[direction.wall]) {
    state.shake = Math.max(state.shake, 0.16);
    sounds.bump();
    addFloater(state, x, y - 0.4, 'HEDGE!', '#ffb3a0');
    return;
  }
  const toX = x + direction.dx;
  const toY = y + direction.dy;
  state.moveAnim = { fromX: x, fromY: y, toX, toY, t: 0 };
  state.player.x = toX;
  state.player.y = toY;
  state.steps += 1;
  sounds.step();
}

function arriveAtCell(state) {
  const { x, y } = state.player;
  state.player.drawX = x;
  state.player.drawY = y;
  state.visited.add(cellKey(x, y));
  state.trail.push({ x, y });
  if (state.trail.length > 220) state.trail.shift();
  revealAround(state, x, y);
  collectPickups(state, x, y);
  springThornTrap(state, x, y);
  checkExit(state, x, y);
}

function collectPickups(state, x, y) {
  const key = cellKey(x, y);
  const gemHere = state.maze.gems.some((g) => g.x === x && g.y === y);
  if (gemHere && !state.gemsTaken.has(key)) {
    state.gemsTaken.add(key);
    sounds.gem();
    burstParticles(state, x, y, '#5ee7e0', 16);
    addFloater(state, x, y - 0.5, '+150 GEM', '#8ff5ee');
    say(state, `Ember gem ${state.gemsTaken.size}/${state.maze.gems.length} — wrong turns can still pay.`);
  }
  if (!state.hasKey && x === state.maze.keyCell.x && y === state.maze.keyCell.y) {
    state.hasKey = true;
    sounds.key();
    burstParticles(state, x, y, '#ffd34d', 30);
    addFloater(state, x, y - 0.6, 'BRASS KEY!', '#ffd34d');
    say(state, 'Brass key in hand — the Ember Exit is open. Run!', 4);
  }
}

function springThornTrap(state, x, y) {
  const key = cellKey(x, y);
  const trapHere = state.maze.traps.some((t) => t.x === x && t.y === y);
  if (!trapHere || state.trapsSprung.has(key)) return;
  state.trapsSprung.add(key);
  state.penaltySeconds += 5;
  state.elapsed += 5;
  state.flash = 0.35;
  state.shake = Math.max(state.shake, 0.3);
  sounds.thorn();
  burstParticles(state, x, y, '#ff7a66', 20);
  addFloater(state, x, y - 0.6, 'THORNS +5s', '#ff9a86');
  say(state, 'Thorn snare! A dead end costs 5 seconds.');
}

function checkExit(state, x, y) {
  if (x !== state.maze.exit.x || y !== state.maze.exit.y) return;
  if (!state.hasKey) {
    sounds.locked();
    addFloater(state, x, y - 0.6, 'LOCKED — FIND KEY', '#ffd34d');
    say(state, 'The Ember Exit is chained. The brass key hides in a dead end.', 4);
    return;
  }
  state.status = 'won';
  state.wonAt = state.elapsed;
  sounds.win();
  burstParticles(state, x, y, '#ffd34d', 70);
  burstParticles(state, x, y, '#5ee7e0', 40);
  say(state, 'Out of the hedge and into the dawn!', 6);
}

export function teleportPlayer(state, x, y) {
  state.player.x = x;
  state.player.y = y;
  state.player.drawX = x;
  state.player.drawY = y;
  state.moveAnim = null;
  state.moveQueue = [];
  state.autoPath = [];
  revealAround(state, x, y);
  state.visited.add(cellKey(x, y));
}
