/* Everything outside the 3D scene: note cards, the letter, the open-when notes and the replies. */
import { $, N, RM } from './util.js';
import { save, keep } from './progress.js';

const BUDSVG = '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 50C24 48 22 32 27 20l8 9 5-13 5 13 8-9c5 12 3 28-13 30z" fill="#7d4bd1"/><path d="M40 50v22M40 68c-9 0-13-6-14-13 9 0 14 5 14 13z" stroke="#5f8f66" stroke-width="3" fill="#5f8f66"/></svg>';

export function createUI(GIFT, asset, PREVIEW, sound) {
  const { PHOTOS, NOTES, LATER, REPLIES, LETTER } = GIFT, { wake, note, level, hush } = sound;

  /* the letter, one word at a time */
  let wn = 0;
  for (const line of LETTER) {
    const p = document.createElement('p');
    for (const w of line.split(' ')) { const s = document.createElement('i'); s.textContent = w; s.style.setProperty('--n', wn++); p.append(s, ' '); }
    $('letter').append(p);
  }

  /* note card, with an optional photo and the voice note on the last one */
  function fillCard(n) {
    hush();
    const c = $('card'), pb = $('pic'), u = PHOTOS[n + 1] && asset(PHOTOS[n + 1]);
    c.classList.remove('big'); c.classList.toggle('pic', !!u); pb.hidden = !u; pb.replaceChildren();
    if (u) {
      const im = new Image(); im.alt = '';
      im.onerror = () => { if (PREVIEW) pb.innerHTML = BUDSVG; else { pb.hidden = true; c.classList.remove('pic'); } };
      pb.append(im); im.src = u;
    }
    $('mon').textContent = 'Tulip ' + (n + 1); $('memo').textContent = NOTES[n] || '';
    $('say').hidden = true;
    if (n === N - 1 && GIFT.VOICE) sound.voice.then(a => {
      if ($('mon').textContent !== 'Tulip ' + N) return;
      $('say').hidden = !a && !PREVIEW; $('say').disabled = !a;
      if (!a) $('say').textContent = 'Your voice message goes here';
    });
  }
  $('pic').onclick = () => $('card').classList.toggle('big');

  /* open-when notes and the tulip she can send back */
  function pop(title, text, items, pick) {
    $('popT').textContent = title; $('popP').textContent = text; $('words').hidden = true; $('opts').hidden = false;
    $('opts').replaceChildren(...items.map((x, i) => { const b = document.createElement('button'); b.textContent = x; b.onclick = () => pick(i, b); return b; }));
    if (!$('pop').open) $('pop').showModal();
  }
  $('popX').onclick = () => $('pop').close();
  $('pop').onclick = e => { if (e.target === $('pop')) $('pop').close(); };
  $('late').onclick = () => pop('For later', 'These stay here. Come back on any day you need one.', LATER.map(x => x[0]), i => {
    $('popT').textContent = LATER[i][0]; $('popP').textContent = ''; $('opts').hidden = true; $('words').textContent = LATER[i][1]; $('words').hidden = false;
  });
  $('back').onclick = () => pop('Send a tulip back', 'Pick one to copy it, then paste it in our chat.', REPLIES, async i => {
    const t = '\u{1F337} ' + REPLIES[i];
    try { await navigator.clipboard.writeText(t); $('popP').textContent = 'Copied. Now paste it in our chat.'; }
    catch (e) { $('popP').textContent = 'Copying was blocked. Press and hold this to copy it:'; $('words').textContent = t; $('words').hidden = false; }
  });

  /* the envelope and the letter */
  let seq = 0;
  function openLetter() { const v = $('veil'); v.className = 'off'; v.hidden = false; v.offsetWidth; v.className = ''; level(.28); $('seal').focus({ preventScroll: true }); }
  $('read').onclick = () => { wake(); openLetter(); };
  $('seal').onclick = () => {
    const id = ++seq; $('veil').classList.add('open'); [0, 2, 4, 7].forEach((n, i) => note(n, i * .13));
    setTimeout(() => { if (id === seq) { $('veil').classList.add('gone'); $('sheet').scrollTop = 0; $('sheet').focus({ preventScroll: true }); } }, RM ? 50 : 1300);
  };
  function closeLetter() {
    seq++; level(.7); save.read = true; keep(); $('late').hidden = $('back').hidden = false; $('veil').className = 'off';
    setTimeout(() => { $('veil').hidden = true; $('read').focus({ preventScroll: true }); }, 600);
  }
  $('close').onclick = closeLetter;
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('veil').hidden) closeLetter(); });

  $('skip').hidden = !PREVIEW;

  return {
    fillCard,
    /* the end of the story: the letter button and, once it is read, the extras */
    endUI() { $('next').hidden = $('skip').hidden = true; $('read').hidden = $('again').hidden = false; $('late').hidden = $('back').hidden = !save.read; },
    /* no WebGL: skip the flowers and go straight to the letter */
    noGL() { $('hint').textContent = 'This device could not draw the flowers, but your letter is here.'; $('next').hidden = $('skip').hidden = true; $('read').hidden = false; },
    /* the open letter covers the whole screen, so the scene can rest */
    letterCovers: () => $('veil').classList.contains('gone') && !$('veil').hidden
  };
}
