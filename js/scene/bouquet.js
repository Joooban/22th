/* The bouquet's wrapping: three layers of paper, baby's breath and a satin ribbon. */
import { V, C, rnd, mix, ss, build } from '../util.js';
import { TIE, UP } from './tulips.js';

const tri = x => Math.abs(((x / 6.2832) % 1 + 1) % 1 * 2 - 1) * 2 - 1;

function paper(col, r1, top, dip, ph, pl) {
  const P = [], I = [], nu = 168, nv = 26;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = j / nv, a = i / nu * 6.2832, fr = Math.cos(a), hi = top - dip * (.5 + .5 * fr) ** 1.5 + .13 * Math.cos(a * 5 + ph) + .03 * Math.sin(a * 13 + ph),
      y = mix(-.72, hi, v), up = Math.max(0, y), q = y < 0 ? .15 + .26 * (-y) ** 1.1 : .15 + r1 * (up / top) ** .86,
      f = (.012 + .05 * Math.abs(y)) * pl * tri(a * 13 + ph + Math.sin(a * 3) * .6) + .03 * up * Math.sin(a * 5 + ph), fl = .14 * Math.max(0, v - .8) ** 1.4 * 5;
    P.push(Math.sin(a) * (q + f + fl * .35), y - fl * .05, Math.cos(a) * (q + f + fl * .35));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, d = a + nu + 1; I.push(a, a + 1, d, a + 1, d + 1, d); }
  const m = new THREE.Mesh(build(P, I), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: .72, envMapIntensity: .8, emissive: col, emissiveIntensity: .13 }));
  m.castShadow = m.receiveShadow = true; return m;
}

export function createBouquet(S) {
  const wrap = new THREE.Group(); wrap.position.y = TIE; S.add(wrap);
  wrap.add(paper('#f3eafd', 1.42, 2.02, .45, .4, .7), paper('#d5c0ee', 1.46, 1.86, .62, 1.7, .9), paper('#a78ad2', 1.5, 1.62, .8, 3.1, 1));

  /* baby's breath between the tulips */
  {
    const M = new THREE.Object3D(), n = 30, m = 9;
    const dots = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.027, 1), new THREE.MeshStandardMaterial({ color: '#fffaff', roughness: .8, emissive: '#6b5590', emissiveIntensity: .35 }), n * m);
    const tw = new THREE.InstancedMesh(new THREE.CylinderGeometry(.006, .008, 1, 4), new THREE.MeshStandardMaterial({ color: '#8fae86' }), n * m + n);
    let d = 0, s = 0;
    const rod = (a, b) => { const v = b.clone().sub(a), L = v.length(); M.position.copy(a).addScaledVector(v, .5); M.quaternion.setFromUnitVectors(UP, v.divideScalar(L)); M.scale.set(1, L, 1); M.updateMatrix(); tw.setMatrixAt(s++, M.matrix); };
    for (let i = 0; i < n; i++) {
      const inr = i < 9, a = i * (inr ? .698 : .299) + .12, t = inr ? .44 : .7 + rnd(-.04, .06), L = rnd(2.45, 2.75) + (inr ? .15 : -.1), dir = V(Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)), e = dir.clone().multiplyScalar(L - .2);
      rod(V(0, 0, 0), e);
      for (let q = 0; q < m; q++) { const p = e.clone().addScaledVector(dir, rnd(.1, .3)).add(V(rnd(-.15, .15), rnd(-.1, .12), rnd(-.15, .15))); rod(e, p); M.position.copy(p); M.quaternion.identity(); M.scale.setScalar(rnd(.7, 1.35)); M.updateMatrix(); dots.setMatrixAt(d++, M.matrix); }
    }
    dots.castShadow = true; wrap.add(dots, tw);
  }

  /* satin ribbon: a band, two loops, two tails and a knot */
  const rib = new THREE.MeshPhysicalMaterial({ color: '#7a3fc4', roughness: .34, side: THREE.DoubleSide, sheen: .6, sheenColor: C('#d9b8ff'), sheenRoughness: .4, envMapIntensity: 1.5 });
  function strip(path, wid, n = 44) {
    const P = [], I = [], m = 6;
    for (let i = 0; i <= n; i++) { const t = i / n, p = path(t), [w, tl] = wid(t); for (let j = 0; j <= m; j++) { const s = j / m * 2 - 1; P.push(p[0] + s * w * Math.sin(tl), p[1] + s * w * Math.cos(tl), p[2] + .02 * Math.cos(s * 3 + t * 6)); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.Mesh(build(P, I), rib); g.castShadow = g.receiveShadow = true; return g;
  }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.215, .215, .17, 48, 1, true), rib); band.castShadow = true; wrap.add(band);
  for (const s of [-1, 1]) {
    wrap.add(strip(t => [s * .72 * Math.sin(Math.PI * t) ** .8, .13 * Math.sin(Math.PI * t) + .05 * Math.sin(2 * Math.PI * t), .29 + .15 * Math.sin(2 * Math.PI * t) + .07 * Math.sin(Math.PI * t)], t => [.05 + .14 * Math.sin(Math.PI * t) ** .8, s * .25]));
    wrap.add(strip(t => [s * (.05 + .3 * t + .05 * Math.sin(t * 5)), -.02 - (s > 0 ? 1.02 : .86) * t, .3 + .16 * Math.sin(t * 2.6) + .04 * Math.sin(t * 8)], t => [.045 + .05 * ss(0, .3, t), Math.PI / 2 - s * .3 + .25 * Math.sin(t * 5)]));
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.085, 24, 16), rib); knot.position.z = .31; knot.scale.set(.9, 1.05, .75); knot.castShadow = true; wrap.add(knot);

  return wrap;
}
