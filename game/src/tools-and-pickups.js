// The keeper's tools: each one bends the route, each one is limited.
import { directionByName } from './level-config.js';
import { findPath } from './maze-generator.js';
import { say } from './game-state.js';
import { sounds } from './audio-synth.js';
import { burstParticles, addFloater } from './render-effects.js';
import { teleportPlayer } from './player-movement.js';

export function fireFlare(state) {
  // A lantern flare paints the true route to key (or exit) for a few seconds.
  if (state.status !== 'playing') return;
  if (state.flaresLeft <= 0) { say(state, 'No flares left — trust the map you have filled.'); sounds.locked(); return; }
  state.flaresLeft -= 1;
  state.penaltySeconds += 2;
  const target = state.hasKey ? state.maze.exit : state.maze.keyCell;
  state.hintPath = findPath(state.maze.cells, state.config, state.player, target);
  state.hintUntil = state.elapsed + 4.5;
  sounds.flare();
  burstParticles(state, state.player.x, state.player.y, '#ffb84d', 26);
  addFloater(state, state.player.x, state.player.y - 0.7, 'FLARE +2s', '#ffcf7d');
  say(state, state.hasKey ? 'Flare lit: follow the gold sparks to the exit.' : 'Flare lit: gold sparks lead to the brass key.');
}

export function swingChisel(state) {
  // The hedge chisel cuts through the wall you face — a brand new route.
  if (state.status !== 'playing') return;
  if (state.chiselsLeft <= 0) { say(state, 'The chisel is blunt. No more shortcuts.'); sounds.locked(); return; }
  const direction = directionByName(state.player.facing);
  const { x, y } = state.player;
  const nx = x + direction.dx;
  const ny = y + direction.dy;
  if (nx < 0 || ny < 0 || nx >= state.config.cols || ny >= state.config.rows) {
    say(state, 'That is the garden wall itself — no cutting out.');
    sounds.bump();
    return;
  }
  if (!state.maze.cells[y][x].walls[direction.wall]) {
    say(state, 'No hedge that way — face a wall, then chisel (C).');
    return;
  }
  state.chiselsLeft -= 1;
  state.penaltySeconds += 3;
  state.maze.cells[y][x].walls[direction.wall] = false;
  state.maze.cells[ny][nx].walls[direction.opposite] = false;
  state.brokenWalls.push({ x, y, direction: direction.name });
  state.shake = Math.max(state.shake, 0.35);
  sounds.chisel();
  burstParticles(state, (x + nx) / 2, (y + ny) / 2, '#7dd87d', 34);
  addFloater(state, x, y - 0.7, 'HEDGE CUT +3s', '#a8ec9a');
  say(state, 'Hedge cut open! A shortcut of your own making.');
}

export function dropOrRecallChalk(state) {
  // First press plants a chalk mark; second press snaps you back to it.
  if (state.status !== 'playing') return;
  if (!state.chalk) {
    state.chalk = { x: state.player.x, y: state.player.y };
    sounds.gem();
    addFloater(state, state.player.x, state.player.y - 0.7, 'CHALK MARKED', '#ffffff');
    say(state, 'Chalk mark dropped. Press X again to snap back here.');
    return;
  }
  const mark = state.chalk;
  state.chalk = null;
  state.penaltySeconds += 2;
  burstParticles(state, state.player.x, state.player.y, '#ffffff', 22);
  teleportPlayer(state, mark.x, mark.y);
  burstParticles(state, mark.x, mark.y, '#ffffff', 22);
  addFloater(state, mark.x, mark.y - 0.7, 'SNAP BACK +2s', '#ffffff');
  sounds.flare();
  say(state, 'Back at your chalk mark — the detour is undone, the clock is not.');
}

export function walkToCell(state, targetX, targetY) {
  // Mouse: click any corridor and the keeper walks the known way there.
  if (state.status !== 'playing') return;
  const path = findPath(state.maze.cells, state.config, state.player, { x: targetX, y: targetY });
  if (path.length > 1) {
    state.autoPath = path.slice(1);
    state.moveQueue = [];
  }
}
