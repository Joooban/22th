/* Opens vault.bin, the locked copy that build.mjs writes.
   Layout: 16 bytes salt, 12 bytes IV, then AES-GCM data. Inside: a 4-byte length, a JSON header, then each media file. */
export async function unlock(password, info, data) {
  let clear;
  try {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.trim().toLowerCase()), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: data.slice(0, 16), iterations: info.iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(16, 28) }, key, data.slice(28));
  } catch (e) { return null; } // wrong password

  const n = new DataView(clear).getUint32(0), head = JSON.parse(new TextDecoder().decode(new Uint8Array(clear, 4, n))), url = {};
  let at = 4 + n;
  for (const f of head.files) { url[f.name] = URL.createObjectURL(new Blob([new Uint8Array(clear, at, f.size)], { type: f.type })); at += f.size; }
  return { gift: head.gift, asset: x => url[x] || null };
}
