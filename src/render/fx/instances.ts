import { DynamicDrawUsage, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, type BufferGeometry } from 'three';

/**
 * One interleaved instance buffer of vec4s. Two ways to use it:
 * - `rewind`, `take`, `finish`: rewritten from the start every frame.
 * - `ring`: written once at birth; the vertex shader animates from the birth time, so living particles cost no CPU.
 */
export class Instances {
  readonly geometry = new InstancedBufferGeometry();
  readonly data: Float32Array;
  readonly stride: number;
  n = 0;
  private readonly buffer: InstancedInterleavedBuffer;
  private readonly dirty = { start: 0, count: 0 };
  private lo = Infinity;
  private hi = -1;
  private high = 0;

  constructor(base: BufferGeometry, vec4s: readonly string[], readonly capacity: number) {
    this.stride = vec4s.length * 4;
    this.data = new Float32Array(capacity * this.stride);
    this.buffer = new InstancedInterleavedBuffer(this.data, this.stride);
    this.buffer.setUsage(DynamicDrawUsage);
    this.geometry.setIndex(base.index);
    for (const name of Object.keys(base.attributes)) this.geometry.setAttribute(name, base.getAttribute(name));
    vec4s.forEach((name, i) => this.geometry.setAttribute(name, new InterleavedBufferAttribute(this.buffer, 4, i * 4)));
    this.geometry.instanceCount = 0;
  }
  rewind(): void {
    this.n = 0;
  }
  /** Offset of the next slot, or -1 when full. */
  take(): number {
    return this.n < this.capacity ? this.n++ * this.stride : -1;
  }
  finish(): number {
    this.geometry.instanceCount = this.n;
    if (this.n > 0) this.upload(0, this.n);
    return this.n;
  }
  /** Offset of the next slot in the ring, replacing the oldest. */
  ring(): number {
    const i = this.n;
    this.n = (i + 1) % this.capacity;
    if (i < this.lo) this.lo = i;
    if (i > this.hi) this.hi = i;
    this.high = Math.max(this.high, i + 1);
    return i * this.stride;
  }
  flushRing(): void {
    if (this.hi < 0) return;
    this.geometry.instanceCount = this.high;
    this.upload(this.lo, this.hi - this.lo + 1);
    this.lo = Infinity;
    this.hi = -1;
  }
  private upload(first: number, count: number): void {
    this.dirty.start = first * this.stride;
    this.dirty.count = count * this.stride;
    this.buffer.updateRanges.length = 0;
    this.buffer.updateRanges.push(this.dirty);
    this.buffer.needsUpdate = true;
  }
}
