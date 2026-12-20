// Interface sounds synthesized live with Web Audio (based on beui.dev/sounds).
// Opt-in, zero external audio files.

export interface PlayOptions {
  volume?: number;
  pitch?: number;
}

interface ToneSpec {
  type?: OscillatorType;
  freq: number;
  to?: number;
  glide?: number;
  bend?: number;
  at?: number;
  attack?: number;
  decay: number;
  gain: number;
}

interface NoiseSpec {
  filter?: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
  at?: number;
  attack?: number;
  decay: number;
  gain: number;
}

interface ClickSpec {
  freq: number;
  q?: number;
  at?: number;
  decay?: number;
  gain: number;
}

interface Material {
  partials: readonly (readonly [ratio: number, level: number])[];
  damping: number;
}

const MATERIALS = {
  wood: { partials: [[1, 1], [2.76, 0.3], [5.4, 0.08]], damping: 1.3 },
  plastic: { partials: [[1, 1], [2.43, 0.4], [4.86, 0.14]], damping: 0.9 },
  glass: {
    partials: [[1, 1], [2.32, 0.42], [4.25, 0.2], [6.63, 0.08]],
    damping: 0.55,
  },
  metal: {
    partials: [[1, 1], [2.76, 0.5], [5.4, 0.26], [8.93, 0.1]],
    damping: 0.4,
  },
} satisfies Record<string, Material>;

interface StrikeSpec {
  freq: number;
  material?: keyof typeof MATERIALS;
  bend?: number;
  at?: number;
  decay: number;
  gain: number;
}

interface Voice {
  tone(spec: ToneSpec): void;
  noise(spec: NoiseSpec): void;
  click(spec: ClickSpec): void;
  strike(spec: StrikeSpec): void;
}

interface SoundRecipe {
  vary?: number;
  room?: number;
  build: (voice: Voice) => void;
}

const MASTER_GAIN = 0.3;
const AMBIENT_GAIN = 0.048;
const SILENT = 0.0001;
const SETTLE = 0.015;
const ROOM_LENGTH = 0.3;
const ROOM_GAIN = 6;

const SOUND_PREF_KEY = 'jbfr-sound-pref';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = readSoundPref() === 'on';
let lastHoverAt = 0;
let lastScrubAt = 0;
let lastTickAt = 0;
let unlockArmed = false;

export type AmbientScene = 'home' | 'projects' | 'project' | 'about' | 'bleu';
let currentScene: AmbientScene = 'home';

interface AmbientNodes {
  context: AudioContext;
  gain: GainNode;
  filter: BiquadFilterNode;
  oscillators: OscillatorNode[];
  lfo: OscillatorNode;
}
let ambient: AmbientNodes | null = null;
let ambientActive = false;
let visibilityBound = false;

const SCENE_CUTOFF: Record<AmbientScene, number> = {
  home: 560,
  projects: 440,
  project: 330,
  about: 480,
  bleu: 780,
};

function startAmbient(context: AudioContext): void {
  if (!enabled || (typeof document !== 'undefined' && document.hidden)) return;
  if (context.state !== 'running') {
    armAudioUnlock();
    return;
  }

  if (ambient?.context === context) {
    if (ambientActive) return;
    ambientActive = true;
    const now = context.currentTime;
    ambient.gain.gain.cancelScheduledValues(now);
    ambient.gain.gain.setValueAtTime(Math.max(SILENT, ambient.gain.gain.value), now);
    ambient.gain.gain.linearRampToValueAtTime(AMBIENT_GAIN, now + 1.1);
    ambient.filter.frequency.setTargetAtTime(SCENE_CUTOFF[currentScene], now, 0.35);
    return;
  }

  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = SCENE_CUTOFF[currentScene];
  filter.Q.value = 0.7;

  const gain = context.createGain();
  gain.gain.value = SILENT;

  // Serene architectural open fifth + ninth (D3, A3, E4, subtle high A4 shimmer)
  const voices: Array<[number, OscillatorType, number]> = [
    [146.83, 'sine', 0.42],
    [220.0, 'triangle', 0.22],
    [329.63, 'sine', 0.24],
    [440.0, 'sine', 0.12],
  ];

  const oscillators: OscillatorNode[] = [];
  for (const [freq, type, level] of voices) {
    const osc = context.createOscillator();
    const vg = context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    vg.gain.value = level;
    osc.connect(vg).connect(filter);
    osc.start();
    oscillators.push(osc);
  }

  // Glacial breathing LFO on filter cutoff
  const lfo = context.createOscillator();
  const lfoGain = context.createGain();
  lfo.type = 'sine';
  lfo.frequency.value = 0.075;
  lfoGain.gain.value = 65;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();

  filter.connect(gain).connect(getOutput(context));
  const now = context.currentTime;
  gain.gain.setValueAtTime(SILENT, now);
  gain.gain.linearRampToValueAtTime(AMBIENT_GAIN, now + 1.4);

  ambient = { context, gain, filter, oscillators, lfo };
  ambientActive = true;

  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!ambient) return;
      const c = ambient.context;
      const t = c.currentTime;
      if (!enabled || document.hidden) {
        ambientActive = false;
        ambient.gain.gain.cancelScheduledValues(t);
        ambient.gain.gain.setValueAtTime(Math.max(SILENT, ambient.gain.gain.value), t);
        ambient.gain.gain.linearRampToValueAtTime(SILENT, t + 0.4);
      } else {
        if (c.state === 'suspended') {
          void c.resume().catch(() => {});
          armAudioUnlock();
        }
        ambientActive = true;
        ambient.gain.gain.cancelScheduledValues(t);
        ambient.gain.gain.setValueAtTime(Math.max(SILENT, ambient.gain.gain.value), t);
        ambient.gain.gain.linearRampToValueAtTime(AMBIENT_GAIN, t + 0.9);
      }
    });
  }
}

