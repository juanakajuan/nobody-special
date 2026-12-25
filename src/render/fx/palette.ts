import { Color, type BufferGeometry } from 'three';
import '../atmosphere'; // Turns colour management off before any colour below is parsed.
import { ENEMY_IDS, type EnemyId, type PowerId, type PropId } from '../../sim/types';

const cache = new Map<string, Color>();
/** One shared Color per hex string. Never write to the result. */
export function tint(hex: string): Color {
  let c = cache.get(hex);
  if (!c) { c = new Color(hex); cache.set(hex, c); }
  return c;
}

export const HOT = tint('#ff3b5c');
export const HOT_DARK = tint('#8e1537');
export const CREAM = tint('#fff4d6');
export const PAPER = tint('#f7efe0');
export const INK = tint('#1c1a33');
export const YELLOW = tint('#ffc83d');
export const ORANGE = tint('#ff9a3d');
export const TEAL = tint('#2fb5a8');
export const MINT = tint('#9ff5dc');
export const DUST = tint('#d8c4b2');
export const DUST_DARK = tint('#9d8aa0');
export const SMOKE = tint('#6f6285');
export const GREY = tint('#a7a2b4');

export interface PowerInk {
  readonly main: Color;
  readonly accent: Color;
}
const ink = (main: string, accent: string): PowerInk => ({ main: tint(main), accent: tint(accent) });

/** Every power owns a pair. None of them may drift towards the hostile red-pink. */
export const POWER_INK: Readonly<Record<PowerId, PowerInk>> = {
  slipstream: ink('#ffd23f', '#fff4d6'),
  arcflash: ink('#ffec6e', '#2f7be8'),
  heartbeat: ink('#b9fff0', '#2fae9a'),
  stopsign: ink('#ff8a1f', '#fff4e0'),
  creepers: ink('#4cb85f', '#ffe27a'),
  cartoss: ink('#e8a317', '#4b5078'),
  quiet: ink('#c3a8f7', '#f6c667'),
  substitute: ink('#29b3a8', '#ffe066'),
  orbit: ink('#7484ff', '#ffb703'),
  claws: ink('#fff1d6', '#f0a050'),
  heatvision: ink('#ffb02e', '#fff6c8'),
  coldsnap: ink('#a8e6ff', '#ffffff'),
  discs: ink('#27c2bf', '#ffd23f'),
  clothesline: ink('#fff4e0', '#6aa8e8'),
  fallingstar: ink('#ffcf3a', '#ff8f2e'),
  forcefield: ink('#7fd0ff', '#e2f6ff'),
  sidekick: ink('#8ff5e6', '#2b8fb0'),
  longshadow: ink('#251c48', '#8d7ad0'),
  haymaker: ink('#ffa836', '#fff4d6'),
  junkyard: ink('#c07f50', '#9aa7bf'),
  extra: ink('#f7efe0', '#55506e'),
  umbrella: ink('#4a8bea', '#ffe27a'),
};

