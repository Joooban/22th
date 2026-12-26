/* Renderer, scene, camera, lights and the soft reflections everything picks up. */
import { C } from '../util.js';

export function createStage(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;

  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .3, 160);
  S.fog = new THREE.Fog('#5a3592', 10, 38); S.add(cam);
  S.add(new THREE.HemisphereLight('#cdb9ff', '#33204f', .75));

  const key = new THREE.DirectionalLight('#fff1f6', 2.5); key.position.set(-5, 6.5, 9.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 26 });
  key.shadow.bias = -.0004; key.shadow.normalBias = .022; key.shadow.radius = 4; S.add(key);
  const rim = new THREE.DirectionalLight('#b592ff', 2.4); rim.position.set(3, 4, -7); S.add(rim);
  const fill = new THREE.DirectionalLight('#e6d4ff', .75); fill.position.set(5, 2, 8); S.add(fill);

  /* soft studio reflections, so petals, paper and satin have something to catch */
  const e = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16), col = [], p = g.attributes.position, a = C('#241044'), b = C('#a98be0');
  for (let i = 0; i < p.count; i++) { const t = a.clone().lerp(b, (p.getY(i) / 10 + 1) / 2); col.push(t.r, t.g, t.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  e.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [x, y, z, w, h, k] of [[-6, 5, 4, 4, 6, 5], [6, 3, -4, 3, 6, 3.5], [0, 8, 0, 6, 3, 3]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C('#fff0fb').multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m);
  }
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(e, .035).texture; pm.dispose();

  return { R, S, cam };
}
