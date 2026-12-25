/**
 *   music -> duck -\
 *   world effects --+-> two low-pass filters (the mask) -\
 *   clean effects ---------------------------------------+-> volume -> compressor -> soft ceiling
 */
const PANS = [-0.85, -0.55, -0.25, 0, 0.25, 0.55, 0.85] as const;
export const OPEN_HZ = 19000;

export class Mixer {
  /** Bands connect here. */
  readonly music: GainNode;
  readonly echo: GainNode;
  readonly out: GainNode;
  private readonly duckGain: GainNode;
  private readonly world: GainNode;
  private readonly clean: GainNode;
  private readonly filters: readonly BiquadFilterNode[];
  private readonly level: GainNode;
  private readonly worldPans: readonly AudioNode[];
  private readonly cleanPans: readonly AudioNode[];
  private duckUntil = 0;
  private duckDepth = 1;
  private cutoff = OPEN_HZ;

  constructor(readonly ctx: BaseAudioContext) {
    const gain = (v = 1): GainNode => { const g = ctx.createGain(); g.gain.value = v; return g; };
    this.out = gain(0.8);
    this.music = gain(0.6); this.duckGain = gain(); this.world = gain(0.8); this.clean = gain(0.8); this.level = gain();
    this.filters = [0, 1].map(() => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = this.within(OPEN_HZ); f.Q.value = 0.6; return f; });
    const [a, b] = this.filters;
    this.music.connect(this.duckGain).connect(a!);
    this.world.connect(a!);
    a!.connect(b!).connect(this.level).connect(this.out);
    this.clean.connect(this.out);

    this.echo = gain();
    const room = ctx.createConvolver();
    room.buffer = roomImpulse(ctx);
    this.echo.connect(room).connect(this.duckGain);

    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -15; squash.knee.value = 12; squash.ratio.value = 4; squash.attack.value = 0.004; squash.release.value = 0.16;
    const trim = gain(1.1);
    const ceiling = ctx.createWaveShaper();
    ceiling.curve = softCeiling();
    this.out.connect(squash).connect(trim).connect(ceiling).connect(ctx.destination);

    const pans = (to: GainNode): AudioNode[] => PANS.map((p) => {
      const n = gain();
      if (typeof ctx.createStereoPanner === 'function') { const s = ctx.createStereoPanner(); s.pan.value = p; n.connect(s).connect(to); } else n.connect(to);
      return n;
    });
    this.worldPans = pans(this.world);
    this.cleanPans = pans(this.clean);
  }

  /** `pan` from -1 to 1. Clean sounds skip the mask filter. */
  bus(pan: number, clean: boolean): AudioNode {
    const i = Math.max(0, Math.min(PANS.length - 1, Math.round((pan / 0.85) * 3) + 3));
    return (clean ? this.cleanPans : this.worldPans)[i]!;
  }
  /** Some headsets run at 16 kHz, where a filter cannot be set above 8. */
  within(hz: number): number { return Math.min(hz, this.ctx.sampleRate * 0.48); }
  volumes(master: number, music: number, sfx: number): void {
    const t = this.ctx.currentTime;
    const curve = (v: number): number => Math.pow(Math.max(0, Math.min(1, v)), 1.5);
    this.out.gain.setTargetAtTime(curve(master), t, 0.02);
    this.music.gain.setTargetAtTime(curve(music), t, 0.02);
    this.world.gain.setTargetAtTime(curve(sfx), t, 0.02);
    this.clean.gain.setTargetAtTime(curve(sfx), t, 0.02);
  }
  /** Glides the whole world, music and effects, behind a door. */
  muffle(to: number, gain: number, tau: number, at = this.ctx.currentTime): void {
    const hz = this.within(to);
    if (Math.abs(hz - this.cutoff) < this.cutoff * 0.02) return;
    this.cutoff = hz;
    for (const f of this.filters) { f.frequency.cancelScheduledValues(at); f.frequency.setTargetAtTime(hz, at, tau); }
    this.level.gain.cancelScheduledValues(at);
    this.level.gain.setTargetAtTime(gain, at, tau);
  }
  /** Drops the music to `depth` for `hold` seconds. A deeper duck wins over a shallow one. */
  duck(depth: number, hold: number, release = 0.25): void {
    const t = this.ctx.currentTime;
    if (t < this.duckUntil && depth > this.duckDepth) return;
    this.duckDepth = depth; this.duckUntil = t + hold;
    const g = this.duckGain.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(depth, t, 0.018);
    g.setTargetAtTime(1, t + hold, release);
  }
}

/** A small tiled room, half a second long. */
function roomImpulse(ctx: BaseAudioContext): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * 0.6);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  let seed = 9127;
  for (let c = 0; c < 2; c++) {
    const x = b.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
      const white = seed / 2 ** 31 - 1;
      const t = i / ctx.sampleRate;
      low += (white - low) * (0.55 - 0.45 * Math.min(1, t / 0.4));
      x[i] = t < 0.008 ? 0 : low * Math.exp(-t / 0.13);
    }
  }
  return b;
}
/** Straight up to -4 dB, then rounds over. Never reaches 1. */
function softCeiling(): Float32Array<ArrayBuffer> {
  const n = 2049;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    const a = Math.abs(x);
    c[i] = Math.sign(x) * (a < 0.63 ? a : 0.63 + 0.33 * Math.tanh((a - 0.63) / 0.33));
  }
  return c;
}
