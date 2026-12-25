import { useEffect, useRef } from 'preact/hooks';
import type { World } from '../../sim/world';
import { useApp } from '../nav';
import { view } from '../viewport';

/** A joystick that appears under the thumb and follows it if the thumb drifts. */
export function Stick({ world, left }: { world: World; left: boolean }) {
  const app = useApp();
  const zone = useRef<HTMLDivElement>(null);
  const base = useRef<HTMLSpanElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const z = zone.current; const b = base.current; const k = knob.current;
    if (!z || !b || !k) return;
    let id = -1;
    let ox = 0; let oy = 0;
    const reach = (): number => Math.max(44, view.px * 3);
    const place = (x: number, y: number): void => { b.style.transform = `translate(${x}px, ${y}px)`; };
    const stop = (): void => {
      if (id < 0) return;
      id = -1;
      b.dataset.on = 'no';
      app.touchMove(0, 0);
    };
    const down = (e: PointerEvent): void => {
      if (id >= 0 || world.phase !== 'play') return;
      id = e.pointerId;
      z.setPointerCapture(id);
      ox = e.clientX; oy = e.clientY;
      place(ox, oy);
      k.style.transform = 'none';
      b.dataset.on = 'yes';
    };
    const move = (e: PointerEvent): void => {
      if (e.pointerId !== id) return;
      if (world.phase !== 'play') { stop(); return; }
      const r = reach();
      let dx = e.clientX - ox; let dy = e.clientY - oy;
      const d = Math.hypot(dx, dy);
      if (d > r) {
        ox += dx * (1 - r / d); oy += dy * (1 - r / d);
        dx *= r / d; dy *= r / d;
        place(ox, oy);
      }
      k.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      // A thumb is never quite still. Ignore the first bit of travel and reach full speed before the rim.
      const push = Math.min(1, Math.max(0, d / r - 0.12) / 0.55);
      app.touchMove(d > 0 ? (dx / Math.min(d, r)) * push : 0, d > 0 ? (dy / Math.min(d, r)) * push : 0);
    };
    const up = (e: PointerEvent): void => { if (e.pointerId === id) stop(); };
    z.addEventListener('pointerdown', down); z.addEventListener('pointermove', move);
    z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up); z.addEventListener('lostpointercapture', up);
    return () => {
      stop();
      z.removeEventListener('pointerdown', down); z.removeEventListener('pointermove', move);
      z.removeEventListener('pointerup', up); z.removeEventListener('pointercancel', up); z.removeEventListener('lostpointercapture', up);
    };
  }, [world]);
  return <div ref={zone} class={`stick ${left ? 'on-left' : 'on-right'}`}><span ref={base} class="stick-base" data-on="no"><span ref={knob} class="stick-knob" /></span></div>;
}
