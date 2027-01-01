// node --test tests/   (XRAY=path/to/xray also checks every config with the real core and sends traffic through it)
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { generateKeyPairSync } from 'node:crypto'; import { execFileSync, spawn } from 'node:child_process'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import http from 'node:http'; import net from 'node:net';
const C = createRequire(import.meta.url)('../ui/core.js'), XRAY = process.env.XRAY;
const ID = 'b831381d-6324-4d53-ad4f-8cda48b30811', KEY = C.b64(new Uint8Array(32).fill(7));
const link = { reality: `vless://${ID}@example.com:2053?encryption=none&flow=xtls-rprx-vision&type=tcp&security=reality&sni=www.samsung.com&fp=chrome&pbk=${'A'.repeat(43)}&sid=0a1b#One`,
  xhttp: `vless://${ID}@104.16.1.1:2096?encryption=none&type=xhttp&mode=auto&security=tls&sni=a.example.com&fp=chrome&host=a.example.com&path=%2Fabc-x#Two`,
  ws: `vless://${ID}@[2606:4700::1]:2096?encryption=none&type=ws&security=tls&sni=a.example.com&host=a.example.com&path=%2Fabc%3Fed%3D2048#Three`,
  xreality: `vless://${ID}@example.com:2052?encryption=none&type=xhttp&mode=auto&path=%2Fabc&security=reality&sni=www.samsung.com&fp=chrome&pbk=${'A'.repeat(43)}&sid=0a1b#OneB`,
  hy: `hysteria2://${ID}@1.2.3.4:2055/?sni=alirewa.local&insecure=1&pinSHA256=${'AB:'.repeat(31)}AB#Four`, hyobfs: 'hy2://pw@1.2.3.4:443?obfs=salamander&obfs-password=x#h',
  ss: `ss://${encodeURIComponent('2022-blake3-aes-128-gcm')}:${encodeURIComponent('AAAAAAAAAAAAAAAAAAAAAA==:AAAAAAAAAAAAAAAAAAAAAA==')}@1.2.3.4:2054#Five`, ssOld: `ss://${btoa('aes-256-gcm:pa:ss')}@1.2.3.4:8388#Six`,
  trojan: 'trojan://pw@example.com:443?type=grpc&serviceName=g#Seven', vmess: 'vmess://' + btoa(JSON.stringify({ v: 2, ps: 'Eight', add: 'example.com', port: '443', id: ID, net: 'ws', path: '/p', host: 'h.com', tls: 'tls' })),
  socks: 'socks://user:pw@1.2.3.4:1080#Nine', http: 'http://1.2.3.4:8080#Ten', wg: `wg://${encodeURIComponent(KEY)}@1.2.3.4:51820?publickey=${encodeURIComponent(KEY)}&address=10.0.0.2/32&reserved=1,2,3#Eleven` };
const ports = { proxy: 21808, metrics: 21809, moz: 21810 };

