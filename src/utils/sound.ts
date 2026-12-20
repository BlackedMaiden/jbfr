// Subtle Web Audio micro-sound synthesizer (opt-in, zero external assets)

let ctx: AudioContext | null = null;
let enabled = false;
let lastHoverAt = 0;
let lastScrubAt = 0;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(next: boolean): void {
  enabled = next;
  if (next) {
    const c = getContext();
    if (c) playConfirm();
  }
}

export function playClick(): void {
  if (!enabled) return;
  const c = getContext();
  if (!c) return;

  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(190, now + 0.026);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.065, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.032);
}

export function playHover(): void {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastHoverAt < 90) return;
  lastHoverAt = nowMs;

  const c = getContext();
  if (!c) return;

  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(980, now);
  osc.frequency.exponentialRampToValueAtTime(640, now + 0.016);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.024, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.022);
}

export function playScrub(speed: number): void {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastScrubAt < 55) return;
  lastScrubAt = nowMs;

  const c = getContext();
  if (!c) return;

  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();

  const clamped = Math.min(1, Math.max(0.1, speed));
  const freq = 380 + clamped * 420 + (Math.random() - 0.5) * 40;

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.014);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.018 + clamped * 0.016, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.02);
}

export function playConfirm(): void {
  if (!enabled) return;
  const c = getContext();
  if (!c) return;

  const now = c.currentTime;
  [587.33, 880].forEach((freq, idx) => {
    const t = now + idx * 0.045;
    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.04, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  });
}
