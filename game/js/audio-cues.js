// Ember Court — every sound is generated with WebAudio in code: card slides,
// thumps, whooshes, shatters, chimes, stingers, and a soft table ambience.

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}

// Audio contexts need a user gesture; main-input calls this on first input.
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startAmbience();
  return true;
}

function tone({ type = 'sine', from = 440, to = null, dur = 0.18, gain = 0.16, delay = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.2, gain = 0.14, filterType = 'bandpass', from = 900, to = null, q = 1.1, delay = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  if (to) filter.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  source.connect(filter).connect(env).connect(master);
  source.start(t0);
}

// Low fire-and-felt room tone: looped filtered noise, barely there.
function startAmbience() {
  if (!ctx || ambienceStarted) return;
  ambienceStarted = true;
  const length = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // brown-ish
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  source.connect(filter).connect(gain).connect(master);
  source.start();
}

export const cue = {
  slide() { noiseBurst({ dur: 0.16, gain: 0.07, from: 1400, to: 500, q: 0.8 }); },
  play() {
    tone({ type: 'sine', from: 150, to: 62, dur: 0.22, gain: 0.3 });
    noiseBurst({ dur: 0.1, gain: 0.1, filterType: 'lowpass', from: 700 });
  },
  cast() {
    tone({ type: 'triangle', from: 620, to: 1180, dur: 0.24, gain: 0.12 });
    noiseBurst({ dur: 0.22, gain: 0.06, from: 2400, to: 900, q: 2 });
  },
  whoosh() { noiseBurst({ dur: 0.2, gain: 0.16, from: 500, to: 2100, q: 1.6 }); },
  thud() {
    tone({ type: 'sine', from: 110, to: 48, dur: 0.26, gain: 0.36 });
    noiseBurst({ dur: 0.14, gain: 0.14, filterType: 'lowpass', from: 900 });
  },
  shield() {
    tone({ type: 'triangle', from: 1320, to: 990, dur: 0.2, gain: 0.12 });
    tone({ type: 'sine', from: 1980, dur: 0.16, gain: 0.06, delay: 0.03 });
  },
  shatter() {
    noiseBurst({ dur: 0.34, gain: 0.2, filterType: 'highpass', from: 2600, q: 0.7 });
    [1760, 2349, 1568].forEach((f, i) => tone({ type: 'triangle', from: f, to: f * 0.7, dur: 0.22, gain: 0.07, delay: i * 0.05 }));
  },
  heal() {
    tone({ type: 'sine', from: 523, dur: 0.3, gain: 0.1 });
    tone({ type: 'sine', from: 784, dur: 0.36, gain: 0.1, delay: 0.1 });
  },
  resonance() {
    [659, 880, 1318].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.34, gain: 0.13, delay: i * 0.09 }));
  },
  clash() {
    tone({ type: 'square', from: 220, to: 110, dur: 0.16, gain: 0.08 });
    noiseBurst({ dur: 0.18, gain: 0.12, from: 3000, to: 700, q: 3 });
  },
  deny() { tone({ type: 'square', from: 160, to: 120, dur: 0.14, gain: 0.07 }); },
  turn() { tone({ type: 'triangle', from: 392, dur: 0.2, gain: 0.1 }); tone({ type: 'triangle', from: 587, dur: 0.26, gain: 0.1, delay: 0.11 }); },
  victory() {
    [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.55, gain: 0.16, delay: i * 0.16 }));
    noiseBurst({ dur: 0.8, gain: 0.05, filterType: 'highpass', from: 4000, delay: 0.2 });
  },
  defeat() {
    [392, 330, 262, 196].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.6, gain: 0.15, delay: i * 0.2 }));
  },
};
