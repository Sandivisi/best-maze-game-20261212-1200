// Sparks, floating score text and other juice, in maze-cell coordinates.
export function burstParticles(state, cellX, cellY, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 2.2;
    state.particles.push({
      x: cellX + 0.5, y: cellY + 0.5,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.7,
      life: 0.55 + Math.random() * 0.6, age: 0, color,
      size: 0.05 + Math.random() * 0.09,
    });
  }
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}

export function addFloater(state, cellX, cellY, text, color) {
  state.floaters.push({ x: cellX + 0.5, y: cellY + 0.2, text, color, age: 0, life: 1.5 });
}

export function updateEffects(state, dt) {
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 2.4 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const f of state.floaters) { f.age += dt; f.y -= dt * 0.55; }
  state.floaters = state.floaters.filter((f) => f.age < f.life);
  state.shake = Math.max(0, state.shake - dt);
  state.flash = Math.max(0, state.flash - dt);
}

export function drawEffects(ctx, state, layout) {
  const { originX, originY, cell } = layout;
  for (const p of state.particles) {
    const alpha = 1 - p.age / p.life;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(originX + p.x * cell, originY + p.y * cell, Math.max(1.5, p.size * cell), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.max(17, cell * 0.52)}px Georgia, serif`;
  for (const f of state.floaters) {
    const alpha = 1 - f.age / f.life;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(4,16,24,0.85)';
    const px = originX + f.x * cell;
    const py = originY + f.y * cell;
    ctx.strokeText(f.text, px, py);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, px, py);
  }
  ctx.globalAlpha = 1;
}
