// Sprout Hollow — tiny sound effects.
// One clear job: short WebAudio blips for plant, water, harvest and the
// end of a day. No sound files, no network; silence when muted or when
// the browser has no audio.
let audioCtx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ctx() {
  if (muted) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, gain, when) {
  const ac = ctx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.08, ac.currentTime + (when || 0));
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + (when || 0) + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(ac.currentTime + (when || 0));
    osc.stop(ac.currentTime + (when || 0) + dur + 0.02);
  } catch {
    // Sound is garnish; a failure never breaks the game.
  }
}

export const sfx = {
  plant() { blip(520, 0.12, 'triangle', 0.07); blip(780, 0.1, 'triangle', 0.05, 0.06); },
  water() { blip(300, 0.1, 'sine', 0.06); blip(240, 0.12, 'sine', 0.06, 0.08); blip(190, 0.14, 'sine', 0.05, 0.16); },
  harvest() { blip(660, 0.1, 'triangle', 0.08); blip(880, 0.12, 'triangle', 0.08, 0.07); blip(1320, 0.16, 'triangle', 0.06, 0.14); },
  day() { blip(440, 0.14, 'sine', 0.06); blip(554, 0.16, 'sine', 0.06, 0.1); },
  error() { blip(160, 0.16, 'square', 0.04); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.2, 'triangle', 0.07, i * 0.11));
  },
};
