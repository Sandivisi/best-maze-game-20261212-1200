// Lantern Labyrinth — Ember Exit. Boot, game loop, level flow and the
// staged scenes used for screenshots (?shot=cover|harder|tools|win).
import { createRun, revealAround, say, runScore } from './game-state.js';
import { findPath, cellKey } from './maze-generator.js';
import { queueMove, updatePlayer } from './player-movement.js';
import { fireFlare, swingChisel, dropOrRecallChalk, walkToCell } from './tools-and-pickups.js';
import { updateWisps } from './wisp-patrols.js';
import { drawBackdrop, drawMaze, mazeLayout } from './render-maze.js';
import { drawHud, drawSidePanel, drawMessageBar, drawWinOverlay } from './render-hud-minimap.js';
import { drawEffects, updateEffects, burstParticles } from './render-effects.js';
import { attachInput } from './input-controls.js';
import { ensureAudio } from './audio-synth.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

let state = createRun(1);
let lastTimestamp = performance.now();

function restartLevel() {
  state = createRun(state.level, state.totalScore);
}

function nextLevel() {
  if (state.status !== 'won') return;
  const banked = state.totalScore + runScore(state);
  state = createRun(state.level + 1, banked);
  say(state, `Level ${state.level}: ${state.config.name}. Bigger hedge, more wisps.`, 4);
}

function handleButtonClick(x, y) {
  ensureAudio();
  for (const button of state.buttons) {
    if (x < button.x || x > button.x + button.w || y < button.y || y > button.y + button.h) continue;
    if (button.id === 'flare') fireFlare(state);
    else if (button.id === 'chisel') swingChisel(state);
    else if (button.id === 'chalk') dropOrRecallChalk(state);
    else if (button.id === 'next') nextLevel();
    return true;
  }
  return false;
}

function handleMazeClick(x, y) {
  ensureAudio();
  const layout = mazeLayout(state);
  const cellX = Math.floor((x - layout.originX) / layout.cell);
  const cellY = Math.floor((y - layout.originY) / layout.cell);
  if (cellX < 0 || cellY < 0 || cellX >= state.config.cols || cellY >= state.config.rows) return;
  walkToCell(state, cellX, cellY);
}

attachInput(canvas, {
  move: (direction) => { ensureAudio(); queueMove(state, direction); },
  flare: () => { ensureAudio(); fireFlare(state); },
  chisel: () => { ensureAudio(); swingChisel(state); },
  chalk: () => { ensureAudio(); dropOrRecallChalk(state); },
  restart: restartLevel,
  next: nextLevel,
  click: handleButtonClick,
  clickMaze: handleMazeClick,
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (state.status === 'playing') state.elapsed += dt;
  updatePlayer(state, dt);
  updateWisps(state, dt);
  updateEffects(state, dt);
  const layout = mazeLayout(state);
  drawBackdrop(ctx, state, now);
  drawHud(ctx, state);
  drawMaze(ctx, state, layout, now);
  drawEffects(ctx, state, layout);
  drawSidePanel(ctx, state, now);
  drawMessageBar(ctx, state);
  drawWinOverlay(ctx, state, now);
  requestAnimationFrame(frame);
}

// --- Screenshot staging: real game state, walked honestly along real paths.
function walkInstantly(path) {
  for (const cell of path.slice(1)) {
    state.player.x = cell.x;
    state.player.y = cell.y;
    state.player.drawX = cell.x;
    state.player.drawY = cell.y;
    state.steps += 1;
    state.visited.add(cellKey(cell.x, cell.y));
    state.trail.push({ x: cell.x, y: cell.y });
    revealAround(state, cell.x, cell.y);
    if (state.maze.gems.some((g) => g.x === cell.x && g.y === cell.y)) {
      state.gemsTaken.add(cellKey(cell.x, cell.y));
    }
    if (cell.x === state.maze.keyCell.x && cell.y === state.maze.keyCell.y) state.hasKey = true;
  }
}

function routeTo(target) {
  return findPath(state.maze.cells, state.config, state.player, target);
}

function stageShot(name) {
  if (name === 'cover') {
    state = createRun(2);
    walkInstantly(routeTo(state.maze.keyCell));
    const toExit = routeTo(state.maze.exit);
    walkInstantly(toExit.slice(0, Math.floor(toExit.length * 0.58)));
    state.chalk = { ...state.trail[Math.floor(state.trail.length * 0.45)] };
    state.elapsed = 83;
    state.player.facing = 'east';
    say(state, 'Brass key in hand — the Ember Exit glows ahead!', 999);
  } else if (name === 'harder') {
    state = createRun(4);
    const toKey = routeTo(state.maze.keyCell);
    walkInstantly(toKey.slice(0, Math.floor(toKey.length * 0.66)));
    state.elapsed = 127;
    state.penaltySeconds = 5;
    say(state, 'Wispwood Deep: more wisps, more thorns, one brass key.', 999);
  } else if (name === 'tools') {
    state = createRun(3);
    const toKey = routeTo(state.maze.keyCell);
    walkInstantly(toKey.slice(0, Math.floor(toKey.length * 0.55)));
    state.chalk = { ...state.trail[Math.floor(state.trail.length * 0.4)] };
    state.elapsed = 64;
    // Face a real hedge wall so the chisel visibly cuts a new route.
    const cell = state.maze.cells[state.player.y][state.player.x];
    const walled = [['north', 'n'], ['east', 'e'], ['south', 's'], ['west', 'w']]
      .find(([dir, wall]) => cell.walls[wall] && insideAfterStep(dir));
    if (walled) { state.player.facing = walled[0]; swingChisel(state); }
    fireFlare(state);
    state.hintUntil = state.elapsed + 999;
    say(state, 'Flare sparks show the route · chisel cut a shortcut · chalk marks home.', 999);
  } else if (name === 'win') {
    state = createRun(2);
    walkInstantly(routeTo(state.maze.keyCell));
    walkInstantly(routeTo(state.maze.exit));
    state.elapsed = 96;
    state.wonAt = 96;
    state.status = 'won';
    burstParticles(state, state.maze.exit.x, state.maze.exit.y, '#ffd34d', 60);
    burstParticles(state, state.player.x, state.player.y, '#5ee7e0', 30);
    say(state, 'Out of the hedge and into the dawn!', 999);
  }
}

function insideAfterStep(direction) {
  const delta = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }[direction];
  const nx = state.player.x + delta[0];
  const ny = state.player.y + delta[1];
  return nx >= 0 && ny >= 0 && nx < state.config.cols && ny < state.config.rows;
}

const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) stageShot(shotName);

// A small handle for automated playtests.
window.LanternLabyrinth = {
  get state() { return state; },
  move: (direction) => queueMove(state, direction),
  flare: () => fireFlare(state),
  chisel: () => swingChisel(state),
  chalk: () => dropOrRecallChalk(state),
  restart: restartLevel,
  next: nextLevel,
  routeToKey: () => routeTo(state.maze.keyCell),
  routeToExit: () => routeTo(state.maze.exit),
};

requestAnimationFrame(frame);
