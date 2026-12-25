// Every sound is synthesized with Web Audio. There are no audio files.
let ctx;
let master;
let noise;
let engine;

export function initSound(context) {
  if (ctx || !context) return;
  ctx = context;
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // Fan hum: filtered noise plus a low tone, both pulsed by one oscillator.
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const pulse = ctx.createOscillator();
  const depth = ctx.createGain();
  depth.gain.value = 0;
  pulse.frequency.value = 17;
  pulse.connect(depth).connect(gain.gain);
  const wash = ctx.createBufferSource();
  wash.buffer = noise;
  wash.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 420;
  const tone = ctx.createOscillator();
  tone.type = 'triangle';
  tone.frequency.value = 92;
  wash.connect(filter).connect(gain);
  tone.connect(gain);
  gain.connect(master);
  for (const node of [pulse, wash, tone]) node.start();
  engine = { gain, depth, pulse, filter, tone };
}

export function toggleMute() {
  if (!master) return false;
  const muted = master.gain.value > 0;
  master.gain.value = muted ? 0 : 0.5;
  return muted;
}

// load runs from 0 (idle) to 1 (full speed). Pass null to stop the fans.
export function setEngine(load) {
  if (!engine) return;
  const set = (param, value) => param.setTargetAtTime(value, ctx.currentTime, 0.08);
  set(engine.gain.gain, load === null ? 0 : 0.09 + load * 0.05);
  set(engine.depth.gain, load === null ? 0 : 0.05);
  set(engine.pulse.frequency, 15 + (load ?? 0) * 9);
  set(engine.filter.frequency, 380 + (load ?? 0) * 420);
  set(engine.tone.frequency, 88 + (load ?? 0) * 34);
}

function envelope(volume, length, delay) {
  const t = ctx.currentTime + delay;
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + length);
  g.connect(master);
  return [g, t];
}

function tone(type, from, to, length, volume, delay = 0) {
  const [g, t] = envelope(volume, length, delay);
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + length);
  o.connect(g);
  o.start(t);
  o.stop(t + length);
}

function hiss(cutoff, length, volume) {
  const [g, t] = envelope(volume, length, 0);
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(cutoff, t);
  f.frequency.exponentialRampToValueAtTime(60, t + length);
  src.connect(f).connect(g);
  src.start(t, Math.random() * 0.4, length);
}

const SOUNDS = {
  gun: () => tone('square', 760, 210, 0.07, 0.07),
  drop: () => tone('sine', 520, 160, 0.3, 0.12),
  slug: () => { tone('sawtooth', 170, 60, 0.16, 0.13); hiss(900, 0.12, 0.12); },
  dart: () => hiss(3800, 0.4, 0.2),
  spark: () => tone('triangle', 1500, 700, 0.05, 0.09),
  boom: () => { hiss(1400, 0.5, 0.5); tone('sine', 120, 38, 0.4, 0.35); },
  open: () => { hiss(1000, 0.4, 0.35); [392, 523, 659].forEach((f, i) => tone('triangle', f, f, 0.22, 0.14, 0.1 + i * 0.08)); },
  board: () => tone('triangle', 620, 880, 0.09, 0.15),
  saved: () => tone('triangle', 780, 1170, 0.12, 0.16),
  repair: () => tone('sine', 300, 600, 0.25, 0.14),
  lost: () => tone('sawtooth', 330, 110, 0.35, 0.09),
  hit: () => { hiss(2400, 0.25, 0.4); tone('square', 150, 70, 0.2, 0.14); },
  land: () => tone('sine', 130, 70, 0.12, 0.2),
  warn: () => [0, 0.16, 0.32].forEach((d) => tone('square', 980, 980, 0.08, 0.06, d)),
  seeker: () => tone('sine', 220, 660, 0.7, 0.13),
  threat: () => [220, 277].forEach((f, i) => tone('sawtooth', f, f, 0.3, 0.06, i * 0.2)),
  rockfall: () => tone('sine', 900, 260, 1, 0.06),
  splash: () => hiss(2600, 0.6, 0.35),
  wreck: () => { hiss(2200, 1.1, 0.7); tone('sine', 160, 28, 0.9, 0.45); },
  win: () => [523, 659, 784, 988].forEach((f, i) => tone('triangle', f, f, 0.35, 0.16, i * 0.13)),
  fail: () => [330, 262, 208].forEach((f, i) => tone('triangle', f, f, 0.45, 0.16, i * 0.2)),
};

export const play = (name) => { if (ctx?.state === 'running') SOUNDS[name]?.(); };