function stopAmbient(): void {
  ambientActive = false;
  if (!ambient) return;
  const { context, gain } = ambient;
  const now = context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(Math.max(SILENT, gain.gain.value), now);
  gain.gain.linearRampToValueAtTime(SILENT, now + 0.4);
}

export function setAmbientScene(scene: AmbientScene): void {
  currentScene = scene;
  if (!ambient || !enabled) return;
  const now = ambient.context.currentTime;
  ambient.filter.frequency.setTargetAtTime(SCENE_CUTOFF[scene], now, 0.35);
}

function ensureAmbientRunning(context: AudioContext): void {
  if (!enabled || (typeof document !== 'undefined' && document.hidden)) return;
  if (context.state === 'running') {
    startAmbient(context);
  } else {
    armAudioUnlock();
  }
}

function handleGestureUnlock(): void {
  if (!enabled) {
    disarmAudioUnlock();
    return;
  }
  const c = getContext(true);
  if (!c) return;
  if (c.state === 'running') {
    disarmAudioUnlock();
    startAmbient(c);
  } else {
    void c
      .resume()
      .then(() => {
        if (c.state === 'running') {
          disarmAudioUnlock();
          if (enabled) startAmbient(c);
        }
      })
      .catch(() => {});
  }
}

function armAudioUnlock(): void {
  if (unlockArmed || typeof window === 'undefined' || !enabled) return;
  unlockArmed = true;
  window.addEventListener('pointerdown', handleGestureUnlock, { capture: true, passive: true });
  window.addEventListener('touchstart', handleGestureUnlock, { capture: true, passive: true });
  window.addEventListener('keydown', handleGestureUnlock, { capture: true, passive: true });
}

function disarmAudioUnlock(): void {
  if (!unlockArmed || typeof window === 'undefined') return;
  unlockArmed = false;
  window.removeEventListener('pointerdown', handleGestureUnlock, { capture: true });
  window.removeEventListener('touchstart', handleGestureUnlock, { capture: true });
  window.removeEventListener('keydown', handleGestureUnlock, { capture: true });
}

export function unlockAudio(): void {
  if (!enabled) return;
  handleGestureUnlock();
}

export function isAudioUnlocked(): boolean {
  return Boolean(ctx && ctx.state === 'running');
}

// If returning visitor already enabled sound, arm passive unlock on first touch/click/key anywhere
if (enabled) {
  armAudioUnlock();
}

function readSoundPref(): 'on' | 'off' | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(SOUND_PREF_KEY);
    return val === 'on' || val === 'off' ? val : null;
  } catch {
    return null;
  }
}

function writeSoundPref(next: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, next ? 'on' : 'off');
  } catch {
    // ignore storage errors in private mode / restricted WebViews
  }
}

