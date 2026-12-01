// Every sound Mothlight makes, synthesised live with WebAudio: no audio files,
// no network, just a few oscillators. Created lazily on the first user gesture,
// so a browser's autoplay rules never block it.
export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** One short tone: frequency slides from `from` to `to` over `seconds`. */
  function tone(from, to, seconds, type, when = 0) {
    if (muted || !ensure()) return;
    if (context.state === 'suspended') void context.resume();
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(0.9, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** A spore pops: pitch climbs with the combo, so a long chain sounds like one. */
    collect(combo) {
      const base = 520 + Math.min(combo, 8) * 70;
      tone(base, base * 1.6, 0.09, 'sine');
    },
    /** A moonpetal: a bright two-note chime. */
    petal() {
      tone(880, 1320, 0.16, 'triangle');
      tone(1320, 1760, 0.2, 'sine', 0.07);
    },
    /** A spider hit: a low thud, and the combo breaks. */
    hit() {
      tone(220, 55, 0.28, 'sawtooth');
    },
    /** A new wave: a rising three-note call. */
    wave() {
      tone(392, 392, 0.1, 'triangle');
      tone(523, 523, 0.1, 'triangle', 0.09);
      tone(659, 784, 0.16, 'triangle', 0.18);
    },
    /** Game over: a short falling phrase. */
    over() {
      tone(330, 330, 0.16, 'triangle');
      tone(262, 247, 0.2, 'triangle', 0.16);
      tone(196, 131, 0.4, 'triangle', 0.34);
    },
  };
}
