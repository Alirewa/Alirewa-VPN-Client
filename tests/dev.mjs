// The app's screens in a browser, with made-up answers instead of a real system: node tests/dev.mjs [port]
import http from 'node:http'; import { readFileSync } from 'node:fs'; import { extname, join, normalize } from 'node:path';
const ui = new URL('../ui/', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1').replaceAll('%20', ' '), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
http.createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), file = path === '/' ? 'index.html' : normalize(path).replace(/^[\\/]+/, '');
  try {
    let body = readFileSync(file === 'demo.js' ? new URL('demo.js', import.meta.url) : join(ui, file));
    if (file === 'index.html') body = body.toString().replace('<script src="bridge.js">', '<script src="demo.js"></script>\n<script src="bridge.js">');
    r.writeHead(200, { 'Content-Type': type[extname(file)] || 'text/plain', 'Cache-Control': 'no-store' }).end(body);
  } catch { r.writeHead(404).end(); }
}).listen(+process.argv[2] || 2099, '127.0.0.1');