export function getSoundPreference(): 'on' | 'off' | null {
  return readSoundPref();
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
const roomBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
const rooms = new WeakMap<AudioNode, ConvolverNode>();

function getContext(force = false): AudioContext | null {
  if ((!enabled && !force) || typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    const created = new Ctor();
    created.addEventListener('statechange', () => {
      if (created.state === 'running') {
        disarmAudioUnlock();
        if (enabled && !document.hidden) startAmbient(created);
      } else {
        ambientActive = false;
        if (enabled) armAudioUnlock();
      }
    });
    ctx = created;
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  if (enabled) ensureAmbientRunning(ctx);
  return ctx;
}

function getOutput(context: AudioContext): AudioNode {
  if (master?.context !== context) {
    master = context.createGain();
    master.gain.value = 1;
    master.connect(context.destination);
  }
  return master;
}

function getNoiseBuffer(context: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(context, buffer);
  }
  return buffer;
}

function getRoomBuffer(context: BaseAudioContext): AudioBuffer {
  let buffer = roomBuffers.get(context);
  if (!buffer) {
    const rate = context.sampleRate;
    const length = Math.ceil(ROOM_LENGTH * rate);
    buffer = context.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = Math.floor(0.004 * rate); i < length; i++) {
        const t = i / rate;
        const brightness = 0.7 * Math.exp(-t / 0.08) + 0.08;
        smooth += brightness * (Math.random() * 2 - 1 - smooth);
        data[i] = smooth * Math.exp(-t / 0.043);
      }
      for (let r = 0; r < 8; r++) {
        const at = Math.floor((0.005 + Math.random() * 0.022) * rate);
        data[at] += (Math.random() < 0.5 ? -1 : 1) * (0.5 - r * 0.05);
      }
    }
    roomBuffers.set(context, buffer);
  }
  return buffer;
}

function getRoom(context: BaseAudioContext, destination: AudioNode): ConvolverNode {
  let room = rooms.get(destination);
  if (!room) {
    room = context.createConvolver();
    room.buffer = getRoomBuffer(context);
    room.connect(destination);
    rooms.set(destination, room);
  }
  return room;
}

function envelope(
  param: AudioParam,
  start: number,
  attack: number,
  decay: number,
  peak: number,
) {
  param.setValueAtTime(0, start);
  param.linearRampToValueAtTime(Math.max(peak, SILENT), start + attack);
  param.exponentialRampToValueAtTime(SILENT, start + attack + decay);
}

function voiceFor(
  context: BaseAudioContext,
  output: AudioNode,
  when: number,
  pitch: number,
): Voice {
  const ceiling = Math.min(12000, context.sampleRate * 0.45);

  const tone: Voice['tone'] = ({
    type = 'sine',
    freq,
    to,
    glide,
    bend,
    at = 0,
    attack = 0.002,
    decay,
    gain,
  }) => {
    const start = when + at;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    const base = freq * pitch;
    osc.frequency.setValueAtTime(base * (bend ?? 1), start);
    if (bend !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(base, start + SETTLE);
    }
    if (to !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        to * pitch,
        start + Math.max(glide ?? attack + decay, SETTLE),
      );
    }
    envelope(amp.gain, start, attack, decay, gain);
    osc.connect(amp).connect(output);
    osc.start(start);
    osc.stop(start + attack + decay + 0.02);
  };

  const noise: Voice['noise'] = ({
    filter = 'bandpass',
    freq,
    to,
    q = 1,
    at = 0,
    attack = 0.002,
    decay,
    gain,
  }) => {
    const start = when + at;
    const source = context.createBufferSource();
    const shape = context.createBiquadFilter();
    const amp = context.createGain();
    source.buffer = getNoiseBuffer(context);
    shape.type = filter;
    shape.Q.value = q;
    shape.frequency.setValueAtTime(freq * pitch, start);
    if (to !== undefined) {
      shape.frequency.exponentialRampToValueAtTime(
        to * pitch,
        start + attack + decay,
      );
    }
    envelope(amp.gain, start, attack, decay, gain);
    source.connect(shape).connect(amp).connect(output);
    source.start(start, Math.random() * 0.5);
    source.stop(start + attack + decay + 0.02);
  };

  return {
    tone,
    noise,
    click({ freq, q = 2, at = 0, decay = 0.005, gain }) {
      noise({
        freq: freq * (0.94 + Math.random() * 0.12),
        q,
        at,
        attack: 0.0005,
        decay,
        gain,
      });
    },
    strike({ freq, material = 'plastic', bend = 1.01, at = 0, decay, gain }) {
      const { partials, damping } = MATERIALS[material];
      for (const [ratio, level] of partials) {
        if (freq * ratio * pitch * bend > ceiling) continue;
        tone({
          freq: freq * ratio * (1 + (Math.random() * 2 - 1) * 0.003),
          bend,
          at,
          attack: 0.001,
          decay: decay / ratio ** damping,
          gain: gain * level,
        });
      }
    },
  };
}

