// Kampung Kickoff — synthesized sound effects (Web Audio, no files).
// Kick thump, referee whistle, goal cheer, click. Everything is guarded:
// without a user gesture the AudioContext stays suspended and calls no-op.
export function createAudio() {
  let ctx = null;
  let crowdGain = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // A low looping crowd bed, very quiet, so the ground feels alive.
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.015;
      noise.connect(filter).connect(crowdGain).connect(ctx.destination);
      noise.start();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur + 0.05);
    } catch {
      // Sound is garnish; never break the game.
    }
  }

  function noiseBurst(dur, vol, filterFreq) {
    const c = ensure();
    if (!c) return;
    try {
      const buffer = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const src = c.createBufferSource();
      src.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = c.createGain();
      gain.gain.value = vol;
      src.connect(filter).connect(gain).connect(c.destination);
      src.start();
    } catch {
      // ignore
    }
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    kick(power = 1) {
      noiseBurst(0.09, 0.25 * power, 300);
      tone(140, 0.08, 'sine', 0.2 * power, 70);
    },
    pass() {
      noiseBurst(0.05, 0.12, 700);
    },
    whistle(long = false) {
      tone(2350, long ? 0.5 : 0.22, 'square', 0.08);
      if (long) setTimeout(() => tone(2350, 0.4, 'square', 0.08), 550);
    },
    cheer() {
      // Crowd swells: a long noise burst plus a rising bed.
      noiseBurst(1.6, 0.5, 900);
      if (crowdGain && ctx) {
        try {
          crowdGain.gain.setValueAtTime(0.09, ctx.currentTime);
          crowdGain.gain.exponentialRampToValueAtTime(0.015, ctx.currentTime + 2.0);
        } catch {
          // ignore
        }
      }
      tone(523, 0.5, 'triangle', 0.06, 784);
    },
    click() {
      tone(660, 0.05, 'square', 0.06);
    },
  };
}
