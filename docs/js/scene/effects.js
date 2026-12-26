/* Things that move through the air: shooting stars, the light that climbs from each opened tulip,
   fireflies and loose petals. None of them may cross the title or the star words: each frame the
   story passes a "roof", a screen height (-1 bottom, 1 top) that they fade out below. */
import { V, C, RM, rnd, clamp, mix, ss, uT, build } from '../util.js';
import { COL } from './tulips.js';
import { wishAt } from './stars.js';

export function createEffects(S, cam, stars, state) {
  /* ---- shooting stars and wish streaks: quads drawn straight in screen space ---- */
  const QN = 26, qp = new Float32Array(QN * 12), qa = new Float32Array(QN * 12), qg = new THREE.BufferGeometry(), qi = [], streaks = [];
  for (let i = 0; i < QN; i++) qi.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  qg.setAttribute('position', new THREE.BufferAttribute(qp, 3)); qg.setAttribute('aA', new THREE.BufferAttribute(qa, 3)); qg.setIndex(qi);
  const qm = new THREE.Mesh(qg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aA;varying vec3 v;void main(){v=aA;gl_Position=vec4(position,1.);}',
    fragmentShader: 'varying vec3 v;void main(){float x=clamp(v.x,0.,1.),e=max(0.,1.-v.y*v.y),tip=1.-smoothstep(.93,1.,x);float g=x*x*x*e*e*e*tip+exp(-pow((x-.93)*26.,2.))*e*e*.9;gl_FragColor=vec4(mix(vec3(.62,.42,1.),vec3(1.,.95,1.),x)*1.6,g*v.z);}'
  }));
  qm.frustumCulled = false; S.add(qm);

  function shoot(delay = 0, big = 1) { // stays under the title and the words
    if (RM || streaks.length >= QN) return;
    const { phase, st } = state, roof = phase === 'garden' ? .98 : phase === 'intro' ? .58 : st.sky > 0 ? .34 : .95;
    const dir = rnd() < .5 ? -1 : 1, y = roof - rnd(0, phase === 'garden' ? .2 : .16), k = rnd(.6, 1), o = rnd(0, .9);
    streaks.push({ t: -delay, d: rnd(.8, 1.3), len: .42, w: rnd(1.1, 1.8) * big, z: .9994, f: u => [dir * (-1.05 + o + u * k * 1.1), y - u * .3 * k] });
  }

  /* a light climbs from tulip t to its own star, n. The first one waits for the title to fade. */
  function wish(t, n) {
    if (RM) { stars.sm.uniforms.uN.value = n + 1; return; }
    const a = t.head.getWorldPosition(V(0, 0, 0)).add(V(0, .45, 0)).project(cam), [x, y] = wishAt(n), bx = (a.x + x) / 2 + (x > a.x ? -.22 : .22), by = mix(a.y, y, .45);
    streaks.push({
      t: n ? -.35 : -.9, d: 1.5, len: .3, w: 2.6, z: 0,
      f: u => { const e = u * u * (3 - 2 * u), i = 1 - e; return [i * i * a.x + 2 * i * e * bx + e * e * x, i * i * a.y + 2 * i * e * by + e * e * y]; },
      end: () => { stars.sm.uniforms.uN.value = Math.max(stars.sm.uniforms.uN.value, n + 1); }
    });
  }

  let nextShot = 2.5;
  function flyStreaks(dt, time) {
    if (time > nextShot) { shoot(); nextShot = time + (state.phase === 'bouquet' && state.st.sky > 0 ? rnd(5, 9) : rnd(2.2, 5)); }
    qa.fill(0); qp.fill(0);
    for (let i = streaks.length - 1; i >= 0; i--) { const q = streaks[i]; q.t += dt; if (q.t > q.d * (1 + q.len)) { streaks.splice(i, 1); q.end && q.end(); } }
    streaks.forEach((q, i) => {
      if (q.t < 0 || i >= QN) return;
      const u = q.t / q.d, h = q.f(Math.min(1, u)), l = q.f(clamp(u - q.len)), A_ = cam.aspect, dx = (h[0] - l[0]) * A_, dy = h[1] - l[1], L = Math.hypot(dx, dy) || 1, w = q.w * 2.2 / innerHeight, nx = -dy / L * w / A_, ny = dx / L * w;
      const al = q.end ? 1 : Math.sin(Math.PI * Math.min(1, u / (1 + q.len))) * .95;
      qp.set([l[0] - nx * .3, l[1] - ny * .3, q.z, l[0] + nx * .3, l[1] + ny * .3, q.z, h[0] - nx, h[1] - ny, q.z, h[0] + nx, h[1] + ny, q.z], i * 12);
      qa.set([0, -1, al, 0, 1, al, 1, -1, al, 1, 1, al], i * 12);
    });
    qg.attributes.position.needsUpdate = qg.attributes.aA.needsUpdate = true;
  }

  /* ---- fireflies ---- */
  const FN = 46, fg = new THREE.BufferGeometry(), F = new Float32Array(FN * 3);
  for (let i = 0; i < FN; i++) F.set([rnd(-6, 6), rnd(.3, 4.2), rnd(-7, 2)], i * 3);
  fg.setAttribute('position', new THREE.BufferAttribute(F, 3));
  const fm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, uP: { value: 1 }, uR: { value: 9 } },
    vertexShader: `uniform float uT,uP,uR;varying float a;void main(){vec3 p=position;float s=p.x*7.+p.z*3.;p+=vec3(sin(uT*.5+s),sin(uT*.7+s*2.)*.5,cos(uT*.4+s))*.5;a=.5+.5*sin(uT*1.6+s*5.);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=uP*58./-q.z;gl_Position=projectionMatrix*q;
 a*=1.-smoothstep(uR-.12,uR,gl_Position.y/gl_Position.w);}`,
    fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.72,.92,a*(pow(max(0.,1.-d),3.)*.8+smoothstep(.16,.05,d)));}`
  });
  const flies = new THREE.Points(fg, fm); flies.frustumCulled = false; S.add(flies);

  /* ---- loose petals: the first DR drift on the breeze, the rest are thrown by bursts ---- */
  const PN = 150, DR = 26, M = new THREE.Object3D(), tmp = V(0, 0, 0);
  const pg = (() => {
    const P = [], I = [];
    for (let j = 0; j <= 6; j++) for (let i = 0; i <= 4; i++) { const v = j / 6, s = i / 2 - 1, w = .075 * Math.sin(Math.PI * (v * .86 + .1)) ** .7; P.push(s * w, (v - .5) * .21, .05 * (v - .5) ** 2 * 4 - s * s * .022); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const a = j * 5 + i; I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
    return build(P, I);
  })();
  const pets = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .5, emissive: '#6a4a9c', emissiveIntensity: .4 }), PN), PD = [];
  for (let i = 0; i < PN; i++) { PD.push({ p: V(0, -9, 0), v: V(0, 0, 0), r: rnd(0, 6), w: rnd(1, 3) }); pets.setColorAt(i, C(COL[i % 6][i % 2])); }
  pets.frustumCulled = false; S.add(pets);

  let pi = 0;
  function burst(at, n, k) {
    if (RM) return;
    for (let q = 0; q < n; q++) { const d = PD[DR + pi++ % (PN - DR)], a = rnd(0, 6.283); d.p.copy(at); d.v.set(Math.cos(a) * rnd(.3, 1) * k, rnd(.8, 2) * k, Math.sin(a) * rnd(.3, 1) * k); }
  }

  function movePetals(dt, time, roof) {
    PD.forEach((d, i) => {
      if (i < DR) {
        const L = 16, sp = .55 + d.w * .25, x = ((d.r * 2.6 + time * (sp + .4)) % L + L) % L - L / 2;
        d.p.set(x, 1 + (d.r * 7 % 3.4) + Math.sin(time * .7 + d.r * 3) * .45, -5 + (d.r * 11 % 6)); if (RM) d.p.y = -9;
      } else if (d.p.y > -1) {
        d.v.multiplyScalar(1 - dt * 1.1); d.v.y -= dt * .95; d.p.addScaledVector(d.v, dt); d.p.x += Math.sin(time * d.w + d.r) * dt * .35;
      }
      const sy = tmp.copy(d.p).project(cam).y;
      M.position.copy(d.p); M.rotation.set(time * d.w + d.r, d.r, time * d.w * .7); M.scale.setScalar(Math.max(.001, 1 - ss(roof - .12, roof, sy))); M.updateMatrix(); pets.setMatrixAt(i, M.matrix);
    });
    pets.instanceMatrix.needsUpdate = true;
  }

  return {
    shoot, wish, burst, fm,
    update(dt, time, roof) { fm.uniforms.uR.value = roof; flyStreaks(dt, time); movePetals(dt, time, roof); }
  };
}
