/* The story: builds the scene, moves the camera, opens the tulips, gathers the bouquet, runs every frame. */
import { $, N, RM, V, clamp, mix, ss, uT, E } from './util.js';
import { save, keep, reset } from './progress.js';
import { createStage } from './scene/stage.js';
import { createTulips, H, CUT, TL, UP, isTall } from './scene/tulips.js';
import { createWorld } from './scene/world.js';
import { createStars } from './scene/stars.js';
import { createEffects } from './scene/effects.js';
import { createBouquet } from './scene/bouquet.js';
import { createPost } from './scene/post.js';

/* the parts must be built in this order: they share one seeded random stream */
export function run(GIFT, sound, ui) {
  const { wake, note, startSong, hush } = sound;
  const { R, S, cam } = createStage($('c'));
  let PR = Math.min(devicePixelRatio, 1.75); R.setPixelRatio(PR);
  const { T, layout } = createTulips(S);
  const world = createWorld(S);
  const stars = createStars(S, GIFT.SKY_TEXT), sm = stars.sm;
  const state = { phase: 'intro', st: { wrap: 0, sky: 0, dawn: 0 } }, st = state.st;
  const fx = createEffects(S, cam, stars, state);
  const wrap = createBouquet(S);
  const post = createPost(R, S, cam);

  /* ---- tweens, run on scene time ---- */
  let tws = [], time = 0;
  function tw(o, k, to, d, delay = 0, e = E.io, fn) { tws = tws.filter(t => t.o !== o || t.k !== k); tws.push({ o, k, to, d: RM ? .01 : d, at: time + (RM ? 0 : delay), e, fn, from: null }); }

  /* ---- camera: a target point (x, y, z), a distance d and a lift above it ---- */
  let spin = 0, drag = null, vel = 0, px = 0, py = 0, roofTitle = .5;
  const now = { x: 0, y: 0, z: 0, d: 6, lift: 0 }, foc = { k: 0, x: 0, y: 0, z: 0 };
  function view(p) {
    const t = isTall(), f = Math.tan(18 * Math.PI / 180), fit = (w, h) => Math.max(h / 2 / f, w / 2 / f / cam.aspect);
    if (p === 'intro') { const g = T[0].gp; return { x: g.x, y: g.y + H - (t ? .15 : -.12), z: g.z, d: fit(1.9, 3.5), lift: .4 }; }
    if (p === 'garden') return t ? { x: 0, y: 1.15, z: -2, d: fit(4.3, 8.4), lift: 1.5 } : { x: 0, y: 1.0, z: -1, d: fit(9.4, 6), lift: 1.2 };
    return t ? { x: 0, y: 2.0, z: 0, d: fit(4.5, 7.6), lift: .95 } : { x: 0, y: 2.62, z: 0, d: fit(4.5, 8), lift: .7 };
  }
  function go(p, d = 2.4, delay = 0) { const v = view(p); for (const k in v) tw(now, k, v[k], d, delay); }
  function size() {
    const w = innerWidth, h = innerHeight; R.setPixelRatio(PR); R.setSize(w, h, false);
    post.resize(Math.round(w * PR), Math.round(h * PR));
    cam.aspect = w / h; cam.updateProjectionMatrix(); layout(isTall());
    const hh = Math.tan(18 * Math.PI / 180) * 40; sm.uniforms.uV.value.set(hh * cam.aspect, hh); sm.uniforms.uP.value = fx.fm.uniforms.uP.value = R.getPixelRatio();
    /* the title's lower edge on screen, so nothing moving drifts over it */
    roofTitle = 1 - 2 * ($('top').getBoundingClientRect().bottom + 12) / h;
    tws = tws.filter(t => t.o !== now); Object.assign(now, view(state.phase));
  }

  /* ---- the story ---- */
  let count = 0, cardT = 0;
  const tmp = V(0, 0, 0);
  const nextLabel = () => count < N ? `Open the next one (${count} of ${N})` : 'Gather the bouquet';
  function bloom(t) {
    if (!t || t.done || count >= N || state.phase === 'bouquet') return;
    wake(); t.done = true; const n = count++; save.open.push(t.i); keep(); fx.wish(t, n);
    tw(t, 'open', .68, 2.2, 0, E.back);
    const nn = n % 14 < 8 ? n % 14 : 14 - n % 14; note(nn); note(nn + 2, .12, .08);
    tw(st, 'dawn', .6 * (n + 1) / N, 2.5, .2, E.out); fx.burst(t.head.getWorldPosition(V(0, 0, 0)).add(V(0, .4, 0)), 6, .9);
    if (n === 0) { state.phase = 'garden'; go('garden', 2.8, .5); T.forEach((q, i) => i && tw(q, 'rise', 1, 1.6, 1 + i * .07, E.out)); $('top').classList.add('off'); }
    $('card').classList.add('off'); clearTimeout(cardT);
    cardT = setTimeout(() => { ui.fillCard(n); if (state.phase !== 'bouquet') $('card').classList.remove('off'); }, n ? 260 : 1100);
    /* lean the camera a little toward each new flower */
    if (n && !RM) { t.head.getWorldPosition(tmp); foc.x = tmp.x; foc.y = tmp.y; tw(foc, 'k', 1, .9, 0, E.io, () => tw(foc, 'k', 0, 1.8, .3)); }
    /* three small celebrations on the way */
    if (n === 7 || n === 14 || n === 21) {
      const big = n === 21;
      for (let q = 0; q < (big ? 12 : n === 14 ? 8 : 5); q++) fx.shoot(.8 + q * .16, 1.3);
      T.forEach((q, i) => q.done && (big || i % 2 === 0) && fx.burst(V(q.gp.x, q.gp.y + H + .3, q.gp.z), big ? 4 : 3, 1.1));
      [0, 2, 4, 7].forEach((m, i) => note(m + (big ? 3 : 0), .5 + i * .13, .1));
    }
    $('next').textContent = nextLabel();
  }
  function gather() {
    if (state.phase === 'bouquet') return;
    wake(); hush(); state.phase = 'bouquet'; clearTimeout(cardT); save.end = true; keep(); setTimeout(startSong, RM ? 100 : 1800);
    for (let q = 0; q < 12; q++) fx.shoot(.3 + q * .2, 1.4);
    $('card').classList.add('off'); $('next').hidden = $('skip').hidden = true;
    T.forEach((t, i) => { t.done = true; tw(t, 'open', .3 + .3 * ((i * 7) % 5) / 4, 1.6, .2 + i * .04, E.back); t.rise = Math.max(t.rise, .001); tw(t, 'rise', 1, .8, 0, E.out); tw(t, 'b', 1, 2.2, .7 + i * .065); });
    count = N; go('bouquet', 3.4, .6);
    tw(st, 'wrap', 1, 1.6, 3.3, E.back, () => { fx.burst(V(0, 3.2, 0), 80, 1.9); ui.endUI(); });
    tw(st, 'sky', 1, 6, 3.6); tw(st, 'dawn', 1, 6, .5);
  }
  $('next').onclick = () => count < N ? bloom(T.find(t => !t.done)) : gather();
  $('skip').onclick = gather;
  $('again').onclick = () => { reset(); location.reload(); };

  /* ---- touch: tap a bud to open it; in the bouquet, drag to turn it ---- */
  const cv = $('c');
  /* the tulip nearest to a tap. any: also the open ones, for the finished bouquet */
  function pick(x, y, any = false) {
    let best = null, bd = 1e9;
    for (const t of T) {
      if (!any && (t.done || (count === 0 && t.i))) continue;
      t.head.getWorldPosition(tmp); tmp.y += .35; const r = tmp.distanceTo(cam.position); tmp.project(cam);
      const d = Math.hypot((tmp.x + 1) / 2 * innerWidth - x, (1 - tmp.y) / 2 * innerHeight - y), lim = Math.max(30, innerHeight * .95 / r);
      if (d < lim && d < bd) { bd = d; best = t; }
    }
    return best;
  }
  cv.onpointerdown = e => { drag = { x: e.clientX, m: 0 }; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => {
    px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1;
    if (drag) { const d = e.clientX - drag.x; drag.x = e.clientX; drag.m += Math.abs(d); if (state.phase === 'bouquet') { vel = d * .008; spin += vel; } }
  };
  cv.onpointerup = e => {
    if (drag && drag.m < 12) {
      if (state.phase !== 'bouquet') bloom(pick(e.clientX, e.clientY));
      else if (st.wrap >= 1) reread(pick(e.clientX, e.clientY, true));
    }
    drag = null;
  };

  /* in the finished bouquet, a tap brings back that tulip's note. Notes went out in the order
     she opened the tulips; any she never opened get the rest, in order. */
  let shown = -1;
  const noteOf = i => { const o = [...new Set(save.open)]; for (const t of T) if (!o.includes(t.i)) o.push(t.i); return o.indexOf(i); };
  function reread(t) {
    const c = $('card');
    if (!t || t.i === shown) {
      shown = -1; c.classList.add('off'); $('tip').hidden = false;
      setTimeout(() => { if (shown < 0) c.hidden = true; }, 500); // out of the way once it has faded
      return;
    }
    shown = t.i; ui.fillCard(noteOf(t.i)); $('tip').hidden = true;
    c.hidden = false; c.offsetWidth; c.classList.remove('off');
    fx.burst(t.head.getWorldPosition(V(0, 0, 0)).add(V(0, .3, 0)), 3, .5);
  }
  cv.onpointercancel = () => drag = null;

  /* ---- frame ---- */
  const calmTo = { v: 1 }, qI = new THREE.Quaternion(), qS = new THREE.Quaternion();
  let last = 0, lx = 0, ly = 0, slow = .016, frames = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; time += dt; uT.value = RM ? 0 : time;
    for (const t of [...tws]) {
      if (time < t.at) continue; if (t.from === null) t.from = t.o[t.k];
      const x = clamp((time - t.at) / t.d); t.o[t.k] = mix(t.from, t.to, t.e(x));
      if (x === 1) { tws = tws.filter(q => q !== t); t.fn && t.fn(); }
    }
    if (state.phase === 'bouquet' && !drag) { spin += vel; vel *= .95; if (st.wrap >= 1 && !RM) spin += dt * .12; }
    qS.setFromAxisAngle(UP, spin);
    for (const t of T) {
      const k = t.b, s = RM ? 0 : 1 - k * .8;
      t.g.position.lerpVectors(t.gp, tmp.copy(t.bp).applyQuaternion(qS), k); t.g.position.y += Math.sin(k * Math.PI) * 1.1 - (1 - t.rise) * (t.i ? 4.2 : 0);
      t.g.quaternion.copy(qI).slerp(t.bq, k).premultiply(qS); t.g.visible = !t.i || t.rise > 0;
      const gu = Math.max(0, Math.sin(time * .42 - t.gp.x * .22 + t.gp.z * .1)) ** 6;
      t.sw.rotation.set(Math.sin(time * .9 + t.ph) * .018 * s + gu * .02 * s, 0, (Math.sin(time * 1.2 + t.ph * 2) * .026 - gu * (.05 + .014 * Math.sin(time * 5 + t.ph))) * s);
      t.bud.morphTargetInfluences[0] = t.done || RM ? t.open : t.open + .05 + .05 * Math.sin(time * 1.7 + t.ph);
      t.head.scale.setScalar(mix(.78, .7, k) * (1 + .08 * t.open)); t.stem.scale.y = mix(1, (H - CUT) / H, k);
      t.lv.position.y = mix(-t.gp.y - .06, TL + .25, k); t.lv.scale.setScalar(mix(1, .62, k));
      t.glow.material.opacity = t.done ? Math.max(0, .3 * (1 - t.open * 1.5)) : (t.i && !count ? 0 : .13 + .09 * Math.sin(time * 2.4 + t.ph)) * (t.i ? t.rise : 1);
    }
    world.near.visible = T[0].b > .02; world.near.scale.y = Math.max(.01, T[0].b);
    wrap.visible = st.wrap > .001; wrap.scale.setScalar(Math.max(.001, st.wrap)); wrap.rotation.y = spin;
    calmTo.v += ((state.phase === 'intro' ? 1 : 0) - calmTo.v) * .04; sm.uniforms.uK.value = calmTo.v; sm.uniforms.uM.value = st.sky;
    /* nothing moving above the title while it shows, or above the star words once they form */
    const roof = state.phase === 'intro' ? roofTitle : st.sky > 0 ? Math.min(mix(1.2, stars.wordsBottom(), ss(0, .3, st.sky)), 1.2) : 1.2;
    fx.update(dt, time, roof);
    world.update(cam, st.dawn, (1 - ss(.45, 1, st.dawn)) * (.85 - .5 * calmTo.v), time);
    lx += (px - lx) * .05; ly += (py - ly) * .05; const q = RM ? 0 : 1;
    const fk = foc.k * .13, cx = mix(now.x, foc.x, fk), cy = mix(now.y, foc.y, fk);
    cam.position.set(cx + lx * .35 * q, cy + now.lift - ly * .15 * q, now.z + now.d * (1 - foc.k * .07)); cam.lookAt(cx, cy, now.z); cam.updateMatrixWorld();
    if (!ui.letterCovers()) post.paint();
    /* slow device: lower the resolution, never the scene */
    slow = mix(slow, dt, .04);
    if (++frames > 90 && slow > .03 && PR > 1) { PR = Math.max(1, PR * .78); frames = 0; slow = .016; const k = { ...now }, tt = tws; size(); Object.assign(now, k); tws = tt; }
  }

  /* ---- pick up where she left off ---- */
  if (save.end) {
    state.phase = 'bouquet'; count = N;
    T.forEach((t, i) => { t.done = true; t.open = .3 + .3 * ((i * 7) % 5) / 4; t.rise = t.b = 1; });
    st.wrap = st.sky = st.dawn = 1; $('top').classList.add('off'); ui.endUI();
    addEventListener('pointerdown', () => { wake(); startSong(); }, { once: true });
  } else if (save.open.length) {
    state.phase = 'garden';
    for (const i of new Set(save.open)) { T[i].done = true; T[i].open = .68; count++; }
    T.forEach(t => t.rise = 1); sm.uniforms.uN.value = count; st.dawn = .6 * count / N; $('top').classList.add('off');
    ui.fillCard(count - 1); $('card').classList.remove('off'); $('next').textContent = nextLabel();
  }
  addEventListener('resize', size); size(); requestAnimationFrame(frame);
}
