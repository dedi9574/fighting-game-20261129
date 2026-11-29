// Synthesized sound effects only: every sound is built from oscillators
// and filtered noise at run time, so the game ships no audio files and
// makes no network request. The AudioContext is created lazily on the
// first user gesture, and everything is silent until then.

export function createSound() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx !== null) return ctx;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  /** Call from any user gesture (key press, click) so audio is allowed. */
  function unlock() {
    const c = ensure();
    if (c !== null && c.state === 'suspended') void c.resume();
  }

  function tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.12, vol = 0.3, delay = 0 }) {
    if (muted) return;
    const c = ensure();
    if (c === null) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise({ dur = 0.12, vol = 0.3, freq = 1200, q = 0.8, delay = 0 }) {
    if (muted) return;
    const c = ensure();
    if (c === null) return;
    const t0 = c.currentTime + delay;
    const length = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    click() {
      tone({ freq: 660, freqEnd: 520, type: 'triangle', dur: 0.06, vol: 0.18 });
    },
    jump() {
      tone({ freq: 280, freqEnd: 620, type: 'square', dur: 0.12, vol: 0.10 });
    },
    dash() {
      noise({ dur: 0.14, vol: 0.16, freq: 2400, q: 1.2 });
    },
    whoosh() {
      noise({ dur: 0.16, vol: 0.20, freq: 900, q: 0.7 });
    },
    hit(light) {
      if (light) {
        noise({ dur: 0.09, vol: 0.30, freq: 1800, q: 0.9 });
        tone({ freq: 190, freqEnd: 90, type: 'sine', dur: 0.10, vol: 0.30 });
      } else {
        noise({ dur: 0.16, vol: 0.42, freq: 900, q: 0.7 });
        tone({ freq: 150, freqEnd: 55, type: 'sine', dur: 0.20, vol: 0.42 });
      }
    },
    block() {
      tone({ freq: 520, freqEnd: 420, type: 'triangle', dur: 0.07, vol: 0.16 });
      noise({ dur: 0.06, vol: 0.14, freq: 3200, q: 1.0 });
    },
    fireball() {
      tone({ freq: 320, freqEnd: 90, type: 'sawtooth', dur: 0.35, vol: 0.16 });
      noise({ dur: 0.30, vol: 0.18, freq: 700, q: 0.6 });
    },
    uppercut() {
      tone({ freq: 200, freqEnd: 700, type: 'sawtooth', dur: 0.18, vol: 0.16 });
      noise({ dur: 0.12, vol: 0.20, freq: 1400, q: 0.8 });
    },
    ko() {
      // A short KO sting: three descending notes over a low thump.
      tone({ freq: 392, type: 'triangle', dur: 0.22, vol: 0.26 });
      tone({ freq: 311, type: 'triangle', dur: 0.22, vol: 0.26, delay: 0.18 });
      tone({ freq: 233, type: 'triangle', dur: 0.45, vol: 0.30, delay: 0.36 });
      tone({ freq: 90, freqEnd: 40, type: 'sine', dur: 0.4, vol: 0.4 });
    },
    round() {
      tone({ freq: 523, type: 'triangle', dur: 0.12, vol: 0.22 });
      tone({ freq: 784, type: 'triangle', dur: 0.22, vol: 0.26, delay: 0.12 });
    },
  };
}