function defineSound({ vary = 0, room = 0.12, build }: SoundRecipe) {
  return (options: PlayOptions = {}, force = false): void => {
    const volume = options.volume ?? 1;
    const pitch = options.pitch ?? 1;
    if (volume <= 0) return;
    const context = getContext(force);
    if (!context) return;

    const run = () => {
      const destination = getOutput(context);
      const output = context.createGain();
      output.gain.value = MASTER_GAIN * volume;
      output.connect(destination);

      if (room > 0) {
        const send = context.createGain();
        send.gain.value = room * ROOM_GAIN;
        output.connect(send).connect(getRoom(context, destination));
      }

      const spread = vary ? 1 + (Math.random() * 2 - 1) * vary : 1;
      build(voiceFor(context, output, context.currentTime + 0.008, pitch * spread));
    };

    if (context.state === 'suspended') {
      const queuedAt = performance.now();
      void context
        .resume()
        .then(() => {
          // Only play if unlocked by this gesture (never replay stale queued sounds seconds later)
          if (force || performance.now() - queuedAt < 180) run();
        })
        .catch(() => {});
    } else {
      run();
    }
  };
}

// beUI recipes — https://beui.dev/sounds
const tap = defineSound({
  vary: 0.04,
  room: 0.1,
  build: (v) => {
    v.click({ freq: 3600, q: 1.6, decay: 0.004, gain: 0.55 });
    v.strike({ freq: 2150, material: 'glass', decay: 0.04, gain: 0.32 });
    v.strike({ freq: 210, material: 'wood', bend: 1.25, decay: 0.03, gain: 0.45 });
  },
});

const select = defineSound({
  room: 0.08,
  build: (v) => {
    v.click({ freq: 4500, q: 2.5, decay: 0.003, gain: 0.45 });
    v.strike({ freq: 1700, material: 'metal', decay: 0.028, gain: 0.3 });
    v.strike({ freq: 520, material: 'wood', bend: 1.15, decay: 0.012, gain: 0.25 });
  },
});

const navigate = defineSound({
  vary: 0.03,
  room: 0.15,
  build: (v) => {
    v.noise({ freq: 1000, to: 3600, q: 0.7, attack: 0.025, decay: 0.06, gain: 0.55 });
    v.noise({ freq: 5500, q: 1, attack: 0.02, decay: 0.04, gain: 0.04 });
    v.click({ freq: 2400, q: 1.2, at: 0.055, decay: 0.004, gain: 0.08 });
  },
});

const open = defineSound({
  room: 0.2,
  build: (v) => {
    v.noise({ freq: 600, to: 2600, q: 1.2, attack: 0.035, decay: 0.11, gain: 0.75 });
    v.noise({ freq: 4500, to: 6000, q: 1, attack: 0.03, decay: 0.07, gain: 0.05 });
    v.strike({ freq: 1320, material: 'glass', at: 0.05, decay: 0.07, gain: 0.12 });
  },
});

const close = defineSound({
  room: 0.18,
  build: (v) => {
    v.noise({ freq: 2600, to: 700, q: 1.2, attack: 0.012, decay: 0.09, gain: 0.7 });
    v.click({ freq: 1400, q: 1.2, at: 0.05, decay: 0.006, gain: 0.2 });
    v.strike({ freq: 260, material: 'wood', bend: 1.2, at: 0.05, decay: 0.045, gain: 0.3 });
  },
});

const reveal = defineSound({
  room: 0.2,
  build: (v) => {
    v.click({ freq: 4200, q: 1.8, decay: 0.003, gain: 0.25 });
    v.tone({ freq: 587.3, to: 1174.6, glide: 0.08, attack: 0.01, decay: 0.14, gain: 0.45 });
    v.strike({ freq: 1760, material: 'glass', at: 0.06, decay: 0.14, gain: 0.4 });
  },
});

const waveGather = defineSound({
  room: 0.14,
  build: (v) => {
    v.noise({ filter: 'bandpass', freq: 520, to: 1650, q: 1.1, attack: 0.06, decay: 0.17, gain: 0.34 });
    v.tone({ freq: 220, to: 293.66, glide: 0.19, attack: 0.05, decay: 0.16, gain: 0.18 });
  },
});

