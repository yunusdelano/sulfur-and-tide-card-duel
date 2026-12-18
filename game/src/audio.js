// Tiny WebAudio gamelan: bronze plucks on a pelog-ish scale, a low gong
// for round wins, rain noise for the tide. No audio files, no network.

let ctx = null;
const SCALE = [261.6, 293.7, 349.2, 392.0, 440.0, 523.3, 587.3, 698.5];

function ensureContext() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function pluck(freq, when = 0, gain = 0.16, decay = 1.4) {
  const ac = ensureContext();
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  const overtone = ac.createOscillator();
  const overAmp = ac.createGain();
  overtone.type = 'sine';
  overtone.frequency.value = freq * 2.76;
  overAmp.gain.setValueAtTime(gain * 0.35, t);
  overAmp.gain.exponentialRampToValueAtTime(0.0001, t + decay * 0.5);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(amp).connect(ac.destination);
  overtone.connect(overAmp).connect(ac.destination);
  osc.start(t); overtone.start(t);
  osc.stop(t + decay); overtone.stop(t + decay);
}

export function playCardSound(rank) { pluck(SCALE[Math.min(7, Math.floor(rank / 2))]); }
export function playComboSound() { [0, 2, 4].forEach((n, i) => pluck(SCALE[n], i * 0.09, 0.18)); }
export function playWinRoundSound() { pluck(130.8, 0, 0.3, 2.6); pluck(523.3, 0.12, 0.16); pluck(698.5, 0.24, 0.16); }
export function playLoseRoundSound() { pluck(98, 0, 0.28, 2.2); pluck(233.1, 0.15, 0.12); }
export function playDraftSound() { [4, 5, 7].forEach((n, i) => pluck(SCALE[n], i * 0.1, 0.15)); }
export function playCrownSound() { [0, 2, 4, 5, 7].forEach((n, i) => pluck(SCALE[n], i * 0.14, 0.2, 2)); pluck(130.8, 0.7, 0.32, 3); }
