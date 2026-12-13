// Seeded maze carving: recursive backtracker, a little braiding for loops,
// then the key, gems and thorn traps are planted where a wrong turn hurts.
import { DIRECTIONS } from './level-config.js';

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

export function cellKey(x, y) { return `${x},${y}`; }

function freshCell(x, y) {
  return { x, y, walls: { n: true, e: true, s: true, w: true }, carved: false };
}

export function generateMaze(config, seed) {
  const random = makeSeededRandom(seed);
  const cells = [];
  for (let y = 0; y < config.rows; y++) {
    const row = [];
    for (let x = 0; x < config.cols; x++) row.push(freshCell(x, y));
    cells.push(row);
  }
  const start = { x: 0, y: config.rows - 1 };
  const exit = { x: config.cols - 1, y: 0 };
  carvePassages(cells, config, start, random);
  braidLoops(cells, config, random);
  const solution = findPath(cells, config, start, exit);
  const keyCell = pickKeyCell(cells, config, start, exit, solution, random);
  const onSolution = new Set(solution.map((c) => cellKey(c.x, c.y)));
  const gems = scatterPickups(cells, config, config.gems, [start, exit, keyCell], random, false);
  const traps = scatterPickups(cells, config, config.traps, [start, exit, keyCell, ...gems], random, true, onSolution);
  // Par counts the honest route: gate to brass key, then key to Ember Exit.
  const parSteps = findPath(cells, config, start, keyCell).length - 1
    + findPath(cells, config, keyCell, exit).length - 1;
  return { cells, start, exit, keyCell, gems, traps, solution, parSteps };
}

function carvePassages(cells, config, start, random) {
  const stack = [cells[start.y][start.x]];
  stack[0].carved = true;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = DIRECTIONS
      .map((d) => ({ d, nx: current.x + d.dx, ny: current.y + d.dy }))
      .filter(({ nx, ny }) => nx >= 0 && ny >= 0 && nx < config.cols && ny < config.rows && !cells[ny][nx].carved);
    if (!options.length) { stack.pop(); continue; }
    const { d, nx, ny } = options[Math.floor(random() * options.length)];
    current.walls[d.wall] = false;
    cells[ny][nx].walls[d.opposite] = false;
    cells[ny][nx].carved = true;
    stack.push(cells[ny][nx]);
  }
}

function braidLoops(cells, config, random) {
  // Knock out a few interior walls so clever routes (and escapes) exist.
  const attempts = Math.floor(config.cols * config.rows * config.braid);
  for (let i = 0; i < attempts; i++) {
    const x = 1 + Math.floor(random() * (config.cols - 2));
    const y = 1 + Math.floor(random() * (config.rows - 2));
    const d = DIRECTIONS[Math.floor(random() * 4)];
    const nx = x + d.dx, ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= config.cols || ny >= config.rows) continue;
    cells[y][x].walls[d.wall] = false;
    cells[ny][nx].walls[d.opposite] = false;
  }
}

export function openNeighbours(cells, config, x, y) {
  const result = [];
  for (const d of DIRECTIONS) {
    const nx = x + d.dx, ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= config.cols || ny >= config.rows) continue;
    if (!cells[y][x].walls[d.wall]) result.push({ x: nx, y: ny, direction: d });
  }
  return result;
}

export function findPath(cells, config, from, to) {
  const queue = [{ x: from.x, y: from.y }];
  const cameFrom = new Map([[cellKey(from.x, from.y), null]]);
  while (queue.length) {
    const current = queue.shift();
    if (current.x === to.x && current.y === to.y) break;
    for (const next of openNeighbours(cells, config, current.x, current.y)) {
      const key = cellKey(next.x, next.y);
      if (cameFrom.has(key)) continue;
      cameFrom.set(key, current);
      queue.push({ x: next.x, y: next.y });
    }
  }
  if (!cameFrom.has(cellKey(to.x, to.y))) return [];
  const path = [];
  let cursor = { x: to.x, y: to.y };
  while (cursor) { path.unshift(cursor); cursor = cameFrom.get(cellKey(cursor.x, cursor.y)); }
  return path;
}

function deadEnds(cells, config) {
  const ends = [];
  for (let y = 0; y < config.rows; y++)
    for (let x = 0; x < config.cols; x++)
      if (openNeighbours(cells, config, x, y).length === 1) ends.push({ x, y });
  return ends;
}

function pickKeyCell(cells, config, start, exit, solution, random) {
  // The brass key hides in a dead end off the true route: finding the exit
  // first is not enough, you must detour and come back.
  const onSolution = new Set(solution.map((c) => cellKey(c.x, c.y)));
  const candidates = deadEnds(cells, config)
    .filter((c) => !onSolution.has(cellKey(c.x, c.y)))
    .filter((c) => !(c.x === start.x && c.y === start.y) && !(c.x === exit.x && c.y === exit.y))
    .sort((a, b) => distanceFrom(cells, config, start, b) - distanceFrom(cells, config, start, a));
  if (candidates.length) return candidates[Math.floor(random() * Math.min(4, candidates.length))];
  return solution[Math.floor(solution.length / 2)];
}

function distanceFrom(cells, config, from, to) {
  const path = findPath(cells, config, from, to);
  return path.length ? path.length : 0;
}

function scatterPickups(cells, config, count, forbidden, random, preferDeadEnds, avoidSet = new Set()) {
  const blocked = new Set(forbidden.map((c) => cellKey(c.x, c.y)));
  let pool = [];
  for (let y = 0; y < config.rows; y++)
    for (let x = 0; x < config.cols; x++) {
      const key = cellKey(x, y);
      if (blocked.has(key) || avoidSet.has(key)) continue;
      const degree = openNeighbours(cells, config, x, y).length;
      pool.push({ x, y, weight: preferDeadEnds ? (degree === 1 ? 5 : 1) : (degree === 1 ? 3 : 1) });
    }
  const picked = [];
  while (picked.length < count && pool.length) {
    const total = pool.reduce((sum, c) => sum + c.weight, 0);
    let roll = random() * total;
    let index = 0;
    while (index < pool.length - 1 && roll > pool[index].weight) { roll -= pool[index].weight; index++; }
    const [choice] = pool.splice(index, 1);
    picked.push({ x: choice.x, y: choice.y });
    pool = pool.filter((c) => Math.abs(c.x - choice.x) + Math.abs(c.y - choice.y) > 1);
  }
  return picked;
}
