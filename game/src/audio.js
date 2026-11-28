// Gobble's Great Escape — synthesised sound effects.
// One job: every sound the game makes, built from WebAudio oscillators only.
// No audio files, no network: the whole soundtrack is computed in the browser.

function tone(ctx, { freq, freqEnd, dur, type, gain, when = 0 }) {
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function createSoundBank() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  return {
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
    // A cheerful two-note gobble when the turkey flaps.
    flap() {
      const c = ensure();
      if (!c || muted) return;
      tone(c, { freq: 420, freqEnd: 300, dur: 0.09, type: 'square', gain: 0.08 });
      tone(c, { freq: 520, freqEnd: 380, dur: 0.09, type: 'square', gain: 0.07, when: 0.08 });
    },
    // A bright chime for corn, a higher one for a golden feather.
    pickup(golden = false) {
      const c = ensure();
      if (!c || muted) return;
      const base = golden ? 990 : 660;
      tone(c, { freq: base, dur: 0.12, type: 'sine', gain: 0.12 });
      tone(c, { freq: base * 1.5, dur: 0.18, type: 'sine', gain: 0.1, when: 0.07 });
    },
    // A dull thud and a low buzz when the turkey is hit.
    hit() {
      const c = ensure();
      if (!c || muted) return;
      tone(c, { freq: 160, freqEnd: 55, dur: 0.22, type: 'sawtooth', gain: 0.16 });
      tone(c, { freq: 90, freqEnd: 45, dur: 0.25, type: 'triangle', gain: 0.14, when: 0.02 });
    },
    // A rising arpeggio when the turkey escapes.
    escapeFanfare() {
      const c = ensure();
      if (!c || muted) return;
      [523, 659, 784, 1047].forEach((f, i) =>
        tone(c, { freq: f, dur: 0.22, type: 'triangle', gain: 0.12, when: i * 0.12 }),
      );
    },
    // A descending slide when the farmer catches the turkey.
    caughtGroan() {
      const c = ensure();
      if (!c || muted) return;
      tone(c, { freq: 300, freqEnd: 90, dur: 0.7, type: 'sawtooth', gain: 0.12 });
      tone(c, { freq: 220, freqEnd: 70, dur: 0.7, type: 'triangle', gain: 0.1, when: 0.1 });
    },
    // A short warning blip when the farmer gets dangerously close.
    farmerClose() {
      const c = ensure();
      if (!c || muted) return;
      tone(c, { freq: 180, freqEnd: 140, dur: 0.15, type: 'square', gain: 0.07 });
    },
  };
}