export const PROP_INK: Readonly<Record<PropId, readonly [Color, Color]>> = (() => {
  const p = (a: string, b: string): readonly [Color, Color] => [tint(a), tint(b)];
  return {
    stall: p('#c9573f', '#f0dcc0'), lamp: p('#40405e', '#ffc83d'), scooter: p('#4f9a94', '#3a3650'), crates: p('#b98450', '#8a5d3b'),
    fountain: p('#9aa0b4', '#7cc4d8'), bench: p('#a5713f', '#4a4763'), planter: p('#b0644a', '#4f9a55'), vending: p('#3f6fb0', '#e8e2d2'),
    car: p('#4b7ea8', '#2c2a42'), van: p('#d8d2c4', '#2c2a42'), bus: p('#c98d2f', '#2c2a42'), barrier_block: p('#b8b4bc', '#e08a3a'),
    roadsign: p('#8f96a8', '#e8e2d2'), barrels: p('#d98032', '#5b5670'), tollbooth: p('#b5a78c', '#4a6f8a'), desk: p('#a97c50', '#d9d4c8'),
    aircon: p('#a9b0ba', '#5d6377'), copier: p('#c9c8cc', '#4e5a78'), cooler: p('#8cc9e2', '#dfe4ea'), helipad_light: p('#e0c050', '#5d6377'),
    skylight: p('#8fb8cf', '#5d6377'), antenna: p('#8f96a8', '#5d6377'), ticketbooth: p('#c6614e', '#f0dcc0'), popcorn: p('#f2e2b0', '#b84f45'),
    striker: p('#c98d2f', '#6d4a7a'), rowboat: p('#4f86a0', '#a5713f'), stringpole: p('#7a5a44', '#ffc83d'), teacupride: p('#8a78b8', '#f0dcc0'),
    prizewall: p('#6d5aa0', '#f0c860'),
  };
})();

export interface BodyInk { readonly a: Color; readonly b: Color; readonly spark: Color }
const districts = {
  shared: { a: tint('#4a4560'), b: tint('#7d7690'), spark: tint('#ffb04a') },
  lantern: { a: tint('#6b4a52'), b: tint('#b08a62'), spark: tint('#ffd36a') },
  interchange: { a: tint('#c06a34'), b: tint('#5a6072'), spark: tint('#ffe8c0') },
  towers: { a: tint('#4d6480'), b: tint('#a9b4c2'), spark: tint('#9ff0e0') },
  pier: { a: tint('#7d568c'), b: tint('#d0a860'), spark: tint('#ffe27a') },
} satisfies Record<string, BodyInk>;
const PER_DISTRICT = ['shared', 'lantern', 'interchange', 'towers', 'pier'] as const;
const START = [0, 4, 9, 14, 19] as const;
const BOSS_DISTRICT = ['lantern', 'interchange', 'towers', 'pier'] as const;

/** Colours used until a model exists, by position in ENEMY_IDS: four shared, five per district, then two bosses each. */
export function districtInk(id: EnemyId): BodyInk {
  const i = ENEMY_IDS.indexOf(id);
  if (i >= 24) return districts[BOSS_DISTRICT[Math.min(3, (i - 24) >> 1)]];
  let d = 0;
  while (d < 4 && i >= START[d + 1]) d++;
  return districts[PER_DISTRICT[d]];
}

/** The two commonest colours of a model plus its bright spot, so debris always matches the body it came from. */
export function inkFromModel(g: BufferGeometry, fallback: BodyInk): BodyInk {
  const col = g.getAttribute('aColor');
  const count = new Map<number, number>();
  let spark = -1;
  let best = 0;
  for (let i = 0; i < col.count; i += 3) {
    const key = (Math.round(col.getX(i) * 15) << 8) | (Math.round(col.getY(i) * 15) << 4) | Math.round(col.getZ(i) * 15);
    count.set(key, (count.get(key) ?? 0) + 1);
    const bright = col.getX(i) + col.getY(i) + col.getZ(i) + col.getW(i) * 2;
    if (bright > best) { best = bright; spark = key; }
  }
  const top = [...count].sort((p, q) => q[1] - p[1]);
  const make = (k: number): Color => new Color(((k >> 8) & 15) / 15, ((k >> 4) & 15) / 15, (k & 15) / 15);
  return {
    a: top[0] ? make(top[0][0]) : fallback.a,
    b: top[1] ? make(top[1][0]) : fallback.b,
    spark: spark >= 0 ? make(spark) : fallback.spark,
  };
}

let seed = 0x2f6e2b1;
/** Cosmetic randomness. Never touches the simulation's generators. */
export function rand(): number {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return (seed >>> 0) / 4294967296;
}
export const range = (a: number, b: number): number => a + (b - a) * rand();
export function reseed(n: number): void {
  seed = n | 1;
}
