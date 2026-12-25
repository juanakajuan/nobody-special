import { SAMPLES, type SampleId } from './manifest';

export interface Loaded {
  readonly buffer: AudioBuffer;
  /** Seconds of codec padding before the sound. Safari keeps it, Chrome and Firefox do not. */
  readonly onset: number;
}
export const SAMPLE_IDS = Object.keys(SAMPLES).filter((k): k is SampleId => k in SAMPLES);

/** Loads in the background. A sound that is missing or cannot be decoded is simply never heard. */
export class SampleBank {
  private readonly got = new Map<SampleId, Loaded>();
  /** Settles when everything has arrived or failed. */
  readonly ready: Promise<void>;
  failed = 0;

  constructor(private readonly ctx: BaseAudioContext, url: (id: SampleId) => string) {
    // Interface and combat sounds first in the list, instruments after, six at a time.
    const order = [...SAMPLE_IDS];
    const worker = async (): Promise<void> => {
      for (let id = order.shift(); id; id = order.shift()) await this.load(id, url(id));
    };
    this.ready = Promise.all(Array.from({ length: 6 }, worker)).then(() => undefined);
  }
  get(id: SampleId): Loaded | undefined {
    return this.got.get(id);
  }
  private async load(id: SampleId, url: string): Promise<void> {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      const buffer = await this.ctx.decodeAudioData(await res.arrayBuffer());
      this.got.set(id, { buffer, onset: onsetOf(buffer) });
    } catch {
      this.failed++;
    }
  }
}

function onsetOf(b: AudioBuffer): number {
  const x = b.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]!));
  const limit = Math.min(x.length, Math.floor(b.sampleRate * 0.12));
  for (let i = 0; i < limit; i++) if (Math.abs(x[i]!) > peak * 0.03) return Math.max(0, i / b.sampleRate - 0.001);
  return 0;
}
