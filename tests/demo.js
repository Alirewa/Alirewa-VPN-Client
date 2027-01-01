'use strict';
// Stands in for the system side while looking at the screens. The address decides: ?phone=1&fresh=1&fail=1
(() => {
  const q = new URLSearchParams(location.search), id = 'b831381d-6324-4d53-ad4f-8cda48b30811', GB = 2 ** 30;
  const vless = (host, name) => `vless://${id}@${host}:2053?encryption=none&flow=xtls-rprx-vision&type=tcp&security=reality&sni=www.example.com&fp=chrome&pbk=${'A'.repeat(43)}&sid=0a1b#${name}`;
  const web = (host, kind) => `vless://${id}@${host}:2096?encryption=none&type=${kind}&security=tls&sni=${host}&host=${host}&path=%2Fabc#${kind}`;
  const plan = { v: 1, name: 'sara', active: q.get('ended') !== '1', used: 6.4 * GB, quota: 20 * GB, expires: Date.now() / 1000 + 86400 * 18, time: Date.now() / 1000, wait: 0, devices: 2, support: '@Alirewa', log: false, ask: [{ host: 'ir.example.com:2096', ip: '192.0.2.1' }],
    servers: [{ id: 'iran', country: 'IR', links: [{ key: 'reality', text: vless('ir.example.com', 'a') }, { key: 'shadowsocks', text: `ss://${btoa('aes-256-gcm:x')}@192.0.2.1:2054#s` }] }, { id: 'main', country: 'DE', links: [{ key: 'reality', text: vless('de.example.com', 'b') }, { key: 'xhttp', text: web('de.example.com', 'xhttp') }, { key: 'xreality', text: vless('de.example.com', 'x').replace('&flow=xtls-rprx-vision&type=tcp', '&type=xhttp&path=%2Fx') }, { key: 'obfs', text: `hysteria2://${id}@192.0.2.2:2056/?sni=alirewa.local&insecure=1&obfs=salamander&obfs-password=x#o` }, { key: 'hysteria', text: `hysteria2://${id}@192.0.2.2:2055/?sni=x.local&pinSHA256=${'ab'.repeat(32)}#h` }] }] };
  const saved = { v: 1, lang: q.get('lang') || 'fa', theme: q.get('theme') || 'dark', source: q.get('source') || 'plan', configs: [{ id: 'c1', name: 'My server', text: vless('a.example.com', 'x'), from: '' }], subs: [],
    plan: { token: 'demo', hosts: [{ host: 'ir.example.com:2096', ip: '192.0.2.1' }], data: plan, at: Date.now() },
    ...(q.get('accounts') && { warp: { key: btoa('a'.repeat(32)), peer: btoa('b'.repeat(32)), v4: '172.16.0.2', v6: '::2', reserved: [1, 2, 3] }, moz: { access: 'x', refresh: 'y', until: Date.now() + 9e6, quota: 50 * GB, left: 31 * GB }, places: [{ code: 'REC', name: 'Recommended', servers: [{ host: 'x', port: 1 }] }, { code: 'DE', name: 'Germany', servers: [{ host: 'x', port: 1 }] }, { code: 'US', name: 'United States', servers: [{ host: 'x', port: 1 }] }] }) };
  let on = 0, count = 0;
  const does = {
    info: () => ({ platform: q.get('phone') ? 'android' : 'windows', version: '0.1.0', core: 'Xray 26.12.31', dns: [], lang: 'fa', admin: false, boot: false }), load: () => q.get('fresh') ? '' : JSON.stringify(saved), save: () => null,
    free: ({ n }) => Array.from({ length: n }, (_, i) => 30001 + i), resolve: () => ['192.0.2.1'], start: () => { if (q.get('fail')) throw Object.assign(new Error('core'), { code: 'core' }); on = Date.now(); }, stop: () => { on = 0; }, status: () => ({ running: !!on, since: on }),
    http: ({ url }) => {
      if (url.includes('/app')) return q.get('offline') ? Promise.reject(new Error('down')) : { status: url.includes('nobody') ? 404 : 200, body: JSON.stringify(plan) };
      if (url.includes('/debug/vars')) { count += 3e6; const up = Date.now() - on > 2500; return { status: 200, body: JSON.stringify({ stats: { outbound: { 'way-0': { uplink: count / 9, downlink: count } } }, observatory: up ? Object.fromEntries([64, 210, 92, 118, 75].map((d, i) => [`way-${i}`, q.get('dead') ? {} : { alive: true, delay: d }])) : {} }) }; }
      if (url.includes('cdn-cgi')) return new Promise(r => setTimeout(r, 200 + Math.random() * 900, Math.random() < 0.3 ? { status: 200, body: 'colo=FRA' } : { status: 500, body: '' }));
      if (url.includes('V2ray-Configs')) return { status: 200, body: Array.from({ length: 300 }, (_, i) => i % 3 ? vless(`f${i}.example.net`, 'f') : `ss://${btoa('aes-256-gcm:x')}@198.51.100.${i % 250}:${2000 + i}#f`).join('\n') };
      return { status: 404, body: '' };
    },
    probe: ({ ports }) => new Promise(r => setTimeout(r, 900, ports.map((_, i) => i === 1 ? -1 : q.get('free') ? (i % 4 ? -1 : 300 + i * 31) : 60 + i * 37))), paste: () => 'https://ir.example.com:2096/u/demo12345/sub', copy: () => null, open: ({ url }) => console.log('open', url), log: () => '2027/01/01 12:00:00 [Warning] core: Xray 26.12.31 started', apps: () => [{ id: 'a', name: 'Telegram' }, { id: 'b', name: 'بله' }], boot: ({ on: x }) => x, signin: () => null, saveFile: () => true, openFile: () => '', elevate: () => null,
  };
  window.__demo = async (method, args) => does[method](args);
})();
