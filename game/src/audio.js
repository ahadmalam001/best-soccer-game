// Synthesised sound effects with the Web Audio API. No audio files are
// loaded: every sound is built from oscillators and filtered noise, so the
// game stays fully offline and self-contained.

let ctx = null;
let muted = false;
let crowdGain = null;

export function initAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    // A soft looped crowd bed: filtered noise, kept very quiet.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.015;
    src.connect(filter).connect(crowdGain).connect(ctx.destination);
    src.start();
  } catch {
    ctx = null;
  }
}

export function resumeAudio() {
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.015;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, freq = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export function playKick(power = 1) {
  noiseBurst(0.08, 0.25 + 0.2 * power, 300);
  tone(140, 0.09, 'triangle', 0.22, 60);
}

export function playPass() {
  tone(520, 0.07, 'sine', 0.14, 700);
}

export function playBounce() {
  tone(180, 0.05, 'square', 0.06, 120);
}

export function playWhistle(times = 1) {
  for (let i = 0; i < times; i++) {
    tone(2350, 0.22, 'square', 0.07, 2300, i * 0.3);
    tone(2480, 0.22, 'square', 0.05, 2400, i * 0.3);
  }
}

export function playGoalCheer() {
  // Rising arpeggio plus a swell of crowd noise.
  const notes = [523, 659, 784, 1047];
  notes.forEach((n, i) => tone(n, 0.28, 'triangle', 0.18, null, i * 0.09));
  noiseBurst(0.9, 0.16, 900, 0.05);
  if (crowdGain && !muted) {
    crowdGain.gain.setValueAtTime(0.05, ctx.currentTime);
    crowdGain.gain.exponentialRampToValueAtTime(0.015, ctx.currentTime + 1.6);
  }
}

export function playSave() {
  tone(330, 0.12, 'sine', 0.16, 220);
  noiseBurst(0.12, 0.12, 800);
}

export function playClick() {
  tone(660, 0.05, 'sine', 0.1);
}