test('codes and page addresses', () => {
  const code = 'AL1.' + C.b64(new TextEncoder().encode('ir.example.com:2096=1.2.3.4,de.example.com:2096/Abc_123-45')).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  for (const t of [code, `alirewa://${code}`, ` text ${code} `]) assert.deepEqual(C.readCode(t), { token: 'Abc_123-45', hosts: [{ host: 'ir.example.com:2096', ip: '1.2.3.4' }, { host: 'de.example.com:2096', ip: '' }] });
  assert.deepEqual(C.readCode('https://ir.example.com:2096/u/Abc_123-45/sub'), { token: 'Abc_123-45', hosts: [{ host: 'ir.example.com:2096', ip: '' }] });
  for (const t of ['', 'AL1.xx', 'hello', 'http://x/u/abcdefgh']) assert.equal(C.readCode(t), null);
});
test('the panel is asked everywhere at once', async () => {
  const data = { v: 1, servers: [] }, plan = { token: 't', hosts: [{ host: 'a', ip: '1.1.1.1' }, { host: 'b', ip: '' }] };
  const native = map => ({ http: async r => { const x = map[new URL(r.url).host + (r.ip || '')]; if (!x) throw new Error('down'); return x; } });
  assert.deepEqual(await C.askPanel(native({ 'a1.1.1.1': { status: 200, body: JSON.stringify(data) } }), plan), data);
  await assert.rejects(C.askPanel(native({}), plan), { code: 'offline' });
  await assert.rejects(C.askPanel(native({ b: { status: 404, body: '' } }), plan), { code: 'unknown' });
  await assert.rejects(C.askPanel(native({ b: { status: 200, body: '<html>' } }), plan), { code: 'notpanel' });
});
test('links', () => {
  for (const [k, t] of Object.entries(link)) { const c = C.parseLink(t); assert.ok(c?.outbound, k); assert.ok(C.addressOf(c.outbound), k); assert.equal(C.addressOf(C.withAddress(c.outbound, '9.9.9.9')), '9.9.9.9', k); }
  assert.equal(C.parseLink(link.ssOld).outbound.settings.password, 'pa:ss');
  assert.equal(C.parseLink(link.ws).outbound.streamSettings.wsSettings.path, '/abc?ed=2048');
  assert.equal(C.webHost(C.parseLink(link.ws).outbound), 'a.example.com');
  for (const t of ['https://example.com/list', 'hello', 'vless://', 'ss://x', 'ss://YQ@1.2.3.4:1?plugin=v2ray']) assert.equal(C.parseLink(t), null, t);
  assert.equal(C.parseMany(btoa(link.reality + '\n' + link.ws)).length, 2);
  assert.equal(C.parseMany(`[Interface]\nPrivateKey = ${KEY}\nAddress = 10.0.0.2/32\n[Peer]\nPublicKey = ${KEY}\nEndpoint = 1.2.3.4:51820`).length, 1);
  assert.equal(C.parseMany(JSON.stringify({ outbounds: [{ protocol: 'freedom' }, { tag: 'x', protocol: 'socks', settings: { address: '1.1.1.1', port: 1 } }] })).length, 1);
});
test('keys', () => { // the same answer as OpenSSL
  const k = generateKeyPairSync('x25519'), raw = (key, type) => new Uint8Array(key.export({ type, format: 'der' }).subarray(-32));
  assert.deepEqual(C.x25519(raw(k.privateKey, 'pkcs8')), raw(k.publicKey, 'spki'));
});
test('numbers', () => {
  assert.equal(C.newer('v0.2.0', '0.1.9'), true); assert.equal(C.newer('0.1.0', '0.1.0'), false);
  assert.deepEqual(C.planLeft({ quota: 100, used: 25, expires: 86400 * 3, time: 86400, wait: 0 }), { data: 75, part: 0.25, days: 2 });
  const v = C.readVars(JSON.stringify({ stats: { outbound: { 'way-0': { uplink: 1, downlink: 2 }, 'way-1': { uplink: 3, downlink: 4 }, direct: { uplink: 5 } } }, observatory: { 'way-0': { alive: false }, 'way-1': { alive: true, delay: 80 } } }));
  assert.deepEqual([v.up, v.down, v.direct, v.best, v.ways[0]], [4, 6, 5, 1, -1]);
  assert.ok(C.cloudflareIps(50).every(ip => /^\d+\.\d+\.\d+\.\d+$/.test(ip)));
});

