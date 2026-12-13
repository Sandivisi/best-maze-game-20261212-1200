// Violet wisps drift the corridors. One touch steals 8 seconds and
// dumps you back at your chalk mark — or the garden gate if you have none.
import { openNeighbours } from './maze-generator.js';
import { say } from './game-state.js';
import { sounds } from './audio-synth.js';
import { burstParticles, addFloater } from './render-effects.js';
import { teleportPlayer } from './player-movement.js';

export function updateWisps(state, dt) {
  if (state.status !== 'playing') return;
  for (const wisp of state.wisps) {
    if (wisp.moveT < 1) {
      wisp.moveT = Math.min(1, wisp.moveT + dt / 0.42);
      const t = wisp.moveT;
      wisp.drawX = wisp.fromX + (wisp.x - wisp.fromX) * t;
      wisp.drawY = wisp.fromY + (wisp.y - wisp.fromY) * t;
      continue;
    }
    wisp.wait -= dt;
    if (wisp.wait > 0) continue;
    wisp.wait = 0.18 + Math.random() * 0.35;
    stepWisp(state, wisp);
  }
  checkWispTouch(state);
}

function stepWisp(state, wisp) {
  const options = openNeighbours(state.maze.cells, state.config, wisp.x, wisp.y);
  if (!options.length) return;
  // Wisps lean toward the keeper when close, wander when far.
  const distToPlayer = Math.abs(wisp.x - state.player.x) + Math.abs(wisp.y - state.player.y);
  let choices = options.filter((o) => !(o.x === wisp.lastX && o.y === wisp.lastY));
  if (!choices.length) choices = options;
  if (distToPlayer <= 5 && Math.random() < 0.72) {
    choices.sort((a, b) =>
      (Math.abs(a.x - state.player.x) + Math.abs(a.y - state.player.y)) -
      (Math.abs(b.x - state.player.x) + Math.abs(b.y - state.player.y)));
    choices = choices.slice(0, 1);
  }
  const next = choices[Math.floor(Math.random() * choices.length)];
  wisp.lastX = wisp.x;
  wisp.lastY = wisp.y;
  wisp.fromX = wisp.x;
  wisp.fromY = wisp.y;
  wisp.x = next.x;
  wisp.y = next.y;
  wisp.moveT = 0;
}

function checkWispTouch(state) {
  if (state.elapsed < state.invulnerableUntil || state.moveAnim) return;
  const touching = state.wisps.some((w) => w.x === state.player.x && w.y === state.player.y);
  if (!touching) return;
  state.penaltySeconds += 8;
  state.elapsed += 8;
  state.flash = 0.5;
  state.shake = Math.max(state.shake, 0.45);
  state.invulnerableUntil = state.elapsed + 2.5;
  sounds.wisp();
  burstParticles(state, state.player.x, state.player.y, '#c792ff', 36);
  addFloater(state, state.player.x, state.player.y - 0.7, 'WISP! +8s', '#d9b3ff');
  const refuge = state.chalk || state.maze.start;
  teleportPlayer(state, refuge.x, refuge.y);
  say(state, state.chalk
    ? 'A wisp caught you! +8s and back to your chalk mark.'
    : 'A wisp caught you! +8s and back to the garden gate.', 4);
}
