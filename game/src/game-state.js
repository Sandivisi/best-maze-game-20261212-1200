// One run of the labyrinth: who is where, what it has cost so far.
import { levelConfig } from './level-config.js';
import { generateMaze, cellKey, openNeighbours, makeSeededRandom } from './maze-generator.js';

export function createRun(levelNumber, totalScore = 0) {
  const config = levelConfig(levelNumber);
  const maze = generateMaze(config, 7919 * levelNumber + 104729);
  const state = {
    level: levelNumber,
    config,
    maze,
    status: 'playing',           // playing | won
    player: { x: maze.start.x, y: maze.start.y, drawX: maze.start.x, drawY: maze.start.y, facing: 'east' },
    moveAnim: null,
    moveQueue: [],
    autoPath: [],
    visited: new Set(),
    revealed: new Set(),
    trail: [],
    steps: 0,
    elapsed: 0,
    penaltySeconds: 0,
    gemsTaken: new Set(),
    trapsSprung: new Set(),
    hasKey: false,
    flaresLeft: config.flares,
    chiselsLeft: config.chisels,
    chalk: null,
    hintPath: [],
    hintUntil: 0,
    brokenWalls: [],
    wisps: spawnWisps(config, maze, levelNumber),
    invulnerableUntil: 0,
    message: 'Find the brass key, then reach the Ember Exit.',
    messageUntil: 6,
    particles: [],
    floaters: [],
    shake: 0,
    flash: 0,
    totalScore,
    startedAt: 0,
    wonAt: 0,
    buttons: [],
  };
  revealAround(state, state.player.x, state.player.y);
  state.visited.add(cellKey(state.player.x, state.player.y));
  state.trail.push({ x: state.player.x, y: state.player.y });
  return state;
}

function spawnWisps(config, maze, levelNumber) {
  const random = makeSeededRandom(31337 + levelNumber * 977);
  const wisps = [];
  let guard = 0;
  while (wisps.length < config.wisps && guard++ < 400) {
    const x = Math.floor(random() * config.cols);
    const y = Math.floor(random() * config.rows);
    const farFromStart = Math.abs(x - maze.start.x) + Math.abs(y - maze.start.y) > 7;
    const farFromExit = Math.abs(x - maze.exit.x) + Math.abs(y - maze.exit.y) > 3;
    if (!farFromStart || !farFromExit) continue;
    if (wisps.some((w) => w.x === x && w.y === y)) continue;
    wisps.push({ x, y, drawX: x, drawY: y, fromX: x, fromY: y, moveT: 1, wait: random() * 0.8, lastX: -1, lastY: -1, phase: random() * 6.28 });
  }
  return wisps;
}

export function revealAround(state, x, y) {
  // The map fills in as you walk: your cell plus every corridor mouth you can see.
  state.revealed.add(cellKey(x, y));
  for (const next of openNeighbours(state.maze.cells, state.config, x, y)) {
    state.revealed.add(cellKey(next.x, next.y));
  }
}

export function exploredPercent(state) {
  const total = state.config.cols * state.config.rows;
  return Math.round((state.revealed.size / total) * 100);
}

export function runScore(state) {
  const gemPoints = state.gemsTaken.size * 150;
  const keyPoints = state.hasKey ? 250 : 0;
  const winBonus = state.status === 'won' ? 600 + Math.max(0, state.maze.parSteps * 4 - state.steps * 2) : 0;
  const timeCost = Math.floor(state.elapsed) * 4;
  const stepCost = state.steps * 2;
  const penaltyCost = state.penaltySeconds * 12;
  return Math.max(0, state.level * 500 + gemPoints + keyPoints + winBonus - timeCost - stepCost - penaltyCost);
}

export function formatClock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function say(state, text, seconds = 3.2) {
  state.message = text;
  state.messageUntil = state.elapsed + seconds;
}