const waveBurst = defineSound({
  room: 0.18,
  build: (v) => {
    v.noise({ filter: 'bandpass', freq: 620, to: 2900, q: 0.85, attack: 0.03, decay: 0.34, gain: 0.48 });
    v.tone({ freq: 293.66, to: 587.33, glide: 0.2, attack: 0.015, decay: 0.32, gain: 0.3 });
    v.strike({ freq: 880, material: 'glass', at: 0.03, decay: 0.26, gain: 0.24 });
    v.strike({ freq: 1318.5, material: 'glass', at: 0.09, decay: 0.28, gain: 0.18 });
  },
});

const swipe = defineSound({
  vary: 0.04,
  room: 0.1,
  build: (v) => {
    v.noise({ filter: 'bandpass', freq: 1600, to: 600, q: 0.8, decay: 0.1, gain: 0.45 });
    v.tone({ freq: 380, to: 160, attack: 0.005, decay: 0.08, gain: 0.25 });
  },
});

const copy = defineSound({
  room: 0.1,
  build: (v) => {
    v.click({ freq: 4200, q: 2, decay: 0.003, gain: 0.3 });
    v.strike({ freq: 1900, material: 'glass', decay: 0.03, gain: 0.4 });
    v.click({ freq: 5000, q: 2, at: 0.055, decay: 0.003, gain: 0.3 });
    v.strike({ freq: 2500, material: 'glass', at: 0.055, decay: 0.035, gain: 0.4 });
  },
});

const tick = defineSound({
  vary: 0.02,
  room: 0,
  build: (v) => {
    v.click({ freq: 5000, q: 3, decay: 0.0025, gain: 0.4 });
    v.strike({ freq: 3400, material: 'metal', decay: 0.01, gain: 0.32 });
  },
});

const toggleOn = defineSound({
  room: 0.1,
  build: (v) => {
    v.click({ freq: 2000, q: 1.5, decay: 0.004, gain: 0.22 });
    v.click({ freq: 3800, q: 2, at: 0.024, decay: 0.005, gain: 0.5 });
    v.strike({ freq: 980, material: 'plastic', bend: 1.05, at: 0.024, decay: 0.045, gain: 0.5 });
    v.strike({ freq: 190, material: 'wood', bend: 1.3, at: 0.024, decay: 0.03, gain: 0.35 });
  },
});

const toggleOff = defineSound({
  room: 0.1,
  build: (v) => {
    v.click({ freq: 3800, q: 2, decay: 0.004, gain: 0.22 });
    v.click({ freq: 2000, q: 1.5, at: 0.024, decay: 0.005, gain: 0.5 });
    v.strike({ freq: 640, material: 'plastic', bend: 1.05, at: 0.024, decay: 0.045, gain: 0.5 });
    v.strike({ freq: 160, material: 'wood', bend: 1.3, at: 0.024, decay: 0.03, gain: 0.35 });
  },
});

const whisper = defineSound({
  vary: 0.03,
  room: 0.06,
  build: (v) => {
    v.noise({ filter: 'lowpass', freq: 1100, attack: 0.008, decay: 0.05, gain: 0.25 });
    v.strike({ freq: 480, material: 'plastic', decay: 0.025, gain: 0.2 });
  },
});

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(next: boolean, silent = false): void {
  const changed = next !== enabled;
  enabled = next;
  writeSoundPref(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jbfr-sound-change', { detail: next }));
  }
  if (next) {
    unlockAudio();
  } else {
    disarmAudioUnlock();
    stopAmbient();
  }
  if (!silent && changed) {
    if (next) toggleOn({}, true);
    else toggleOff({}, true);
  }
}

export function playClick(): void {
  tap();
}

export function playSelect(): void {
  select();
}

export function playNavigate(): void {
  navigate();
}

export function playOpen(): void {
  open();
}

export function playClose(): void {
  close();
}

export function playReveal(): void {
  reveal();
}

export function playWaveGather(): void {
  waveGather();
}

export function playWaveBurst(): void {
  waveBurst();
}

export function playSwipe(dir: 1 | -1 = 1): void {
  swipe({ pitch: dir > 0 ? 1.04 : 0.94 });
}

export function playHover(): void {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastHoverAt < 90) return;
  lastHoverAt = nowMs;
  whisper({ volume: 0.65 });
}

export function playScrub(speed: number): void {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastScrubAt < 65) return;
  lastScrubAt = nowMs;
  const clamped = Math.min(1, Math.max(0.1, speed));
  tick({ volume: 0.42 + clamped * 0.34, pitch: 0.88 + clamped * 0.26 });
}

export function playTick(pitch = 1, volume = 0.55): void {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastTickAt < 45) return;
  lastTickAt = nowMs;
  tick({ volume, pitch });
}

export function playConfirm(): void {
  copy();
}
