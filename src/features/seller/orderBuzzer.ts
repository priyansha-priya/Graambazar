/**
 * The Partner's new-order buzzer: one shared AudioContext (browsers keep it locked until the first
 * tap or key press), a loud two-tone ring, and the ring-until-handled bookkeeping.
 */

type AudioCtor = typeof AudioContext;

let ctx: AudioContext | null = null;
const listeners = new Set<() => void>();

function audioContext(): AudioContext | null {
  if (ctx) return ctx;
  if (typeof window === 'undefined') return null;
  const Ctor: AudioCtor | undefined =
    window.AudioContext || (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
    ctx.onstatechange = () => listeners.forEach((fn) => fn());
  } catch {
    return null;
  }
  return ctx;
}

/** True while the browser still blocks sound (no tap yet). False when sound is not supported at all. */
export function audioLocked(): boolean {
  const c = audioContext();
  return !!c && c.state !== 'running';
}

/** Call from a tap / key handler: lets the browser play sound from now on. */
export function unlockAudio(): void {
  const c = audioContext();
  if (c && c.state !== 'running') void c.resume().catch(() => undefined);
}

/** Runs `fn` when the audio lock state changes. Returns the unsubscribe. */
export function onAudioStateChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** One ring: two loud tones, played twice (about 0.8 s). Silent while audio is locked. */
export function playRing(): void {
  const c = audioContext();
  if (!c || c.state !== 'running') return;
  const now = c.currentTime;
  [880, 1175, 880, 1175].forEach((freq, i) => {
    const start = now + i * 0.2;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
    osc.connect(gain).connect(c.destination);
    osc.start(start);
    osc.stop(start + 0.19);
  });
}

export interface RingState {
  /** New-order numbers seen so far; null until the first list (which only records, never rings). */
  known: Set<string> | null;
  /** Orders that arrived while the portal was open and are still waiting to be accepted or rejected. */
  ringing: Set<string>;
}

export const EMPTY_RING: RingState = { known: null, ringing: new Set() };

/**
 * The next ring state from the store's current new (not yet accepted) order numbers. Orders that
 * arrive after the first list start ringing; an order stops ringing once it is no longer new.
 */
export function nextRingState(prev: RingState, newNumbers: string[]): RingState {
  if (!prev.known) return { known: new Set(newNumbers), ringing: new Set() };
  const known = new Set(prev.known);
  const ringing = new Set<string>();
  for (const n of newNumbers) {
    if (prev.ringing.has(n) || !known.has(n)) ringing.add(n);
    known.add(n);
  }
  return { known, ringing };
}

/** Mute: stop ringing for the orders ringing now (a later order rings again). */
export const muteRing = (prev: RingState): RingState => ({ known: prev.known, ringing: new Set() });

const BUZZER_KEY = 'tazgo.orderBuzzer';

/** The buzzer switch, saved on this device (on unless turned off here). */
export function savedBuzzerEnabled(): boolean {
  try {
    return localStorage.getItem(BUZZER_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveBuzzerEnabled(on: boolean): void {
  try {
    if (on) localStorage.removeItem(BUZZER_KEY);
    else localStorage.setItem(BUZZER_KEY, 'off');
  } catch {
    // Remembering the switch is only a convenience.
  }
}
