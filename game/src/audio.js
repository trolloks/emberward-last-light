let context = null;
let enabled = true;

function tone(frequency, duration, type = 'sine', volume = 0.035, delay = 0) {
  if (!enabled) return;
  context ??= new (window.AudioContext || window.webkitAudioContext)();
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, frequency * .65), start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + .015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + .02);
}

export function playSound(name) {
  if (name === 'move') tone(240, .12, 'sine', .025);
  if (name === 'attack') { tone(520, .16, 'sawtooth', .035); tone(170, .22, 'square', .018, .04); }
  if (name === 'ability') { tone(310, .3, 'triangle', .04); tone(620, .32, 'sine', .03, .05); }
  if (name === 'turn') tone(410, .09, 'sine', .018);
  if (name === 'victory') [261, 329, 392, 523].forEach((note, index) => tone(note, .7, 'triangle', .035, index * .13));
  if (name === 'defeat') [220, 185, 147].forEach((note, index) => tone(note, .65, 'sawtooth', .025, index * .17));
}

export function toggleAudio() {
  enabled = !enabled;
  return enabled;
}
