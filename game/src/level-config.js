// Level ladder: every garden is wider, darker and better guarded than the last.
export const LEVELS = [
  { name: 'First Hedge',        cols: 17, rows: 13, wisps: 1, gems: 6,  traps: 3,  flares: 3, chisels: 1, braid: 0.10 },
  { name: 'Moonlit Rows',       cols: 19, rows: 13, wisps: 2, gems: 8,  traps: 5,  flares: 3, chisels: 1, braid: 0.08 },
  { name: 'The Thorn Court',    cols: 21, rows: 15, wisps: 3, gems: 10, traps: 8,  flares: 3, chisels: 2, braid: 0.07 },
  { name: 'Wispwood Deep',      cols: 25, rows: 17, wisps: 4, gems: 12, traps: 11, flares: 2, chisels: 2, braid: 0.06 },
  { name: 'The Ember Heart',    cols: 27, rows: 19, wisps: 5, gems: 14, traps: 14, flares: 2, chisels: 2, braid: 0.05 },
];

export function levelConfig(levelNumber) {
  const base = LEVELS[Math.min(levelNumber, LEVELS.length) - 1];
  if (levelNumber <= LEVELS.length) return { ...base };
  const extra = levelNumber - LEVELS.length;
  return {
    ...base,
    name: `Ember Heart +${extra}`,
    cols: base.cols + extra * 2,
    rows: base.rows + extra,
    wisps: base.wisps + extra,
    gems: base.gems + extra * 2,
    traps: base.traps + extra * 2,
  };
}

export const DIRECTIONS = [
  { name: 'north', dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { name: 'east',  dx: 1, dy: 0,  wall: 'e', opposite: 'w' },
  { name: 'south', dx: 0, dy: 1,  wall: 's', opposite: 'n' },
  { name: 'west',  dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export function directionByName(name) {
  return DIRECTIONS.find((d) => d.name === name);
}
