// Emberfall Spire — tiny WebAudio synth: no audio files, every sound is a
// few oscillators shaped on the fly. Starts on first user gesture.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.1, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const amp = ctx.createGain(); amp.gain.value = gain;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  card() { tone(520, 0.08, 'triangle', 0.08, 220); },
  fire() { noise(0.25, 0.14); tone(180, 0.22, 'sawtooth', 0.05, -90); },
  frost() { tone(1180, 0.18, 'sine', 0.07, -500); tone(1560, 0.14, 'sine', 0.05, -700, 0.04); },
  stone() { tone(95, 0.2, 'square', 0.1, -30); noise(0.12, 0.08); },
  hit() { noise(0.1, 0.12); tone(220, 0.1, 'triangle', 0.08, -120); },
  hurt() { tone(160, 0.22, 'sawtooth', 0.1, -70); },
  block() { tone(340, 0.12, 'triangle', 0.09, -60); },
  coin() { tone(1320, 0.09, 'sine', 0.07); tone(1760, 0.14, 'sine', 0.07, 0, 0.07); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, 0, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.1, 0, i * 0.14)); },
  turn() { tone(440, 0.07, 'sine', 0.05, 110); },
};
