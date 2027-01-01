// Keeps only the lists the app uses, so 10 MB of address lists become a few hundred KB.
// node tools/geo.mjs <folder with geoip.dat and geosite.dat> <output folder>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [from, to] = process.argv.slice(2);
mkdirSync(to, { recursive: true });
for (const [file, keep] of [['geoip.dat', ['IR']], ['geosite.dat', ['CATEGORY-IR', 'CATEGORY-ADS-ALL']]]) {
  const buf = readFileSync(join(from, file)), out = [], found = [];
  const varint = at => { let n = 0, shift = 1, b; do { b = buf[at++]; n += (b & 127) * shift; shift *= 128; } while (b & 128); return [n, at]; };
  for (let at = 0; at < buf.length;) { // both files are a list of entries: 0x0a, length, entry; the entry starts with its name
    if (buf[at] !== 10) throw new Error(`${file}: not a list`);
    const [size, body] = varint(at + 1), [len, name] = varint(body + 1), code = buf.toString('utf8', name, name + len).toUpperCase();
    if (keep.includes(code)) { out.push(buf.subarray(at, body + size)); found.push(code); }
    at = body + size;
  }
  if (found.length !== keep.length) throw new Error(`${file}: found only ${found}`);
  writeFileSync(join(to, file), Buffer.concat(out));
  console.log(file, found.join(' '), Buffer.concat(out).length);
}
