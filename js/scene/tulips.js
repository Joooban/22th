/* The 22 tulips: petal shape, stems, leaves, and where each one stands in the garden and in the bouquet. */
import { N, V, C, rnd, clamp, mix, ss, build, glowTex } from '../util.js';

export const H = 4.1, TL = 1.5, CUT = .7, TIE = .95;
export const UP = V(0, 1, 0);
export const COL = [['#8a55cf', '#cfaef2'], ['#c3a0ea', '#f3e8ff'], ['#6a35ad', '#a97fdc'], ['#ab62ba', '#edc4ee'], ['#e6d8f6', '#ffffff'], ['#7d68d2', '#c9c0f7']];
export const isTall = () => innerWidth / innerHeight < 1.05;

/* ---- tulip geometry: six overlapping petals; the bud shape morphs into the open one ---- */
const crv = (k, v) => { const x = clamp(v) * (k.length - 1), i = Math.min(k.length - 2, x | 0), t = x - i, a = k[Math.max(0, i - 1)], b = k[i], c = k[i + 1], d = k[Math.min(k.length - 1, i + 2)]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
const RC = [.035, .225, .33, .362, .325, .215, .03], RO = [.035, .225, .345, .4, .43, .475, .565], YC = [0, .055, .235, .47, .71, .93, 1.1], YO = [0, .055, .235, .47, .69, .88, 1];

/* one point on petal k: v runs base to tip, s runs edge to edge, o is how open (0 bud, 1 open) */
export function petalPt(v, s, k, o) {
  const inner = k % 2, th = k * Math.PI / 3 + (inner ? .08 : 0), w = Math.sin(k * 12.9) * .5 + .5; o *= .86 + .28 * w;
  let r = mix(crv(RC, v), crv(RO, v), o) * (inner ? .9 : 1);
  const hw = (inner ? .42 : .44) * Math.min(1, v * 3 + .12) ** .6 * (1 - v ** 4.5) ** .55, a = th + s * Math.min(hw / Math.max(r, .05), 1.2);
  r += .02 * s * ss(.05, .4, v) * (1 - .6 * ss(.7, 1, v)) - .014 * Math.exp(-((s * 5) ** 2)) * ss(.1, .4, v) + o * .035 * s * s * v * v + o * .011 * Math.sin(s * 5 + v * 8 + k * 2) * v;
  return [Math.sin(a) * r, mix(crv(YC, v), crv(YO, v), o) * (inner ? 1.015 : 1) + (w - .5) * .05 * v - .03 * s * s * v, Math.cos(a) * r];
}

export function flower(col, edge, nu, nv, morph) {
  const P = [], Q = [], K = [], I = [], U = [], c = C(col), ed = C(edge), deep = C(col).multiplyScalar(.62), base = C('#dfe6b4'), t = C(0);
  for (let k = 0; k < 6; k++) {
    const b = P.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const v = j / nv, s = i / nu * 2 - 1;
      P.push(...petalPt(v, s, k, 0)); Q.push(...petalPt(v, s, k, 1)); U.push(i / nu, v);
      const flame = Math.exp(-((s * 2.1) ** 2)) * ss(.08, .35, v) * (1 - ss(.55, .95, v)), fe = .05 * Math.sin(s * 31 + k) + .05 * Math.sin(s * 17 + v * 5);
      t.copy(c).lerp(deep, clamp(flame * .7 + fe)).lerp(ed, clamp(ss(.55, 1, Math.abs(s)) * .55 + ss(.78, 1, v) * .4 + fe)).lerp(base, (1 - ss(.02, .26, v)) * .9);
      if (k % 2) t.multiplyScalar(.9); K.push(t.r, t.g, t.b);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, d = a + nu + 1; I.push(a, a + 1, d, a + 1, d + 1, d); }
  }
  const g = build(P, I, K, U);
  if (morph) { const h = build(Q, I); g.morphAttributes.position = [h.attributes.position]; g.morphAttributes.normal = [h.attributes.normal]; }
  return g;
}

/* a soft velvet sheen at the edges of petals */
export const velvet = m => {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
  float fr=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.4);
  outgoingLight+=diffuseColor.rgb*.07+(diffuseColor.rgb*.7+vec3(.06,.03,.1))*fr*.42;
  #include <opaque_fragment>`);
  };
  return m;
};

/* long folded blades that clasp the stem */
export function leaf(ang, len, bend, wd) {
  const P = [], I = [], K = [], U = [], nu = 6, nv = 22, lo = C('#3f7a55'), hi = C('#8fb58a'), t = C(0);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = j / nv, s = i / nu * 2 - 1, w = wd * Math.sin(Math.PI * (v * .93 + .07) ** .72) ** .85 * (v > .97 ? .4 : 1), fold = (1 - v * .6) * .9,
      out = .035 + bend * v ** 1.9, y = len * (v - .2 * bend * v ** 4), tw = .5 * v * Math.sin(ang * 3), sx = s * w * Math.cos(fold * .75), sz = Math.abs(s) * w * Math.sin(fold * .75) + .012 * Math.sin(v * 9 + s * 2) * v;
    const x = sx * Math.cos(tw), z = out - sz * -1 * .6 - .02 + sx * Math.sin(tw);
    P.push(Math.cos(ang) * x + Math.sin(ang) * z, y, -Math.sin(ang) * x + Math.cos(ang) * z);
    t.copy(lo).lerp(hi, clamp(.25 * v + .35 * Math.abs(s) ** 3 + .4 * Math.exp(-((s * 9) ** 2)))); K.push(t.r, t.g, t.b); U.push(i / nu, v);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, d = a + nu + 1; I.push(a, a + 1, d, a + 1, d + 1, d); }
  return build(P, I, K, U);
}

