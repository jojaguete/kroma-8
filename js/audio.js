let ctx = null;
let musicTimer = null;
let step = 0;
let tensionMode = false;

function ensureCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
}

const RELAX_NOTES = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63];
const TENSION_NOTES = [220.0, 233.08, 261.63, 311.13, 233.08, 220.0];

export const AudioEngine = {
  playTone(freq, duration = 0.09, type = 'sine', muted = false, volume = 0.1) {
    if (muted) return;
    ensureCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  },

  startMusic(getMuted) {
    if (musicTimer) return;
    const tick = () => {
      if (!getMuted()) {
        const notes = tensionMode ? TENSION_NOTES : RELAX_NOTES;
        const freq = notes[step % notes.length];
        this.playTone(freq, tensionMode ? 0.18 : 0.42, tensionMode ? 'triangle' : 'sine', false, tensionMode ? 0.045 : 0.03);
        step++;
      }
      musicTimer = setTimeout(tick, tensionMode ? 320 : 620);
    };
    tick();
  },

  setTension(isTense) { tensionMode = Boolean(isTense); },
  place(muted) { this.playTone(320, 0.06, 'triangle', muted, 0.12); },
  clear(combo, muted) { this.playTone(420 + combo * 90, 0.22, 'sine', muted, 0.14); },
  fever(muted) {
    [523, 659, 880].forEach((f, i) => setTimeout(() => this.playTone(f, 0.2, 'sawtooth', muted, 0.07), i * 60));
  },
  zoneUp(muted) {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.playTone(f, 0.18, 'triangle', muted, 0.11), i * 75));
  },
  bomb(muted) { this.playTone(135, 0.3, 'sawtooth', muted, 0.14); },
};
