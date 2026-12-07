import type { ChambersPhaseId } from './chambersActivityDirector';

export interface ChambersAudioFoleySnapshot {
  readonly enabled: boolean;
  readonly paused: boolean;
  readonly supported: boolean;
  readonly contextCreated: boolean;
  readonly disposed: boolean;
}

export interface ChambersAudioFoleyOptions {
  readonly createContext?: () => AudioContext | null;
}

type AudioContextCtor = new () => AudioContext;

function resolveDefaultAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Opt-In Procedural Web Audio Executive Legal Chambers Foley Engine.
 *
 * - Muted by default: creates ZERO AudioContext until explicit user opt-in.
 * - Zero external audio files, zero CDN URLs, 100% CSP-safe procedural synthesis.
 * - Synthesizes quiet walnut-paneled library room tone, crisp archival parchment/seal
 *   clicks, brass scales equilibrium resonance, and warm mahogany gavel taps.
 * - Auto-silences immediately on tvt:pause-bg-webgl, document.hidden, modal open, or dispose().
 */
export class ChambersAudioFoley {
  private readonly customFactory: (() => AudioContext | null) | undefined;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private roomGain: GainNode | null = null;
  private roomNoiseSource: AudioBufferSourceNode | null = null;
  private roomDroneOsc: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private enabled = false;
  private paused = false;
  private disposed = false;
  private supported: boolean;
  private lastGavelMs = 0;

  constructor(options?: ChambersAudioFoleyOptions) {
    this.customFactory = options?.createContext;
    this.supported = this.customFactory
      ? true
      : resolveDefaultAudioContextCtor() !== null;
  }

  public getSnapshot(): ChambersAudioFoleySnapshot {
    return {
      enabled: this.enabled,
      paused: this.paused,
      supported: this.supported,
      contextCreated: this.ctx !== null,
      disposed: this.disposed,
    };
  }

  public isEnabled(): boolean {
    return this.enabled && !this.disposed;
  }

  public setEnabled(nextEnabled: boolean): boolean {
    if (this.disposed) return false;
    if (!nextEnabled) {
      this.enabled = false;
      this.applyOutputLevel(true);
      return false;
    }

    if (!this.ensureContextReady()) {
      this.enabled = false;
      return false;
    }

    this.enabled = true;
    this.applyOutputLevel(false);
    if (!this.paused) {
      this.playSealClick();
    }
    return true;
  }

  public toggle(): boolean {
    return this.setEnabled(!this.enabled);
  }

  public setPaused(nextPaused: boolean): void {
    if (this.disposed) return;
    if (this.paused === nextPaused) return;
    this.paused = nextPaused;
    this.applyOutputLevel(nextPaused);
  }

  /**
   * Plays a crisp archival parchment turn + muted brass verification seal click.
   */
  public playSealClick(): void {
    if (!this.canEmitCue()) return;
    const ctx = this.ctx!;
    const out = this.masterGain!;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.Q.setValueAtTime(2.6, now);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.11, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.044);

