// Round 896 — Tết sounds made in the browser (no audio file needed): a bell chime and a firecracker crackle. Browsers allow sound only after a click, which is how these are always triggered.
let ctx = null;
const ac = () => {
  try {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch (e) { return null; }
};
export function chime(vol = 0.5) {
  const a = ac(); if (!a) return;
  const t = a.currentTime;
  [[880, 1], [1320, 0.5], [1760, 0.28], [2217, 0.15]].forEach(([f, g]) => {
    const o = a.createOscillator(), n = a.createGain();
    o.type = "sine"; o.frequency.value = f;
    n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(vol * g * 0.3, t + 0.01); n.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(n); n.connect(a.destination); o.start(t); o.stop(t + 1.7);
  });
}
export function crackle(vol = 0.5) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime;
  for (let i = 0; i < 16; i += 1) {
    const t = t0 + i * 0.07 + ((i * 37) % 7) * 0.012;
    const len = Math.floor(a.sampleRate * 0.07), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let k = 0; k < len; k += 1) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 3);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = "bandpass"; f.frequency.value = 1800 + ((i * 331) % 2600); g.gain.value = vol * 0.9;
    src.connect(f); f.connect(g); g.connect(a.destination); src.start(t);
  }
}
// Round 897 — radio static: a burst of band-limited noise (length in ms)
export function staticBurst(ms = 700, vol = 0.35) {
  const a = ac(); if (!a) return;
  const len = Math.floor((a.sampleRate * ms) / 1000), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < len; k += 1) { const env = Math.sin((Math.PI * k) / len); d[k] = (Math.random() * 2 - 1) * env * (0.5 + 0.5 * Math.sin(k / 37)); }
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 0.7; g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(a.destination); src.start();
}
export function whoosh(vol = 0.3) {
  const a = ac(); if (!a) return;
  const t = a.currentTime, len = Math.floor(a.sampleRate * 2.2), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < len; k += 1) d[k] = Math.random() * 2 - 1;
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = "bandpass"; f.Q.value = 0.9; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1500, t + 1.1); f.frequency.linearRampToValueAtTime(400, t + 2.2);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 2.2);
  src.connect(f); f.connect(g); g.connect(a.destination); src.start(t);
}
