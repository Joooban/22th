/* Small helpers shared by every part. THREE is a global from vendor/three.min.js. */
export const $ = id => document.getElementById(id);
export const N = 22;
export const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const C = h => new THREE.Color(h);

/* One seeded random stream for the whole scene. The order of calls decides where
   every tulip, blade and star lands, so the scene parts are built in a fixed order. */
let seed = 7;
export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/* scene time, shared by every shader that sways or twinkles */
export const uT = { value: 0 };

export function build(pts, idx, col, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* soft round glow, used for the bud halos, the moon halo and the mist */
let glow;
export function glowTex() {
  if (glow) return glow;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,235,255,1)'); g.addColorStop(.25, 'rgba(214,170,255,.42)'); g.addColorStop(.6, 'rgba(170,110,255,.09)'); g.addColorStop(1, 'rgba(150,90,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return glow = new THREE.CanvasTexture(c);
}

/* easings */
export const E = {
  io: x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2,
  out: x => 1 - (1 - x) ** 3,
  back: x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2
};
