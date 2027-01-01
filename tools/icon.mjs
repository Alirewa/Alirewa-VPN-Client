// Draws windows/app.ico from ui/icon.svg with a local Chrome: node tools/icon.mjs <chrome>
import { execFileSync } from 'node:child_process'; import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'icon-')), svg = readFileSync('ui/icon.svg', 'utf8'), sizes = [256, 48, 32, 16];
const pngs = sizes.map(n => { const html = join(dir, `${n}.html`), png = join(dir, `${n}.png`); writeFileSync(html, `<body style="margin:0">${svg.replace('<svg ', `<svg width="${n}" height="${n}" style="display:block" `)}`); execFileSync(process.argv[2], ['--headless=new', '--hide-scrollbars', '--default-background-color=00000000', `--window-size=${n},${n}`, `--screenshot=${png}`, html], { stdio: 'ignore' }); return readFileSync(png); });
const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let at = head.length; pngs.forEach((p, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = sizes[i] % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(p.length, o + 8); head.writeUInt32LE(at, o + 12); at += p.length; });
writeFileSync('windows/app.ico', Buffer.concat([head, ...pngs]));
