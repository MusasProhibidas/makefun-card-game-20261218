// Synthesized sound for Ember & Tide: no audio files, just oscillators and
// filtered noise shaped into card swishes, thumps, chimes and jingles.
// The context is created on the first user gesture, as browsers require.

export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, { gain = 0.15, from = 1200, to = 300, delay = 0, q = 0.8 } = {}) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(env).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  const sounds = {
    draw() { noise(0.22, { gain: 0.1, from: 2400, to: 900 }); },
    play() { noise(0.16, { gain: 0.16, from: 900, to: 240 }); tone(120, 0.18, { type: 'triangle', gain: 0.22, slide: -50 }); },
    spell() { tone(660, 0.3, { type: 'sine', gain: 0.14, slide: 520 }); noise(0.3, { gain: 0.06, from: 3000, to: 5000 }); },
    select() { tone(880, 0.07, { type: 'triangle', gain: 0.08 }); },
    error() { tone(160, 0.16, { type: 'square', gain: 0.06, slide: -40 }); },
    lunge() { noise(0.2, { gain: 0.12, from: 500, to: 2600 }); },
    hit() { noise(0.14, { gain: 0.22, from: 1600, to: 200 }); tone(90, 0.2, { type: 'triangle', gain: 0.26, slide: -40 }); },
    heroHit() { noise(0.25, { gain: 0.24, from: 1200, to: 120 }); tone(70, 0.35, { type: 'sine', gain: 0.34, slide: -25 }); },
    death() { noise(0.4, { gain: 0.16, from: 2000, to: 140, q: 0.5 }); tone(300, 0.4, { type: 'sawtooth', gain: 0.05, slide: -220 }); },
    heal() { tone(523, 0.35, { gain: 0.1 }); tone(784, 0.4, { gain: 0.1, delay: 0.09 }); },
    buff() { tone(392, 0.25, { type: 'triangle', gain: 0.12 }); tone(587, 0.3, { type: 'triangle', gain: 0.12, delay: 0.08 }); },
    kindle() { tone(1046, 0.22, { gain: 0.1 }); tone(1568, 0.3, { gain: 0.08, delay: 0.06 }); noise(0.25, { gain: 0.05, from: 4000, to: 6000 }); },
    turn() { tone(440, 0.18, { type: 'triangle', gain: 0.1 }); tone(660, 0.24, { type: 'triangle', gain: 0.1, delay: 0.1 }); },
    foeTurn() { tone(330, 0.2, { type: 'triangle', gain: 0.09 }); tone(262, 0.26, { type: 'triangle', gain: 0.09, delay: 0.1 }); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, { type: 'triangle', gain: 0.16, delay: i * 0.14 }));
      tone(1318, 0.9, { gain: 0.12, delay: 0.58 });
      noise(0.8, { gain: 0.04, from: 5000, to: 7000, delay: 0.2 });
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, { type: 'sine', gain: 0.14, delay: i * 0.18 }));
      noise(1.0, { gain: 0.05, from: 800, to: 150, delay: 0.1 });
    },
  };

  return {
    unlock() { ensure(); },
    play(name) {
      if (!ensure() || muted) return;
      const fn = sounds[name];
      if (fn) fn();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
  };
}
