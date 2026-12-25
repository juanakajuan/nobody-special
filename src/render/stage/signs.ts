import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';

/** Every painted word in the world. One 1024 px sheet, two columns of sixteen rows, white on black. */
const WORDS = [
  'NOODLES, PROBABLY', 'KEYS CUT', 'LAUNDERETTE', 'TO LET', 'ABARA TAILORS', 'RADIO REPAIRS', 'TEA', 'PAWN & LOANS',
  'HOT PIES', 'LANTERN ROW', 'SLOW', 'KEEP LEFT', 'CITY CENTRE', 'EXIT CLOSED', 'QUEUES LIKELY', 'BUS LANE',
  'MERIDIAN', 'NO SMOKING', 'MIND THE EDGE', 'ROOF 61', "HAROLD'S PIER", 'NO DIVING', 'CLOSED', 'HOOK A DUCK',
  'HELTER SKELTER', 'GHOST TRAIN', 'EVERYONE WINS', 'FISH', 'BOOKS', 'TRAM STOP', 'QUEUE HERE', 'LOST CHILDREN',
] as const;
export type Word = (typeof WORDS)[number];
export const wordIndex = (w: Word): number => WORDS.indexOf(w);

const W = 512;
const H = 64;

export function signSheet(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = W * 2;
  canvas.height = H * 16;
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  const paint = (): void => {
    const c = canvas.getContext('2d');
    if (!c) return;
    c.fillStyle = '#000';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '800 50px "Overpass Variable", "Overpass", "Arial Narrow", sans-serif';
    WORDS.forEach((word, i) => {
      const x = (i % 2) * W + W / 2;
      const y = Math.floor(i / 2) * H + H / 2 + 4;
      const wide = c.measureText(word).width;
      c.save();
      c.translate(x, y);
      c.scale(Math.min(1.25, (W - 28) / wide), 1);
      c.fillText(word, 0, 0);
      c.restore();
    });
    texture.needsUpdate = true;
  };
  paint();
  // The interface font may still be on its way. Paint again once it is here.
  void document.fonts.load('800 50px "Overpass Variable"').then(paint, () => undefined);
  return texture;
}

/** `uv` runs 0 to 1 over the word, bottom left to top right. `ddx` and `ddy` are its screen derivatives. */
export const SIGNS_GLSL = /* glsl */ `
uniform sampler2D uSigns;
float word(int index, vec2 uv, vec2 dx, vec2 dy) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  vec2 size = vec2(0.5, 1.0 / 16.0);
  vec2 at = vec2(float(index % 2) * 0.5, 1.0 - float(index / 2 + 1) / 16.0);
  return textureGrad(uSigns, at + clamp(uv, 0.01, 0.99) * size, dx * size, dy * size).r;
}
`;