export function createTulips(S) {
  /* fine lengthwise veins */
  const vein = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd(.03, .16)})`; x.fillRect(rnd(0, 256), rnd(-30, 50), rnd(.6, 2.4), rnd(20, 80)); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  })();
  const petalMat = velvet(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .52, bumpMap: vein, bumpScale: .32, envMapIntensity: .75 }));
  const green = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide, envMapIntensity: .6, bumpMap: vein, bumpScale: .35 });

  /* stem hangs down from the flower so it can be trimmed for the bouquet */
  const stems = [0, 1, 2, 3].map(q => {
    const a = q * 1.7, b = .05 + .02 * q, cv = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, -.35, 0), V(Math.sin(a) * b, -1.3, Math.cos(a) * b), V(-Math.sin(a) * b * .5, -2.5, 0), V(0, -H, 0)]);
    const g = new THREE.TubeGeometry(cv, 26, .037, 9, false), p = g.attributes.position, K = [], lo = C('#4f8a52'), hi = C('#a9bf83'), t = C(0);
    for (let i = 0; i < p.count; i++) { t.copy(hi).lerp(lo, ss(0, 1.1, -p.getY(i))); K.push(t.r, t.g, t.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
  });

  /* the heart of the flower: pistil and six dark stamens */
  const hm = c => new THREE.MeshStandardMaterial({ color: c, roughness: .6 });
  const pist = new THREE.CylinderGeometry(.035, .045, .34, 8), anth = new THREE.CapsuleGeometry(.017, .11, 3, 6), pmA = hm('#b9cf8a'), pmB = hm('#2c1238');

  const geos = COL.map(c => flower(c[0], c[1], 14, 24, true)), T = [];
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(), sw = new THREE.Group(), head = new THREE.Group(), bud = new THREE.Mesh(geos[(i * 5 + (i / 6 | 0)) % 6], petalMat), lv = new THREE.Group();
    head.position.y = H - .025; head.rotation.set(rnd(-.1, .1), rnd(0, 6), rnd(-.1, .1)); bud.morphTargetInfluences = [0]; bud.castShadow = bud.receiveShadow = true; head.add(bud);
    const p = new THREE.Mesh(pist, pmA); p.position.y = .2; head.add(p);
    for (let q = 0; q < 6; q++) { const a = q * 1.047, m = new THREE.Mesh(anth, pmB); m.position.set(Math.sin(a) * .1, .27, Math.cos(a) * .1); m.rotation.set(Math.cos(a) * .25, 0, -Math.sin(a) * .25); head.add(m); }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }));
    glow.position.y = H + .4; glow.scale.setScalar(2);
    const stem = new THREE.Mesh(stems[i % 4], green); stem.position.y = H; stem.castShadow = stem.receiveShadow = true;
    const a0 = rnd(0, 6.28);
    for (const [da, l, b, w] of [[0, rnd(1.35, 1.6), rnd(.4, .62), .15], [2.6, rnd(1, 1.25), rnd(.45, .75), .13]]) { const m = new THREE.Mesh(leaf(a0 + da, l, b, w), green); m.castShadow = m.receiveShadow = true; lv.add(m); }
    sw.add(stem, lv, head, glow); g.add(sw); S.add(g);
    T.push({ i, g, sw, head, bud, stem, lv, glow, open: 0, rise: 0, b: 0, done: false, ph: rnd(0, 6), gp: V(0, 0, 0), bp: V(0, 0, 0), bq: new THREE.Quaternion() });
  }

  /* bouquet positions: stems cross at the ribbon and the heads form a dome */
  T.forEach((t, i) => {
    let a = 0, tilt = 0;
    if (i > 0 && i < 8) { a = (i - 1) / 7 * 6.283 + .25; tilt = .3; } else if (i > 7) { a = (i - 8) / 14 * 6.283; tilt = .6 + (i % 2 ? .05 : -.04); }
    const d = V(Math.sin(a) * Math.sin(tilt), Math.cos(tilt), Math.cos(a) * Math.sin(tilt));
    t.bq.setFromUnitVectors(UP, d); t.bp.copy(d).multiplyScalar(-TL).add(V(0, TIE, 0));
  });

  /* garden rows, front to back. The first tulip to open stands alone at the front. */
  function layout(tall) {
    const rows = tall ? [3, 4, 4, 4, 4, 3] : [7, 8, 7], h = tall ? [1.15, 1.68, 2.2, 2.72, 3.24, 3.74] : [1.45, 2.1, 2.75]; const sp = [];
    rows.forEach((n, r) => {
      const off = tall && n === 4 ? (r % 2 ? -.13 : .13) : 0;
      for (let j = 0; j < n; j++) sp.push(V((j - (n - 1) / 2) * (tall ? 1.04 : 1.22) + off + (((j * 7 + r * 3) % 5) - 2) * .04, h[r] - H + ((j * 3 + r) % 3 - 1) * .08, -r * (tall ? .8 : 1.05) + ((j * 5 + r) % 3 - 1) * .12));
    });
    const first = tall ? 1 : 3, o = [sp[first], ...sp.filter((_, q) => q !== first)];
    T.forEach((t, i) => t.gp.copy(o[i]));
  }

  return { T, layout };
}
