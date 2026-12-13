// Tiny synthesized chimes — no audio files, no network.
let audioContext = null;

export function ensureAudio() {
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (Factory) audioContext = new Factory();
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(frequency, seconds, type = 'sine', volume = 0.12, delay = 0, slideTo = null) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

export const sounds = {
  step() { tone(210 + Math.random() * 40, 0.05, 'triangle', 0.03); },
  bump() { tone(95, 0.12, 'square', 0.06, 0, 60); },
  gem() { tone(880, 0.14, 'sine', 0.1); tone(1318, 0.2, 'sine', 0.08, 0.07); },
  key() { [659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.09)); },
  flare() { tone(520, 0.4, 'sawtooth', 0.04, 0, 1180); },
  chisel() { tone(160, 0.16, 'square', 0.1, 0, 70); tone(90, 0.24, 'triangle', 0.12, 0.05, 50); },
  thorn() { tone(340, 0.25, 'sawtooth', 0.09, 0, 140); },
  wisp() { tone(720, 0.45, 'sine', 0.1, 0, 240); },
  locked() { tone(220, 0.16, 'square', 0.07); tone(196, 0.22, 'square', 0.07, 0.14); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.42, 'triangle', 0.12, i * 0.11)); },
};
