// Zero-dependency Web Audio synthesizer for crisp RPG sound effects

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.09,
  delay = 0,
  freqEnd?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd) {
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundFX = {
  questComplete(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.14, 'triangle', 0.09, 0);
    playTone(659.25, 0.16, 'triangle', 0.09, 0.07);
    playTone(783.99, 0.28, 'sine', 0.1, 0.14);
  },

  habitCheck(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.1, 'sine', 0.08, 0);
    playTone(880, 0.18, 'triangle', 0.08, 0.06);
  },

  xpGain(enabled: boolean) {
    if (!enabled) return;
    playTone(440, 0.1, 'sine', 0.05, 0, 660);
  },

  levelUp(enabled: boolean) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      playTone(n, 0.35, 'triangle', 0.11, i * 0.09);
    });
    playTone(1318.5, 0.55, 'sine', 0.1, 0.42);
  },

  achievement(enabled: boolean) {
    if (!enabled) return;
    playTone(659.25, 0.18, 'triangle', 0.09, 0);
    playTone(987.77, 0.22, 'triangle', 0.09, 0.08);
    playTone(1318.5, 0.38, 'sine', 0.1, 0.18);
  },

  bossHit(enabled: boolean) {
    if (!enabled) return;
    playTone(180, 0.14, 'sawtooth', 0.07, 0, 70);
    playTone(320, 0.12, 'square', 0.04, 0.02, 110);
  },

  bossVictory(enabled: boolean) {
    if (!enabled) return;
    const fanfare = [392.0, 523.25, 659.25, 783.99, 659.25, 1046.5];
    const delays = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    fanfare.forEach((n, i) => {
      playTone(n, i === fanfare.length - 1 ? 0.65 : 0.22, 'triangle', 0.11, delays[i]);
    });
  },

  timerComplete(enabled: boolean) {
    if (!enabled) return;
    playTone(740, 0.2, 'sine', 0.09, 0);
    playTone(740, 0.2, 'sine', 0.09, 0.26);
    playTone(987.77, 0.45, 'sine', 0.11, 0.52);
  },

  rewardClaim(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.15, 'triangle', 0.09, 0);
    playTone(698.46, 0.18, 'triangle', 0.09, 0.08);
    playTone(1046.5, 0.35, 'sine', 0.1, 0.16);
  },
};
