// Synthesised sound: waves, splash, bite, reel clicks and a catch chime.
// No audio files, no network — WebAudio oscillators and filtered noise only.

let ctx = null;
let muted = false;
let waveGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    // gentle looping surf: filtered noise breathing in and out
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    waveGain = ctx.createGain(); waveGain.gain.value = 0.035;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain); lfoGain.connect(waveGain.gain);
    src.connect(filter); filter.connect(waveGain); waveGain.connect(ctx.destination);
    src.start(); lfo.start();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (waveGain) waveGain.gain.value = muted ? 0 : 0.035;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, freq, vol) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  src.start();
}

export const sfx = {
  cast() { noiseBurst(0.25, 1400, 0.06); },
  splash(big = false) { noiseBurst(big ? 0.5 : 0.3, big ? 700 : 1000, big ? 0.22 : 0.12); },
  nibble() { tone(660, 0.08, 'sine', 0.05); },
  bite() { tone(1180, 0.14, 'triangle', 0.16); tone(1560, 0.18, 'triangle', 0.14, null, 0.09); },
  hook(perfect) {
    tone(perfect ? 880 : 620, 0.16, 'triangle', 0.16, perfect ? 1320 : 780);
    if (perfect) tone(1760, 0.22, 'sine', 0.12, null, 0.1);
  },
  reel() { tone(2100 + Math.random() * 500, 0.03, 'square', 0.018); },
  surge() { noiseBurst(0.35, 500, 0.14); },
  snap() { tone(300, 0.25, 'sawtooth', 0.14, 60); noiseBurst(0.2, 2400, 0.1); },
  escape() { tone(520, 0.3, 'sine', 0.1, 240); },
  catchFish(rare) {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.13, null, i * 0.09));
    if (rare) [1318, 1568].forEach((f, i) => tone(f, 0.3, 'sine', 0.11, null, 0.38 + i * 0.1));
  },
  coin() { tone(1568, 0.09, 'square', 0.05); tone(2093, 0.16, 'square', 0.05, null, 0.07); },
  buy() { sfx.coin(); tone(880, 0.18, 'triangle', 0.1, null, 0.12); },
  deny() { tone(196, 0.18, 'square', 0.06); },
  dayEnd() { [392, 523, 659].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, null, i * 0.16)); },
};
