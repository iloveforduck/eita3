let audioCtx: AudioContext | null = null;
let sfxMuted = false;

export function setSfxMuted(muted: boolean) {
  sfxMuted = muted;
}

export function getSfxMuted(): boolean {
  return sfxMuted;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(
  freq: number,
  duration = 0.08,
  type: OscillatorType = 'sine',
  gainPeak = 0.12,
  slideTo?: number
) {
  if (sfxMuted) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // ignore audio errors
  }
}

export function playTap() {
  playTone(540 + (Math.random() - 0.5) * 35, 0.045, 'triangle', 0.06, 420);
}

export function playPoint() {
  playTone(520, 0.07, 'triangle', 0.1, 780);
}

export function playPowerUp() {
  playTone(440, 0.09, 'sine', 0.1, 660);
  setTimeout(() => playTone(660, 0.12, 'sine', 0.1, 990), 65);
}

export function playBounce() {
  playTone(300 + (Math.random() - 0.5) * 40, 0.05, 'triangle', 0.07, 190);
}

export function playGameOver() {
  playTone(280, 0.16, 'sawtooth', 0.07, 140);
  setTimeout(() => playTone(190, 0.25, 'sawtooth', 0.06, 95), 110);
}

export function playWin() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, i) => {
    setTimeout(() => playTone(n, 0.16, 'triangle', 0.09), i * 85);
  });
}

export function playChatPing() {
  playTone(760, 0.06, 'sine', 0.05, 980);
}