const pem = async () => { const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); return { key: C.b64(new Uint8Array(await crypto.subtle.exportKey('pkcs8', k.privateKey))), peer: C.b64(new Uint8Array(await crypto.subtle.exportKey('spki', k.publicKey))) }; };
const dir = mkdtempSync(join(tmpdir(), 'alirewa-'));
const check = (name, config) => { const f = join(dir, name + '.json'); writeFileSync(f, JSON.stringify(config)); try { execFileSync(XRAY, ['run', '-test', '-c', f], { encoding: 'utf8' }); } catch (e) { assert.fail(`${name}: ${e.stdout}${e.stderr}`); } };
test('the core accepts every config', { skip: !XRAY }, async () => {
  const ways = Object.values(link).map(t => C.parseLink(t).outbound), warp = { key: KEY, peer: KEY, v4: '172.16.0.2', v6: '2606:4700:110::2', reserved: [1, 2, 3], masque: { ...await pem(), v4: '172.16.0.2', v6: '2606:4700:110::2' } };
  const all = { iran: true, ads: true, split: true, lan: true, direct: 'example.org 5.6.7.0/24 1.2.3.4', ipv6: true };
  check('plan', C.build({ ways, settings: all, mode: 'proxy', ports, hosts: { 'example.com': ['1.2.3.4'] }, systemDns: ['192.168.1.1'] }));
  check('one', C.build({ ways: ways.slice(0, 1), settings: { iran: false }, mode: 'tun', ports }));
  check('phone', C.build({ ways, settings: {}, mode: 'tun', ports, phone: true, systemDns: ['192.168.1.1'] }));
  check('warp', C.build({ ways: C.warpWays(warp).map(x => x.outbound), settings: {}, mode: 'tun', ports }));
  check('warp-inside', C.build({ ways: C.warpWays(warp, ways.slice(0, 3)).map(x => x.outbound), through: C.warpWays(warp, ways.slice(0, 3)).map(x => x.through), settings: {}, mode: 'proxy', ports }));
  check('mozilla', C.build({ ways: [{ protocol: 'http', settings: { address: '127.0.0.1', port: 21811 } }], carrier: ways[1], moz: true, settings: {}, mode: 'tun', ports }));
  check('probe', C.buildProbe(ways, 21900));
});
const until = async f => { for (let i = 0; i < 60; i++) { try { return await f(); } catch { await new Promise(r => setTimeout(r, 100)); } } return f(); };
test('traffic goes through the fastest living way', { skip: !XRAY }, async t => {
  const site = http.createServer((q, r) => r.end('hello')).listen(0, '127.0.0.1'); await new Promise(r => site.once('listening', r));
  const server = join(dir, 's.json'), client = join(dir, 'c.json');
  writeFileSync(server, JSON.stringify({ log: { loglevel: 'warning' }, inbounds: [{ listen: '127.0.0.1', port: 21820, protocol: 'vless', settings: { clients: [{ id: ID }], decryption: 'none' }, streamSettings: { network: 'ws', wsSettings: { path: '/p' } } }], outbounds: [{ protocol: 'freedom', settings: { redirect: `127.0.0.1:${site.address().port}`, finalRules: [{ action: "allow" }] } }] }));
  const config = C.build({ ways: [C.parseLink(`vless://${ID}@127.0.0.1:21821?type=ws&path=/p`).outbound, C.parseLink(`vless://${ID}@127.0.0.1:21820?type=ws&path=/p`).outbound], settings: { iran: false }, mode: 'proxy', ports });
  config.observatory.probeUrl = 'http://probe.test/'; config.observatory.probeInterval = '1s';
  writeFileSync(client, JSON.stringify(config));
  const run = [server, client].map(f => spawn(XRAY, ['run', '-c', f], { stdio: process.env.LOUD ? 'inherit' : 'ignore' }));
  t.after(() => { run.forEach(p => p.kill()); site.closeAllConnections(); site.close(); });
  const get = () => new Promise((ok, no) => { const q = http.request({ host: '127.0.0.1', port: ports.proxy, path: 'http://site.test/', headers: { Host: 'site.test' }, timeout: 3000 }, r => { let b = ''; r.on('data', d => b += d).on('end', () => b === 'hello' ? ok(b) : no(new Error(r.statusCode))); }).on('error', no); q.end(); });
  assert.equal(await until(get), 'hello');
  const v = await until(async () => { const x = C.readVars(await (await fetch(`http://127.0.0.1:${ports.metrics}/debug/vars`)).text()); if (!x.ways[1]) throw new Error('not measured yet'); return x; });
  assert.equal(v.best, 1); assert.ok(!(v.ways[0] > 0)); assert.ok(v.down > 0);
});

test('a chosen method and route narrow the list, and never to nothing', () => {
  const all = [{ kind: 'reality', via: true }, { kind: 'obfs', via: false }, { kind: 'reality', via: false }];
  assert.equal(C.narrow(all, '', '').length, 3); assert.deepEqual(C.narrow(all, 'reality', 'direct'), [all[2]]); assert.deepEqual(C.narrow(all, '', 'iran'), [all[0]]);
  assert.equal(C.narrow(all, 'obfs', 'iran').length, 3);
});

test('free configs: no doubles, nothing unencrypted, a refused one does not stop its group', async () => {
  const body = [...Array.from({ length: 30 }, (_, i) => link.reality.replace('example.com', `h${i}.example.com`)), link.reality.replace('example.com', 'h1.example.com'), `vless://${ID}@1.2.3.4:80?security=none&type=tcp#x`, link.ss, `ss://${btoa('aes-256-cfb:x')}@5.6.7.8:443#old`].join('\n');
  const native = { http: async ({ url }) => url.includes('raw.') ? { status: 200, body } : { status: 500, body: '' }, resolve: async () => [], free: async ({ n }) => Array.from({ length: n }, (_, i) => 30000 + i),
    probe: async ({ config, ports }) => { const o = JSON.parse(config).outbounds; return o.some(x => C.addressOf(x) === 'h7.example.com') ? ports.map(() => -2) : o.map((_, i) => i % 2 ? -1 : 100 + i); } };
  const all = await C.freeList(native), got = []; assert.equal(all.length, 31); assert.equal(all.filter(x => x.kind === 'Shadowsocks').length, 1);
  const good = await C.freeTest(native, all, { want: 50, size: 16, found: x => got.push(...x) }); assert.equal(good, got.length); assert.ok(good > 10); assert.ok(!got.some(x => x.text.includes('h7.')));
  const few = []; await C.freeTest(native, all.filter(x => !x.text.includes('h7.')), { want: 3, size: 10, found: x => few.push(...x) }); assert.equal(few.length, 5);
});
