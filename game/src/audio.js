// audio.js — all sound is synthesized live with WebAudio: a slow ambient
// pad that changes chord every few bars, sparse pentatonic plucks, and
// small chimes for scans, discoveries, contracts and docking. No audio
// files, no network, nothing to load.
const CHORDS = [
  [110.0, 164.81, 246.94, 293.66], // A2 E3 B3 D4
  [87.31, 130.81, 220.0, 261.63],  // F2 C3 A3 C4
  [98.0, 146.83, 220.0, 293.66],   // G2 D3 A3 D4
  [82.41, 123.47, 207.65, 246.94], // E2 B2 G#3 B3
];
const PLUCK_SCALE = [440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

export function makeAudio() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let padOscillators = [];
  let chordIndex = 0;
  let chordTimer = 0;
  let pluckTimer = 3;
  let started = false;
  let enabled = true;

  function ensureContext() {
    if (ctx) return true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    padGain = ctx.createGain();
    padGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    padGain.connect(filter);
    filter.connect(master);
    return true;
  }

  function startPad() {
    stopPad();
    const chord = CHORDS[chordIndex % CHORDS.length];
    padOscillators = chord.map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (i % 2 === 0 ? 4 : -4);
      osc.connect(padGain);
      osc.start();
      return osc;
    });
    padGain.gain.cancelScheduledValues(ctx.currentTime);
    padGain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 4);
  }

  function stopPad() {
    for (const osc of padOscillators) {
      try { osc.stop(); } catch { /* already stopped */ }
    }
    padOscillators = [];
  }

  function pluck(freq, when, volume) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(volume, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 2.4);
    osc.connect(gain);
    gain.connect(master);
    osc.start(when);
    osc.stop(when + 2.6);
  }

  function tone(freq, when, duration, type, volume) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(volume, when + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(when);
    osc.stop(when + duration + 0.1);
  }

  const api = {
    // Call from the first user gesture; browsers block audio before that.
    start() {
      if (started) {
        if (ctx && ctx.state === 'suspended') void ctx.resume();
        return;
      }
      if (!ensureContext()) return;
      started = true;
      if (ctx.state === 'suspended') void ctx.resume();
      startPad();
    },
    toggle() {
      enabled = !enabled;
      if (master) master.gain.value = enabled ? 0.16 : 0.0;
      return enabled;
    },
    get enabled() { return enabled; },
    get started() { return started; },

    // Called every frame with dt; drifts the chord and drops plucks.
    update(dt) {
      if (!started || !enabled || !ctx) return;
      chordTimer += dt;
      if (chordTimer > 18) {
        chordTimer = 0;
        chordIndex++;
        startPad();
      }
      pluckTimer -= dt;
      if (pluckTimer <= 0) {
        pluckTimer = 4 + Math.random() * 6;
        const note = PLUCK_SCALE[Math.floor(Math.random() * PLUCK_SCALE.length)];
        pluck(note, ctx.currentTime, 0.10);
        if (Math.random() < 0.3) pluck(note * 1.5, ctx.currentTime + 0.4, 0.06);
      }
    },

    ping() {
      if (!started || !ctx) return;
      tone(660, ctx.currentTime, 0.5, 'sine', 0.10);
      tone(990, ctx.currentTime + 0.12, 0.4, 'sine', 0.06);
    },
    scanStart() {
      if (!started || !ctx) return;
      const now = ctx.currentTime;
      tone(520, now, 0.9, 'sine', 0.08);
      tone(780, now + 0.25, 0.9, 'sine', 0.06);
    },
    discovery() {
      if (!started || !ctx) return;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, now + i * 0.13, 1.1, 'sine', 0.12));
    },
    contract() {
      if (!started || !ctx) return;
      const now = ctx.currentTime;
      [392.0, 523.25, 659.25].forEach((f, i) => tone(f, now + i * 0.1, 0.9, 'triangle', 0.10));
    },
    complete() {
      if (!started || !ctx) return;
      const now = ctx.currentTime;
      [440.0, 554.37, 659.25, 880.0, 1108.7].forEach((f, i) => tone(f, now + i * 0.15, 1.4, 'sine', 0.10));
    },
    mine() {
      if (!started || !ctx) return;
      tone(220, ctx.currentTime, 0.25, 'square', 0.05);
      tone(330, ctx.currentTime + 0.08, 0.3, 'square', 0.04);
    },
    dock() {
      if (!started || !ctx) return;
      tone(130.81, ctx.currentTime, 0.8, 'sine', 0.14);
      tone(196.0, ctx.currentTime + 0.15, 0.8, 'sine', 0.08);
    },
    buy() {
      if (!started || !ctx) return;
      tone(880, ctx.currentTime, 0.4, 'sine', 0.09);
      tone(1174.66, ctx.currentTime + 0.1, 0.5, 'sine', 0.07);
    },
  };
  return api;
}
