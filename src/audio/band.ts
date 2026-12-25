import type { BandEvent, Part, Pitched, Struck } from './arrange';
import { SAMPLES, type SampleId } from './manifest';
import type { Mixer } from './mixer';
import type { Voice } from './pieces';
import type { SampleBank } from './samples';

type Channel = Voice | 'stab' | 'drums';
interface Strip { readonly gain: number; readonly pan: number; readonly echo: number; readonly wave?: readonly [hz: number, depth: number] }
const STRIPS: Readonly<Record<Channel, Strip>> = {
  bass: { gain: 1.05, pan: 0, echo: 0 },
  vibes: { gain: 0.6, pan: 0.32, echo: 0.3, wave: [4.6, 0.16] },
  keys: { gain: 0.5, pan: -0.3, echo: 0.12 },
  organ: { gain: 0.36, pan: -0.25, echo: 0.2, wave: [6.4, 0.1] },
  guitar: { gain: 0.74, pan: -0.38, echo: 0.42, wave: [0, 0.34] },
  horn: { gain: 0.42, pan: 0.18, echo: 0.24 },
  stab: { gain: 0.5, pan: -0.1, echo: 0.2 },
  drums: { gain: 0.74, pan: 0.05, echo: 0.07 },
};
/** The tune sits on top, the rhythm section holds it up, comping stays out of the way. */
const BALANCE: Readonly<Record<Part, number>> = { lead: 1.55, answer: 1.45, bass: 0.95, comp: 0.85, hits: 1.35, drums: 1.45 };
const ZONES: Readonly<Record<Voice | 'stab', readonly SampleId[]>> = {
  bass: ['bass', 'bass_hi'], vibes: ['vibes'], keys: ['keys'], organ: ['organ'], guitar: ['guitar', 'guitar_hi'],
  horn: ['horn58', 'horn64', 'horn70', 'horn76'], stab: ['stab'],
};
/** Seconds the note takes to die once let go. */
const RELEASE: Readonly<Record<Voice | 'stab', number>> = { bass: 0.05, vibes: 0.28, keys: 0.09, organ: 0.025, guitar: 0.12, horn: 0.045, stab: 0.05 };

/** One song's worth of players. A new song gets a new band and the old one walks off. */
export class Band {
  private readonly out: GainNode;
  private readonly channels = new Map<Channel, GainNode>();
  private readonly waves: OscillatorNode[] = [];
  private readonly send: GainNode;
  private live = 0;

  constructor(private readonly mix: Mixer, private readonly bank: SampleBank, gain: number, eighth: number) {
    const { ctx } = mix;
    this.out = ctx.createGain();
    this.out.gain.value = gain;
    this.out.connect(mix.music);
    this.send = ctx.createGain();
    this.send.connect(mix.echo);
    for (const [name, s] of Object.entries(STRIPS) as [Channel, Strip][]) {
      const g = ctx.createGain();
      g.gain.value = s.gain;
      let tail: AudioNode = g;
      if (s.wave) {
        const shake = ctx.createGain();
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        shake.gain.value = 1 - s.wave[1];
        depth.gain.value = s.wave[1];
        // The guitar's tremolo keeps time with the song.
        lfo.frequency.value = s.wave[0] || 1 / eighth;
        lfo.connect(depth).connect(shake.gain);
        lfo.start();
        this.waves.push(lfo);
        g.connect(shake);
        tail = shake;
      }
      if (typeof ctx.createStereoPanner === 'function') { const p = ctx.createStereoPanner(); p.pan.value = s.pan; tail.connect(p); tail = p; }
      tail.connect(this.out);
      if (s.echo > 0) { const e = ctx.createGain(); e.gain.value = s.echo * gain; tail.connect(e).connect(this.send); }
      this.channels.set(name, g);
    }
  }
  get voices(): number {
    return this.live;
  }

  play(e: BandEvent, at: number, beat: number, shift: number): void {
    if (e.kind === 'drum') this.strike(e, at);
    else this.sing(e, at, beat, shift);
  }
  /** Fades out and frees everything. */
  leave(fade: number): void {
    const { ctx } = this.mix;
    const t = ctx.currentTime;
    for (const g of [this.out, this.send]) g.gain.setTargetAtTime(0, t, fade / 4);
    for (const w of this.waves) { w.stop(t + fade + 0.3); w.onended = () => { this.out.disconnect(); this.send.disconnect(); }; }
  }

  private strike(e: Struck, at: number): void {
    const s = this.bank.get(e.sample);
    if (!s) return;
    const { ctx } = this.mix;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = s.buffer; src.playbackRate.value = e.rate;
    g.gain.value = e.vel * BALANCE.drums;
    src.connect(g).connect(this.channels.get('drums')!);
    this.track(src, g);
    src.start(at, s.onset);
  }
  private sing(e: Pitched, at: number, beat: number, shift: number): void {
    const midi = e.midi + shift;
    let zone = ZONES[e.voice][0]!;
    for (const z of ZONES[e.voice]) if (Math.abs((SAMPLES[z].note ?? 60) - midi) < Math.abs((SAMPLES[zone].note ?? 60) - midi)) zone = z;
    const s = this.bank.get(zone);
    if (!s) return;
    const { ctx } = this.mix;
    const info = SAMPLES[zone];
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    const rate = 2 ** ((midi - (info.note ?? 60)) / 12);
    src.buffer = s.buffer; src.playbackRate.value = rate;
    if (info.loop) { src.loop = true; src.loopStart = s.onset + info.loop[0]; src.loopEnd = s.onset + info.loop[1]; }
    const len = Math.max(0.05, e.dur * beat);
    const rel = RELEASE[e.voice];
    const vel = e.vel * BALANCE[e.part];
    g.gain.value = vel;
    g.gain.setValueAtTime(vel, at);
    g.gain.setTargetAtTime(0, at + len, rel);
    src.connect(g).connect(this.channels.get(e.voice)!);
    this.track(src, g);
    src.start(at, s.onset);
    src.stop(at + len + rel * 6);
  }
  private track(src: AudioBufferSourceNode, g: GainNode): void {
    this.live++;
    src.onended = () => { this.live--; src.disconnect(); g.disconnect(); };
  }
}
