// Locks private/ with a password and writes the finished site to docs/.
// Usage: node build.mjs            (asks for the password)
//        node build.mjs --draft    (allows leftover "Sample:" text, for testing)
//        node build.mjs --code     (updates only the page code; keeps the locked content and password)
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { webcrypto as wc } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url)), at = (...p) => path.join(root, ...p);
const draft = process.argv.includes('--draft'), ITER = 600000;
const TYPES = { '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const stop = m => { console.error('\nStopped: ' + m); process.exit(1); };

/* the page itself: everything in docs/ except the locked content */
function copyCode() {
  const page = readFileSync(at('index.html'), 'utf8'), tag = '<script src="private/content.js"></script>\n';
  if (!page.includes(tag)) stop('index.html lost its private/content.js line.');
  for (const f of ['js', 'vendor']) rmSync(at('docs', f), { recursive: true, force: true });
  writeFileSync(at('docs', 'index.html'), page.replace(tag, ''));
  for (const f of ['style.css', 'preview.jpg', 'js', 'vendor']) cpSync(at(f), at('docs', f), { recursive: true });
  writeFileSync(at('docs', '.nojekyll'), '');
}

/* --code: update only the page code, keeping the locked content and its password */
if (process.argv.includes('--code')) {
  if (!existsSync(at('docs', 'vault.bin'))) stop('there is no locked copy yet. Run node build.mjs first.');
  copyCode();
  console.log('\nDone. The page code in docs/ is updated. The locked content and the password did not change.');
  process.exit(0);
}

const box = { window: {} };
try { vm.runInNewContext(readFileSync(at('private', 'content.js'), 'utf8'), box); } catch (e) { stop('private/content.js has a mistake in it: ' + e.message); }
const { HINT = '', ...gift } = JSON.parse(JSON.stringify(box.window.GIFT));

if (gift.NOTES.length !== 22) stop(`there are ${gift.NOTES.length} notes, and it needs 22.`);
const text = JSON.stringify(gift), samples = (text.match(/Sample:/g) || []).length + (text.includes('This is where your letter goes') ? 1 : 0);
if (samples && !draft) stop(`${samples} sample texts are still in private/content.js. Replace them, or add --draft to test anyway.`);

const files = [], bytes = [];
for (const name of new Set([gift.SONG, gift.VOICE, ...Object.values(gift.PHOTOS)])) {
  if (!name) continue;
  if (!existsSync(at('private', name))) { console.warn(`  note: private/${name} is not there, so the page will go without it`); continue; }
  const b = readFileSync(at('private', name));
  const mb = b.length / 1048576, big = /^audio/.test(TYPES[path.extname(name).toLowerCase()]) ? 6 : 1;
  if (mb > big) console.warn(`  note: private/${name} is ${mb.toFixed(1)} MB. Over ${big} MB is slow on a phone: ${big > 1 ? 'export the MP3 at about 128 kbps' : 'resize the photo to about 1200 px wide'}.`);
  files.push({ name, size: b.length, type: TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream' }); bytes.push(b);
}

let pw = process.env.GIFT_PASSWORD;
if (!pw) { const rl = createInterface({ input: process.stdin, output: process.stdout }); pw = await rl.question('Password for her (3 or more words is best): '); rl.close(); }
pw = pw.trim().toLowerCase();
if (pw.length < 10) stop('use at least 10 characters. The locked file is public, so a short password can be guessed.');

const head = Buffer.from(JSON.stringify({ gift, files })), len = Buffer.alloc(4); len.writeUInt32BE(head.length);
const salt = wc.getRandomValues(new Uint8Array(16)), iv = wc.getRandomValues(new Uint8Array(12));
const base = await wc.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await wc.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const locked = Buffer.from(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, Buffer.concat([len, head, ...bytes])));

rmSync(at('docs'), { recursive: true, force: true }); mkdirSync(at('docs'));
copyCode();
writeFileSync(at('docs', 'vault.bin'), Buffer.concat([salt, iv, locked]));
writeFileSync(at('docs', 'vault.json'), JSON.stringify({ iterations: ITER, hint: HINT }));
const mb = locked.length / 1048576;
console.log(`\nDone. docs/ is locked and ready to push (${mb.toFixed(1)} MB, ${files.length} media files).`);
if (mb > 15) console.log('That is heavy for a phone. Try a smaller MP3 or smaller photos.');
