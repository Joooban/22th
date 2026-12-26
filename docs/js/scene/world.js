/* Sky, hills, ground, grass, the far tulip field, the moon and the mist. */
import { C, rnd, uT, build, glowTex } from '../util.js';
import { COL, flower, leaf, velvet } from './tulips.js';

/* sway an instanced mesh in the wind; k is how far the tips move */
const wind = (m, k) => {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, x) => {
    old && old.call(m, s, x); s.uniforms.uT = uT;
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vec3 wp=instanceMatrix[3].xyz;transformed.x+=${k}*position.y*position.y*(sin(uT*1.3+wp.x*.7+wp.z*.5)+.4*sin(uT*2.9+wp.x*2.)+3.2*pow(max(0.,sin(uT*.42-wp.x*.22+wp.z*.1)),6.));`);
  };
  m.customProgramCacheKey = () => 'w' + k; return m;
};

export function createWorld(S) {
  const DW = { night: ['#0f0620', '#2b1356', '#6a43a8'].map(C), dawn: ['#2c1a5e', '#8d66c6', '#f0b4d6'].map(C) }, sky3 = [C(0), C(0), C(0)];
  const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: sky3[0] }, b: { value: sky3[1] }, c: { value: sky3[2] }, uT, n: { value: 1 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    /* a three-colour gradient with two slow aurora ribbons above the horizon */
    fragmentShader: 'varying vec3 d;uniform vec3 a,b,c;uniform float uT,n;void main(){vec3 e=normalize(d);float y=e.y,x=atan(e.x,-e.z);vec3 k=mix(c,b,smoothstep(-.02,.13,y));k=mix(k,a,smoothstep(.08,.42,y));float w=sin(x*4.+uT*.16)+.5*sin(x*9.-uT*.23);float q=y-.135-.03*w,z=smoothstep(-.035,.02,q)*exp(-max(q,0.)*13.);float ry=.55+.3*sin(x*46.+w*5.+uT*.6)+.15*sin(x*97.-uT*.9);float w2=sin(x*5.-uT*.13+2.),q2=y-.2-.035*w2,z2=smoothstep(-.035,.02,q2)*exp(-max(q2,0.)*16.);k+=n*(vec3(.36,.16,.62)*z*ry+vec3(.5,.14,.42)*z2*.45*(.6+.4*sin(x*60.+uT*.4)));gl_FragColor=vec4(k,1.);}'
  }));
  dome.renderOrder = -10; S.add(dome);

  const hills = [[-52, 3.4, .8, .3], [-44, 2.3, .5, 1.9]].map(([z, h, k, ph]) => {
    const sh = new THREE.Shape(); sh.moveTo(-90, -3);
    for (let x = -90; x <= 90; x += 1.5) sh.lineTo(x, h * (.55 + .3 * Math.sin(x * .07 + ph) + .18 * Math.sin(x * .19 + ph * 3) + .05 * Math.sin(x * .6)));
    sh.lineTo(90, -3);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ fog: false })); m.position.z = z; m.userData.k = k; S.add(m); return m;
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 70), new THREE.MeshStandardMaterial({ color: '#1b1a35', roughness: 1, envMapIntensity: .3 }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = -25; ground.receiveShadow = true; S.add(ground);

  /* grass: one bent blade, instanced thousands of times */
  const M = new THREE.Object3D();
  const blade = (() => {
    const P = [], K = [], I = [], lo = C('#142a35'), hi = C('#6fa08c'), t = C(0);
    for (let j = 0; j <= 4; j++) { const v = j / 4, w = .017 * (1 - v ** 1.6); t.copy(lo).lerp(hi, v ** 1.3); for (const s of [-1, 1]) { P.push(s * w, v * .52, .16 * v * v); K.push(t.r, t.g, t.b); } if (j < 4) { const a = j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = build(P, I, K); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, .9, .44); return g;
  })();
  const gmat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .75, envMapIntensity: .4 });
  gmat.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);'); }; wind(gmat, '.28');
  const GR = innerWidth < 700 ? 9000 : 17000, grass = new THREE.InstancedMesh(blade, gmat, GR), NG = GR / 3 | 0, near = new THREE.InstancedMesh(blade, gmat, NG);
  /* near grass only shows around the bouquet, in front of the camera */
  for (let i = 0; i < NG; i++) { M.position.set(rnd(-6, 6), 0, rnd(3.2, 9)); M.rotation.set(rnd(-.2, .2), rnd(0, 6.28), rnd(-.2, .2)); const q = rnd(.45, 1); M.scale.set(1, q, q); M.updateMatrix(); near.setMatrixAt(i, M.matrix); }
  near.frustumCulled = false; near.visible = false; S.add(near);
  for (let i = 0; i < GR; i++) { const z = 3.6 - rnd() ** .9 * 14; M.position.set(rnd(-1, 1) * (6.5 + Math.max(0, 2 - z) * .55), 0, z); M.rotation.set(rnd(-.2, .2), rnd(0, 6.28), rnd(-.2, .2)); const q = rnd(.45, 1.15); M.scale.set(1, q, q); M.updateMatrix(); grass.setMatrixAt(i, M.matrix); }
  grass.receiveShadow = true; grass.frustumCulled = false; S.add(grass);

  /* the far field: simple tulips, instanced */
  const farLeaf = leaf(0, 1.5, .55, .17);
  COL.slice(0, 5).forEach(c => {
    const g = flower(c[0], c[1], 5, 9, false); g.translate(0, 1.93, 0); const n = 95, st = new THREE.CylinderGeometry(.035, .04, 1.95, 5, 4); st.translate(0, .975, 0);
    const pm = velvet(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .55, envMapIntensity: .7 })), gm = new THREE.MeshStandardMaterial({ color: '#5d8a62', roughness: .7 }), lm = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .6 });
    const ms = [new THREE.InstancedMesh(g, wind(pm, '.011'), n), new THREE.InstancedMesh(st, wind(gm, '.011'), n), new THREE.InstancedMesh(farLeaf, wind(lm, '.011'), n)];
    for (let i = 0; i < n; i++) { const z = -7.2 - rnd() ** 1.25 * 27; M.position.set(rnd(-1, 1) * (6 - z * .62), -.15, z); M.rotation.set(rnd(-.04, .04), rnd(0, 6.28), rnd(-.04, .04)); M.scale.setScalar(rnd(.66, .9)); M.updateMatrix(); ms.forEach(m => m.setMatrixAt(i, M.matrix)); }
    ms.forEach(m => { m.frustumCulled = false; S.add(m); });
  });

  const moonTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.beginPath(); x.arc(128, 128, 125, 0, 7); x.clip();
    const g = x.createRadialGradient(100, 96, 20, 128, 128, 130); g.addColorStop(0, '#fff6ff'); g.addColorStop(.7, '#ecdcfb'); g.addColorStop(1, '#cdb2ec'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 34; i++) { const a = rnd(20, 236), b = rnd(20, 236), q = rnd(8, 42), h = x.createRadialGradient(a, b, 0, a, b, q); h.addColorStop(0, `rgba(150,115,195,${rnd(.08, .26)})`); h.addColorStop(1, 'rgba(150,115,195,0)'); x.fillStyle = h; x.fillRect(0, 0, 256, 256); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const moon = new THREE.Mesh(new THREE.CircleGeometry(4.4, 72), new THREE.MeshBasicMaterial({ map: moonTex, transparent: true, fog: false })); moon.position.set(0, 4, -60); S.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, opacity: .3, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); halo.position.set(0, 4, -61); halo.scale.setScalar(34); S.add(halo);
  const mist = [];
  for (let i = 0; i < 9; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, opacity: .1, depthWrite: false, fog: false })); m.position.set(rnd(-14, 14), rnd(.5, 1.2), rnd(-26, -12)); m.scale.set(rnd(12, 20), rnd(2.4, 4), 1); m.userData.x = m.position.x; mist.push(m); S.add(m); }

  return {
    near,
    /* dawn: 0 is deep night, 1 is first light. aurora fades with dawn and while the title shows */
    update(cam, dawn, aurora, time) {
      for (let i = 0; i < 3; i++) sky3[i].copy(DW.night[i]).lerp(DW.dawn[i], dawn * .85);
      dome.material.uniforms.n.value = aurora;
      S.fog.color.copy(sky3[2]).lerp(sky3[1], .35); dome.position.copy(cam.position);
      hills.forEach(h => h.material.color.copy(sky3[1]).lerp(sky3[2], h.userData.k * .7).multiplyScalar(.8));
      mist.forEach((m, i) => { m.position.x = m.userData.x + Math.sin(time * .06 + i) * 2; m.material.color.copy(sky3[2]); });
      halo.material.opacity = .3 - .12 * dawn;
    }
  };
}