      src.connect(bp);
      bp.connect(env);
      env.connect(out);
      src.start(now, Math.random() * 0.4, 0.055);
      src.stop(now + 0.055);
    }

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1160, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.038);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(0.055, now + 0.003);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(oscGain);
    oscGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.052);
  }

  /**
   * Plays a refined brass scales equilibrium harmonic chime dyad.
   */
  public playScalesResonance(): void {
    if (!this.canEmitCue()) return;
    const ctx = this.ctx!;
    const out = this.masterGain!;
    const now = ctx.currentTime;

    const partials: ReadonlyArray<readonly [number, number, number]> = [
      [528, 0.045, 0.62],
      [792, 0.028, 0.48],
      [1320, 0.014, 0.34],
    ];

    for (const [freq, peak, dur] of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.014);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(env);
      env.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  /**
   * Plays a warm, dignified mahogany gavel tap onto a walnut sounding block.
   */
  public playGavelTap(): void {
    if (!this.canEmitCue()) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastGavelMs < 180) return;
    this.lastGavelMs = nowMs;

    const ctx = this.ctx!;
    const out = this.masterGain!;
    const now = ctx.currentTime;

    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(210, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(82, now + 0.045);

    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(520, now);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.24, now + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    bodyOsc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(out);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.14);

    const woodOsc = ctx.createOscillator();
    woodOsc.type = 'sine';
    woodOsc.frequency.setValueAtTime(465, now);
    woodOsc.frequency.exponentialRampToValueAtTime(415, now + 0.09);

    const woodGain = ctx.createGain();
    woodGain.gain.setValueAtTime(0.0001, now);
    woodGain.gain.linearRampToValueAtTime(0.09, now + 0.003);
    woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    woodOsc.connect(woodGain);
    woodGain.connect(out);
    woodOsc.start(now);
    woodOsc.stop(now + 0.12);

    if (this.noiseBuffer) {
      const click = ctx.createBufferSource();
      click.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450, now);
      bp.Q.setValueAtTime(3.2, now);

      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.0001, now);
      clickGain.gain.linearRampToValueAtTime(0.16, now + 0.002);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

      click.connect(bp);
      bp.connect(clickGain);
      clickGain.connect(out);
      click.start(now, 0, 0.035);
      click.stop(now + 0.035);
    }
  }

  /**
   * Plays a subtle domain-appropriate acoustic cue when transitioning chambers phases.
   */
  public playPhaseCue(phase: ChambersPhaseId): void {
    if (!this.canEmitCue()) return;
    switch (phase) {
      case 'brief_review':
        this.playSealClick();
        break;
      case 'clause_audit':
        this.playScalesResonance();
        break;
      case 'arbitration':
        this.playSealClick();
        break;
      case 'final_award':
        this.playGavelTap();
        this.playScalesResonance();
        break;
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.enabled = false;
    this.paused = true;

    try {
      this.roomNoiseSource?.stop();
    } catch {
      // Ignore already-stopped source errors
    }
    try {
      this.roomDroneOsc?.stop();
    } catch {
      // Ignore already-stopped oscillator errors
    }

    this.roomNoiseSource?.disconnect();
    this.roomDroneOsc?.disconnect();
    this.roomGain?.disconnect();
    this.masterGain?.disconnect();

    this.roomNoiseSource = null;
    this.roomDroneOsc = null;
    this.roomGain = null;
    this.masterGain = null;
    this.noiseBuffer = null;

    const existing = this.ctx;
    this.ctx = null;
    if (existing && typeof existing.close === 'function') {
      try {
        void existing.close().catch(() => {});
      } catch {
        // Safe cleanup fallback
      }
    }
  }

  private canEmitCue(): boolean {
    return (
      !this.disposed &&
      this.enabled &&
      !this.paused &&
      this.ctx !== null &&
      this.masterGain !== null
    );
  }

  private ensureContextReady(): boolean {
    if (this.ctx) return true;
    if (!this.supported) return false;

    let created: AudioContext | null = null;
    try {
      if (this.customFactory) {
        created = this.customFactory();
      } else {
        const Ctor = resolveDefaultAudioContextCtor();
        created = Ctor ? new Ctor() : null;
      }
    } catch {
      this.supported = false;
      return false;
    }

    if (!created) {
      this.supported = false;
      return false;
    }

    this.ctx = created;

    try {
      const master = created.createGain();
      master.gain.setValueAtTime(0.0001, created.currentTime);
      master.connect(created.destination);
      this.masterGain = master;

      // Pre-compute deterministic 2-second warm noise buffer once (zero runtime allocation)
      const sr = created.sampleRate || 44100;
      const frameCount = Math.max(1024, Math.min(sr * 2, 96000));
      const buffer = created.createBuffer(1, frameCount, sr);
      const data = buffer.getChannelData(0);
      let seed = 0x51a7c3d1;
      let pink = 0;
      for (let i = 0; i < frameCount; i += 1) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const white = (seed / 0xffffffff) * 2 - 1;
        pink = pink * 0.92 + white * 0.08;
        data[i] = Math.max(-1, Math.min(1, pink * 3.2));
      }
      this.noiseBuffer = buffer;

      // Quiet walnut-paneled chambers acoustic room tone bed
      const roomGain = created.createGain();
      roomGain.gain.setValueAtTime(0.24, created.currentTime);
      roomGain.connect(master);
      this.roomGain = roomGain;

      const roomSrc = created.createBufferSource();
      roomSrc.buffer = buffer;
      roomSrc.loop = true;

      const lowpass = created.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(210, created.currentTime);
      lowpass.Q.setValueAtTime(0.7, created.currentTime);

      const highpass = created.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.setValueAtTime(48, created.currentTime);

      roomSrc.connect(lowpass);
      lowpass.connect(highpass);
      highpass.connect(roomGain);
      roomSrc.start();
      this.roomNoiseSource = roomSrc;

      // Ultra-soft walnut library acoustic resonance (quiet 110Hz warm sine bed)
      const drone = created.createOscillator();
      drone.type = 'sine';
      drone.frequency.setValueAtTime(110, created.currentTime);
      const droneGain = created.createGain();
      droneGain.gain.setValueAtTime(0.012, created.currentTime);
      drone.connect(droneGain);
      droneGain.connect(roomGain);
      drone.start();
      this.roomDroneOsc = drone;
    } catch {
      this.dispose();
      this.supported = false;
      return false;
    }

    return true;
  }

  private applyOutputLevel(immediateSilence: boolean): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const shouldPlay = this.enabled && !this.paused && !this.disposed;
    const now = ctx.currentTime;

    try {
      master.gain.cancelScheduledValues(now);
      if (shouldPlay) {
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          void ctx.resume().catch(() => {});
        }
        master.gain.setTargetAtTime(0.65, now, 0.08);
      } else {
        if (immediateSilence) {
          master.gain.setValueAtTime(0.0001, now);
        } else {
          master.gain.setTargetAtTime(0.0001, now, 0.02);
        }
        if (ctx.state === 'running' && typeof ctx.suspend === 'function') {
          void ctx.suspend().catch(() => {});
        }
      }
    } catch {
      // Safe no-op on partial mock contexts
    }
  }
}
