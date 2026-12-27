/* Sound: flower notes, night wind, the song and the voice note share one mute. */
import { $ } from './util.js';

const SC = [261.6, 293.7, 329.6, 392, 440];

export function createSound({ SONG, VOICE }, asset) {
  let ac, master, out, music, muted = false, songOn = false, voiceNode = null;
  const buf = {};
  /* asset() gives null for a file that was not in private/ when the site was built */
  const file = u => !u || !asset(u) ? Promise.resolve(null) : fetch(asset(u)).then(q => q.ok && !/html/.test(q.headers.get('content-type') || '') ? q.arrayBuffer() : Promise.reject()).catch(() => null);
  const raw = { song: file(SONG), voice: file(VOICE) };

  function tone(f, t, vol, to, len = 1) {
    for (const [m, v, d] of [[1, 1, 2.4], [2.01, .35, 1.2], [4.02, .12, .5]]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d * len);
      o.connect(g).connect(to); o.start(t); o.stop(t + d * len);
    }
  }
  function note(n, when = 0, vol = .16) { if (!ac || songOn) return; tone(SC[n % 5] * 2 ** Math.floor(n / 5), ac.currentTime + when, vol, out); }

  function wake() {
    if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return; }
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      ac = new AudioContext(); master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
      out = ac.createGain(); music = ac.createGain(); music.gain.value = 0; music.connect(master);
      const dl = ac.createDelay(), fb = ac.createGain(); dl.delayTime.value = .32; fb.gain.value = .35;
      out.connect(master); out.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(master);
      /* night wind */
      const L = ac.sampleRate * 6, b = ac.createBuffer(1, L, ac.sampleRate), d = b.getChannelData(0); let y = 0;
      for (let i = 0; i < L; i++) { y = (y + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = y * 3.2 * Math.min(1, i / 9000, (L - i) / 9000); }
      const w = ac.createBufferSource(), lp = ac.createBiquadFilter(), wg = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
      w.buffer = b; w.loop = true; lp.frequency.value = 420; wg.gain.value = .07; lfo.frequency.value = .09; lg.gain.value = .035;
      lfo.connect(lg).connect(wg.gain); w.connect(lp).connect(wg).connect(master); w.start(); lfo.start();
      for (const k in raw) buf[k] = raw[k].then(a => a ? ac.decodeAudioData(a) : null).catch(() => null);
    } catch (e) { ac = null; }
  }

  const level = (v, sec = 1.5) => { if (ac && songOn) { const t = ac.currentTime; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(v, t, sec / 3); } };

  async function startSong() {
    if (!ac || songOn) return; songOn = true; const b = await buf.song;
    if (b) { const n = ac.createBufferSource(); n.buffer = b; n.loop = true; n.connect(music); n.start(); level($('veil').hidden ? .7 : .28, 4); return; }
    /* stand-in: the birthday tune on a music box, played on repeat */
    const G = 392, A = 440, B = 493.9, c = 523.3, d = 587.3, e = 659.3, f = 698.5, g = 784, q = .6;
    const mel = [[G, .75], [G, .25], [A, 1], [G, 1], [c, 1], [B, 2], [G, .75], [G, .25], [A, 1], [G, 1], [d, 1], [c, 2], [G, .75], [G, .25], [g, 1], [e, 1], [c, 1], [B, 1], [A, 2], [f, .75], [f, .25], [e, 1], [c, 1], [d, 1], [c, 4]];
    const ch = [[131, 196, 330], [196, 247, 294], [196, 247, 349], [131, 196, 330], [131, 196, 330], [175, 220, 262], [196, 262, 330], [131, 196, 262]];
    /* schedule one pass at a time, a few seconds ahead. While the tab is hidden the audio
       clock stops, so nothing piles up and the tune carries on when she comes back. */
    let t = ac.currentTime + .3;
    const pass = () => { const t0 = t + q; for (const [h, l] of mel) { tone(h, t, .17, music, 1.1); t += l * q; } ch.forEach((x, i) => x.forEach((h, j) => tone(h, t0 + (i * 3 + j) * q, .07, music, .9))); };
    pass(); setInterval(() => { if (t < ac.currentTime) t = ac.currentTime + .3; if (t - ac.currentTime < 4) pass(); }, 1000);
    level($('veil').hidden ? .8 : .3, 2);
  }

  function hush() {
    if (voiceNode) { voiceNode.onended = null; try { voiceNode.stop(); } catch (e) {} voiceNode = null; }
    $('say').textContent = 'Play my voice'; level(.7);
  }

  $('say').onclick = async () => {
    wake(); if (voiceNode) return hush();
    const b = ac && await buf.voice; if (!b) return;
    voiceNode = ac.createBufferSource(); voiceNode.buffer = b; voiceNode.connect(master); voiceNode.onended = hush; voiceNode.start();
    level(.12, .6); $('say').textContent = 'Stop';
  };
  $('mute').onclick = () => {
    muted = !muted; wake();
    if (ac) master.gain.setTargetAtTime(muted ? 0 : 1, ac.currentTime, .08);
    $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', muted);
  };
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

  return { wake, note, level, startSong, hush, voice: raw.voice };
}
