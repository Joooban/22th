/* Starts the gift. Working copy: private/content.js has set window.GIFT, so open straight away.
   Online copy: ask for the password, then unlock vault.bin. */
import { $ } from './util.js';
import { createSound } from './sound.js';
import { createUI } from './ui.js';
import { unlock } from './vault.js';

/* GIFT is the content, asset(name) gives a media URL, PREVIEW shows the skip button */
async function start(GIFT, asset, PREVIEW) {
  const sound = createSound(GIFT, asset), ui = createUI(GIFT, asset, PREVIEW, sound);
  try {
    if (!window.THREE) throw new Error('three.js did not load');
    const { run } = await import('./story.js');
    run(GIFT, sound, ui);
  } catch (e) {
    console.error(e); ui.noGL();
  }
}

if (window.GIFT) start(window.GIFT, n => 'private/' + n, true);
else {
  const g = $('gate'), m = $('gateMsg'), b = $('gateGo'), i = $('pw'); g.hidden = false;
  const info = fetch('vault.json').then(q => q.json()), bin = fetch('vault.bin').then(q => q.ok ? q.arrayBuffer() : Promise.reject());
  info.then(v => { $('hintPw').textContent = v.hint ? 'Hint: ' + v.hint : ''; }).catch(() => { m.textContent = 'This page is not ready yet.'; });
  bin.catch(() => {});
  $('gateF').onsubmit = async ev => {
    ev.preventDefault(); b.disabled = true; m.textContent = 'Opening...';
    try {
      const got = await unlock(i.value, await info, await bin);
      if (!got) { m.textContent = 'That is not it. Try again.'; b.disabled = false; i.select(); return; }
      g.remove(); start(got.gift, got.asset, false);
    } catch (x) { m.textContent = 'It could not load. Check the connection and refresh.'; b.disabled = false; }
  };
}
