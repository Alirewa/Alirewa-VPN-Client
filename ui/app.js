'use strict';
const I = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', servers: '<rect x="4" y="5" width="16" height="6" rx="1.5"/><rect x="4" y="13" width="16" height="6" rx="1.5"/><path d="M8 8h.01M8 16h.01"/>',
  accounts: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20a7 7 0 0 1 14 0"/>', user: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20a7 7 0 0 1 14 0"/>', logs: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  back: '<path d="M14 6l-6 6 6 6"/>', cloud: '<path d="M7 18a4 4 0 0 1-.500-8A6 6 0 0 1 18 11a3.500 3.500 0 0 1 0 7z"/>', route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>', cut: '<circle cx="6" cy="7" r="2.500"/><circle cx="6" cy="17" r="2.500"/><path d="M8 8.500L20 17M8 15.500L20 7"/>', file: '<path d="M7 3h7l5 5v13H7zM14 3v5h5"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', gauge: '<path d="M5 18a9 9 0 1 1 14 0M12 14l4-4"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', power: '<path d="M12 4v8"/><path d="M7.5 7a7 7 0 1 0 9 0"/>', phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>', computer: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', paste: '<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 5V3h6v2M10 12h4M10 16h4"/>',
  trash: '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13h10l1-13"/>', refresh: '<path d="M19 12a7 7 0 1 1-2-5"/><path d="M19 4v4h-4"/>', next: '<path d="M10 6l6 6-6 6"/>', yes: '<path d="M5 12.5l4.5 4.5L19 7"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  auto: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>', out: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
};
const icon = (k, more = '') => `<svg class="icon ${more}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const MARK = '<svg class="mark" viewBox="0 0 28 20" aria-hidden="true"><path d="M5 15c5.500 0 3.500-11 9-11s3.500 11 9 11" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="4" cy="15" r="3.500" fill="currentColor"/><circle cx="24" cy="15" r="3.500" fill="currentColor"/></svg>';
const LINE = 'M24 176C74 176 86 156 90 118C95 62 132 30 180 30S265 62 270 118C274 156 286 176 336 176';
const REPO = 'https://github.com/Alirewa/Alirewa-VPN-Client';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Everything kept on this device. Nothing of it is sent anywhere but to the services it belongs to.
let S = { v: 1, lang: 'fa', theme: 'dark', source: 'plan', plan: null, pick: { plan: 'auto', configs: 'auto', free: 'auto' }, free: { at: 0, items: [] }, clean: [], configs: [], subs: [], warp: null, warpVia: true, moz: null, mozIn: false, places: null, place: 'REC', ms: {}, set: {} };
let info = { platform: 'windows', version: '0.0.0' }, tab = 'home', phase = 'off', note = '', since = 0, live = null, speed = { up: 0, down: 0 }, busy = '', found = null, ports = null, running = [], log = null, news = null, tick = 0, turn = 0;
const L = (fa, en) => S.lang === 'fa' ? fa : en;
const set = () => ({ ...Core.SETTINGS, ...(phone() && { mode: 'tun' }), ...S.set });
const phone = () => info.platform === 'android';
const num = (n, digits = 0) => new Intl.NumberFormat(S.lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: digits }).format(n);
const size = b => { const u = S.lang === 'fa' ? ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت', 'ترابایت'] : ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (b >= 1024 && i < 4) { b /= 1024; i++; } return `${num(i > 2 ? Math.floor(b * 100) / 100 : b, [0, 0, 1, 2, 2][i])} ${u[i]}`; };
const clock = s => [s / 3600, s / 60 % 60, s % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':').replace(/\d/g, d => num(+d));
const country = code => { try { return new Intl.DisplayNames([S.lang], { type: 'region' }).of(code); } catch { return code; } };
const where = x => !x.country ? '' : x.via ? L(`${country(x.country)} از راه ایران`, `${country(x.country)} via Iran`) : country(x.country);
const flag = code => /^[A-Z]{2}$/.test(code || '') ? `<img src="flags/${code.toLowerCase()}.svg" width="24" height="24" alt="">` : icon('globe');
const save = () => N.save({ text: JSON.stringify(S) });
let toastTimer;
function toast(text) { const t = $('#toast'); t.textContent = text; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3600); }
const WHY = {
  unknown: () => L('این اشتراک پیدا نشد. شناسه را دوباره از مدیر دریافت کنید.', 'This subscription was not found. Ask for the ID again.'), notpanel: () => L('این آدرس متعلق به پنل Alirewa نیست.', 'This address is not an Alirewa panel.'),
  offline: () => L('پاسخی دریافت نشد. اینترنت را بررسی کنید و دوباره امتحان کنید.', 'No answer. Check your internet and try again.'), ended: () => L('حجم یا زمان اشتراک تمام شده است. به مدیر پیام دهید.', 'The data or time of this plan is used up. Write to your admin.'),
  signin: () => L('ورود موزیلا منقضی شده است. دوباره وارد شوید.', 'The Mozilla sign-in is no longer valid. Sign in again.'), quota: () => L('سهمیهٔ این ماه موزیلا تمام شده است.', 'This month’s Mozilla data is used up.'), mozilla: () => L('موزیلا درخواست را نپذیرفت. این سرویس در بعضی کشورها و حساب‌ها فعال نیست.', 'Mozilla refused. The service is not open for every country and account.'),
  warp: () => L('کلودفلر درخواست را نپذیرفت. چند دقیقهٔ دیگر دوباره امتحان کنید.', 'Cloudflare refused. Try again in a few minutes.'), empty: () => L('هنوز سروری وجود ندارد.', 'There is no server yet.'), denied: () => L('اجازهٔ VPN داده نشد.', 'The VPN permission was not given.'),
  admin: () => L('در این حالت، ویندوز به اجازهٔ مدیر نیاز دارد.', 'Windows has to allow this mode as administrator.'), noplan: () => L('برای عبور از داخل اشتراک، ابتدا اشتراک خود را اضافه کنید.', 'Add your subscription first, to go through it.'), core: () => L('هستهٔ اتصال اجرا نشد. بخش گزارش را ببینید.', 'The core did not start. See Logs.'),
};
const why = e => (WHY[e.code] || (() => L('انجام نشد. دوباره امتحان کنید.', 'That did not work. Try again.')))() + (e.more ? ` (${e.more})` : '');

/* ---------- what can be connected ---------- */

const planAll = () => S.plan?.data ? Core.planServers(S.plan.data).flatMap(s => {
  const site = Core.webHost(s.outbound); // an address behind Cloudflare also works through every clean one that was found
  return [s, ...(site && S.clean.length && !S.plan.hosts.some(h => h.host.split(':')[0] === Core.addressOf(s.outbound) && h.ip) ? S.clean.map((ip, i) => ({ ...s, id: `${s.id}@${i}`, name: `${s.name} ${ip}`, outbound: Core.withAddress(s.outbound, ip) })) : [])];
}) : [];
const configAll = () => S.configs.map(c => ({ ...c, ...(Core.parseMany(c.text)[0] || {}), name: c.name, id: c.id })).filter(c => c.outbound);
const freeAll = () => S.free.items.map((x, i) => ({ ...(Core.parseLink(x.text) || {}), id: x.id, kind: x.kind, name: L(`رایگان ${num(i + 1)}`, `Free ${i + 1}`) })).filter(x => x.outbound);
const list = (src = S.source) => src === 'plan' ? planAll() : src === 'configs' ? configAll() : src === 'free' ? freeAll() : [];
const chosen = src => { const all = list(src), one = all.find(x => x.id === S.pick[src]); return one ? [one] : (src === 'plan' ? Core.narrow(all, set().way, set().road) : all).slice(0, src === 'free' ? 15 : 40); };
const ended = () => S.plan?.data && !S.plan.data.active;
const ready = () => S.source === 'plan' ? !!S.plan && !ended() : ['warp', 'free'].includes(S.source) ? true : S.source === 'mozilla' ? !!S.moz : S.configs.length > 0;
function carrier() { // the one server of the plan that WARP or Mozilla travels in
  const all = chosen('plan');
  if (!all.length || ended()) throw Object.assign(new Error(), { code: 'noplan' });
  return all.slice().sort((a, b) => (S.ms[a.id] > 0 ? S.ms[a.id] : 1e6) - (S.ms[b.id] > 0 ? S.ms[b.id] : 1e6))[0];
}

// Up to three servers of the plan for WARP, each on another path, so one blocked path does not stop all.
function helpers() {
  if (!S.warpVia || !S.plan || ended()) return [];
  const all = planAll().sort((a, b) => (S.ms[a.id] > 0 ? S.ms[a.id] : 1e6) - (S.ms[b.id] > 0 ? S.ms[b.id] : 1e6)), kind = x => x.via + x.outbound.protocol + x.outbound.streamSettings?.network;
  return all.filter((x, i) => all.findIndex(y => kind(y) === kind(x)) === i).slice(0, 3);
}

async function refreshPlan(quiet) {
  if (!S.plan) return;
  try {
    const data = await Core.askPanel(N, S.plan);
    S.plan = { ...S.plan, data, at: Date.now(), hosts: mergeHosts(S.plan.hosts, data.ask) };
    save();
  } catch (e) { if (!quiet) toast(why(e)); if (e.code === 'unknown' && S.plan.data) { S.plan.data.active = false; save(); } }
  draw();
}
const mergeHosts = (old, ask = []) => [...new Map([...old, ...ask].map(h => [h.host, h])).values()];

async function addPlan(text) {
  const code = Core.readCode(text);
  if (!code) {
    const some = Core.parseMany(text);
    if (some.length || /^https?:\/\//.test(text.trim())) { S.source = 'configs'; return addConfigs(text); }
    throw Object.assign(new Error(), { code: 'badcode' });
  }
  const data = await Core.askPanel(N, code);
  S.plan = { ...code, data, at: Date.now(), hosts: mergeHosts(code.hosts, data.ask) };
  S.source = 'plan'; S.pick.plan = 'auto'; S.clean = [];
  save(); draw();
  toast(L(`اشتراک ${data.name} اضافه شد`, `${data.name} was added`));
}
WHY.badcode = () => L('این شناسه درست نیست. باید با AL1 شروع شود.', 'This is not a subscription ID. It starts with AL1.');
WHY.nolinks = () => L('در این متن کانفیگی پیدا نشد.', 'No config was found in this text.');

async function addConfigs(text) {
  text = text.trim();
  const url = /^https?:\/\/\S+$/.test(text) && !Core.parseLink(text) ? text : '';
  let body = text;
  if (url) { const r = await N.http({ url, timeout: 15000, headers: { 'User-Agent': 'AlirewaVPN' } }).catch(() => { throw Object.assign(new Error(), { code: 'offline' }); }); body = r.status === 200 ? r.body : ''; }
  const some = Core.parseMany(body);
  if (!some.length) throw Object.assign(new Error(), { code: 'nolinks' });
  const have = new Set(S.configs.filter(c => !url || c.from !== url).map(c => c.text));
  const fresh = some.filter(c => !have.has(c.text) && have.add(c.text)).map(c => ({ id: crypto.randomUUID(), name: c.name, text: c.text, from: url }));
  S.configs = [...S.configs.filter(c => !url || c.from !== url), ...fresh];
  if (url && !S.subs.includes(url)) S.subs.push(url);
  S.source = 'configs'; save(); draw();
  toast(L(`${num(fresh.length)} کانفیگ اضافه شد`, `${fresh.length} configs added`));
}

// Downloads the free list and keeps the 50 that answer on this very network. Those that worked last time are tried first.
let hunt = null;
async function findFree(want = 50) {
  if (hunt) return hunt.done;
  const mine = hunt = { stop: false, tried: 0, all: 0 }, old = S.free.items.map(x => ({ ...x, outbound: Core.parseLink(x.text)?.outbound })).filter(x => x.outbound);
  mine.done = (async () => {
    draw();
    try {
      const fresh = await Core.freeList(N), have = new Set(old.map(x => x.text)), all = [...old, ...fresh.filter(x => !have.has(x.text))];
      let items = []; mine.all = all.length;
      await Core.freeTest(N, all, { want, size: phone() ? 40 : 80, stopped: () => mine.stop, found: (some, tried) => {
        if (tried) mine.tried = tried;
        if (some.length) {
          items = [...items, ...some].sort((a, b) => a.ms - b.ms).slice(0, 50);
          S.free = { at: Date.now(), items: items.map(({ text, kind }) => ({ id: 'free:' + text, text, kind })) };
          for (const x of some) S.ms['free:' + x.text] = x.ms;
          if (!S.free.items.some(x => x.id === S.pick.free)) S.pick.free = 'auto';
        }
        if (!document.querySelector('#main form')) draw(); // never under somebody's typing
      } });
      const keep = new Set(S.free.items.map(x => x.id)); for (const id of Object.keys(S.ms)) if (id.startsWith('free:') && !keep.has(id)) delete S.ms[id];
      if (!items.length && !mine.stop) throw Object.assign(new Error(), { code: 'nofree' });
      save();
    } finally { hunt = null; draw(); }
  })();
  return mine.done;
}
WHY.nofree = () => L('هیچ کانفیگ رایگانی روی این اینترنت پاسخ نداد. کمی بعد دوباره امتحان کنید.', 'No free config answered on this network. Try again later.');

/* ---------- connect ---------- */

async function connect() {
  if (phase !== 'off') return disconnect();
  const mine = ++turn; // a newer press wins over this one
  phase = 'starting'; note = ''; since = 0; draw();
  try {
    const src = S.source, s = set(), mode = phone() ? 'tun' : s.mode, inside = src === 'mozilla' && S.mozIn;
    if (mode === 'tun' && !phone() && !info.admin) { phase = 'off'; draw(); return ask('elevate'); }
    const free = await N.free({ n: 5 }), hosts = {};
    ports = { proxy: phone() && !s.lan ? free[0] : s.port, metrics: free[1], moz: free[2], shim: free[3] };
    if (src === 'plan' && S.plan && Date.now() - S.plan.at > 60000) await Promise.race([refreshPlan(true), new Promise(r => setTimeout(r, 4000))]);
    if (src === 'plan' && ended()) throw Object.assign(new Error(), { code: 'ended' });
    if (src === 'free') { // old ones die fast, so look again after an hour; a few are enough to start
      if (hunt) hunt.stop = true;
      if (!S.free.items.length || Date.now() - S.free.at > 36e5) { if (hunt) await hunt.done.catch(() => {}); if (mine !== turn) return; await findFree(3).catch(e => { if (!S.free.items.length) throw e; }); }
      if (mine !== turn) return;
    }
    let moz = null, base = inside ? carrier() : null;
    if (src === 'warp') {
      if (!S.warp) { S.warp = await Core.warpRegister(N); save(); }
      running = Core.warpWays(S.warp, helpers());
    }
    else if (src === 'mozilla') {
      S.moz = { ...S.moz, ...await Core.mozFresh(N, S.moz) };
      const pass = await Core.mozPass(N, S.moz); S.moz = { ...S.moz, quota: pass.quota, left: pass.left, reset: pass.reset };
      if (!S.places) S.places = await Core.mozServers(N);
      save();
      const place = S.places.find(x => x.code === S.place) || S.places[0];
      for (const h of ['vpn.mozilla.org', 'oauth.accounts.firefox.com', ...place.servers.map(x => x.host)]) { const ip = inside ? [] : await Core.resolve(N, h); if (ip.length) hosts[h] = ip; }
      moz = { listen: ports.shim, out: ports.moz, servers: place.servers, refresh: S.moz.refresh, access: S.moz.access, until: S.moz.until, client: Core.MOZ.client, scope: Core.MOZ.scope };
      running = [{ name: place.code === 'REC' ? 'Mozilla' : place.name, country: place.code, outbound: { protocol: 'http', settings: { address: '127.0.0.1', port: ports.shim } } }];
    } else running = chosen(src);
    if (!running.length) throw Object.assign(new Error(), { code: 'empty' });
    // Names become addresses now: once the tunnel is up, the core cannot ask for its own server.
    const known = new Map(), seen = {};
    for (const h of S.plan?.hosts || []) if (h.ip) known.set(h.host.split(':')[0], h.ip);
    const fix = async x => { const name = Core.addressOf(x.outbound); if (Core.isIp(name) || !name) return x; seen[name] ||= Core.resolve(N, name).then(a => a.find(ip => !ip.includes(':')) || a[0] || known.get(name)); const ip = await seen[name]; return ip ? { ...x, outbound: Core.withAddress(x.outbound, ip) } : x; };
    [running, base] = [await Promise.all(running.map(fix)), base && await fix(base)];
    const through = (await Promise.all(running.map(x => x.through && fix(x.through)))).map(x => x?.outbound);
    const config = Core.build({ ways: running.map(x => x.outbound), through, carrier: base?.outbound, settings: s, mode, ports, hosts, systemDns: info.dns, moz: !!moz, logFile: info.logFile, phone: phone() });
    if (mine !== turn) return;
    await N.start({ config: JSON.stringify(config), mode, proxy: ports.proxy, metrics: ports.metrics, moz, mtu: s.mtu, ipv6: s.ipv6, apps: s.apps, appsMode: s.appsMode, label: title() });
    if (mine !== turn) return;
    S.last = { source: src, ports, names: running.map(x => ({ through: !!x.through, id: x.id, name: x.name, country: x.country, via: x.via })) }; save();
    since = Date.now(); live = null; speed = { up: 0, down: 0 };
    watch();
    if (src === 'free' && mode !== 'tun' && S.free.items.length < 20) findFree().catch(() => {}); // the rest, for the next time
  } catch (e) { if (mine === turn) { phase = 'off'; note = why(e); draw(); } }
}
async function disconnect() { turn++; if (hunt) hunt.stop = true; clearTimeout(tick); phase = 'off'; live = null; note = ''; draw(); await N.stop().catch(() => {}); if (S.source === 'plan') refreshPlan(true); }

async function watch() {
  if (phase === 'starting' && !since) return; // the core is still opening
  clearTimeout(tick);
  const at = turn, now = await N.status().catch(() => null);
  if (at !== turn) return;
  if (!now?.running) { if (phase !== 'off') { phase = 'off'; note = now?.error ? WHY.core() : ''; live = null; draw(); } return; }
  since = now.since || since;
  try {
    const v = Core.readVars((await N.http({ url: `http://127.0.0.1:${ports.metrics}/debug/vars`, timeout: 2000 })).body), t = Date.now();
    if (live) { const s = Math.max(0.5, (t - live.t) / 1000); speed = { up: Math.max(0, v.up - live.up) / s, down: Math.max(0, v.down - live.down) / s }; }
    live = { ...v, t };
    v.ways.forEach((ms, i) => { if (running[i]?.id) S.ms[running[i].id] = ms; });
    const before = phase, good = v.ways.some(ms => ms > 0);
    phase = good ? 'on' : v.ways.length >= running.length || Date.now() - since > 15000 ? 'bad' : phase === 'on' ? 'on' : 'starting';
    before === phase ? drawLive() : draw();
  } catch { /* the next look will tell */ }
  tick = setTimeout(watch, document.hidden ? 15000 : 1500);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && phase !== 'off') watch(); });

async function measure() {
  const all = list(); if (!all.length || busy) return;
  if (phase !== 'off' && !phone() && set().mode === 'tun') return toast(L('برای تست، ابتدا اتصال را قطع کنید.', 'Disconnect first, then test.'));
  busy = 'measure'; draw();
  for (let i = 0; i < all.length; i += 24) {
    const part = all.slice(i, i + 24), free = await N.free({ n: part.length + 1 });
    const first = free.sort((a, b) => a - b)[0], config = Core.buildProbe(part.map(x => x.outbound), first);
    config.inbounds.forEach((x, k) => { x.port = free[k]; });
    const ms = await N.probe({ config: JSON.stringify(config), ports: part.map((_, k) => free[k]), url: 'https://www.gstatic.com/generate_204', timeout: 8000 }).catch(() => []);
    part.forEach((x, k) => { S.ms[x.id] = ms[k] ?? -1; });
    draw();
  }
  busy = ''; save(); draw();
}
async function scan() {
  const site = list().map(x => Core.webHost(x.outbound)).find(Boolean);
  if (!site || busy) return;
  busy = 'scan'; found = { done: 0, ips: [] }; draw();
  const ips = await Core.scanClean(N, site, { onFound: (a, n) => { found = { done: n, ips: a }; draw(); }, stopped: () => busy !== 'scan' });
  busy = ''; found = { done: 1, ips };
  if (ips.length && S.source === 'plan') { S.clean = ips.map(x => x.ip); save(); }
  if (ips.length && S.source === 'configs') {
    const base = configAll().filter(c => Core.webHost(c.outbound) === site && !c.clean);
    S.configs = [...S.configs.filter(c => !c.clean), ...base.flatMap(c => ips.map(({ ip }) => ({ id: crypto.randomUUID(), name: `${c.name} ${ip}`, text: JSON.stringify(Core.withAddress(c.outbound, ip)), from: '', clean: true })))]; save();
  }
  draw();
}

/* ---------- screens ---------- */

const SOURCES = { plan: () => L('اشتراک من', 'My plan'), warp: () => 'WARP', mozilla: () => 'Mozilla', free: () => L('رایگان', 'Free'), configs: () => L('کانفیگ‌ها', 'Configs') };
const title = () => S.source === 'plan' ? S.plan?.data?.name || '' : SOURCES[S.source]();
const place = () => { const x = phase === 'off' ? chosen(S.source)[0] : running[live?.best || 0]; return S.source === 'mozilla' ? S.place : S.source === 'plan' && (phase !== 'off' || S.pick.plan !== 'auto') ? x?.country : ''; };
const sw = (on, act, label, off = false) => `<button type="button" class="switch" role="switch" aria-checked="${!!on}" data-act="${act}" aria-label="${esc(label)}" ${off ? 'disabled' : ''}></button>`;
const line = (name, about, right) => `<div class="row"><span class="grow"><strong>${name}</strong>${about ? `<span class="small">${about}</span>` : ''}</span>${right}</div>`;
const delay = id => { const ms = S.ms[id]; return busy === 'measure' && ms === undefined ? icon('refresh', 'spin') : ms > 0 ? `<bdi class="pill num ${ms > 600 ? 'pill--slow' : ''}">${ms} ms</bdi>` : ms === -1 ? `<span class="small bad">${L('پاسخ نداد', 'No answer')}</span>` : ''; };
const head = (text, right = '') => `<header class="top"><h1>${text}</h1>${right}</header>`;
const group = (name, body, right = '') => `<section class="group"><div class="group-head"><h2>${name}</h2>${right}</div>${body}</section>`;
const go = (to, pic, name, about = '') => `<button type="button" class="row" data-act="tab" data-tab="${to}">${icon(pic)}<span class="grow"><strong>${name}</strong>${about ? `<span class="small">${about}</span>` : ''}</span>${icon('next', 'turn')}</button>`;
const sub = (text, body) => `<div class="page"><header class="top"><button type="button" class="tool" data-act="back" aria-label="${L('برگشت', 'Back')}">${icon('back', 'turn')}</button><h1>${text}</h1></header>${phase === 'off' ? '' : `<p class="small">${L('تغییرها از اتصال بعدی اعمال می‌شوند.', 'Changes apply from the next connection.')}</p>`}${body}</div>`;

function sayText() {
  if (note) return [L('وصل نشد', 'Not connected'), `<span class="error">${esc(note)}</span>`];
  if (phase === 'starting' && hunt) return [L('جست‌وجوی کانفیگ سالم', 'Looking for a working config'), hunt.all ? L(`${num(hunt.tried)} از ${num(hunt.all)} مورد تست شد`, `${hunt.tried} of ${hunt.all} tried`) : L('در حال دریافت فهرست', 'Loading the list')];
  if (phase === 'starting') return [L('در حال اتصال', 'Connecting'), L('چند ثانیه صبر کنید', 'This takes a few seconds')];
  if (phase === 'bad') return [L('هیچ سروری پاسخ نمی‌دهد', 'No server answers'), L('برنامه دوباره امتحان می‌کند. می‌توانید سرور دیگری را هم انتخاب کنید.', 'It keeps trying. You can also choose another server.')];
  if (phase === 'on') { const ms = live?.ways[live.best]; return [L('متصل', 'Connected'), ms > 0 ? `<bdi class="pill num">${icon('auto')}${ms} ms</bdi>` : '']; }
  return [L('قطع', 'Not connected'), ready() ? L('برای اتصال، دکمه را بزنید', 'Press the button to connect') : L('ابتدا یک اشتراک یا کانفیگ اضافه کنید', 'Add a subscription or a config first')];
}
function tunnel() {
  const [headline, text] = sayText(), at = place();
  return `<section class="tunnel" data-phase="${phase}" id="tunnel">
    <div class="stage"><svg class="route" viewBox="0 0 360 200" aria-hidden="true"><path class="way" d="${LINE}"/><path class="live" d="${LINE}" pathLength="100"/><path class="data" d="${LINE}" pathLength="100"/></svg>
    <span class="end end--you">${icon(phone() ? 'phone' : 'computer')}</span><span class="end end--there">${/^[A-Z]{2}$/.test(at || '') ? `<img src="flags/${at.toLowerCase()}.svg" alt="${esc(country(at))}">` : icon('globe')}</span>
    <button type="button" class="go" data-act="connect" aria-label="${phase === 'off' ? L('اتصال', 'Connect') : L('قطع اتصال', 'Disconnect')}" ${phase === 'off' && !ready() ? 'disabled' : ''}>${icon('power')}</button></div>
    <div class="say" id="say" aria-live="polite"><p class="state">${headline}</p><p class="note">${text}</p></div><p class="speed num" data-speed>${speedText()}</p></section>`;
}
const rate = b => b < 1e6 ? `${Math.round(b / 1024)} KB/s` : `${(b / 2 ** 20).toFixed(1)} MB/s`;
const speedText = () => phase === 'on' ? `<span>${icon('down')}<bdi>${rate(speed.down)}</bdi></span><span>${icon('up')}<bdi>${rate(speed.up)}</bdi></span><bdi>${clock((Date.now() - since) / 1000)}</bdi>` : '';
const trafficText = () => phase === 'on' && live ? `<h2>${L('سرعت فعلی', 'Live traffic')}</h2><p>${icon('down')}<bdi>${rate(speed.down)}</bdi></p><p>${icon('up')}<bdi>${rate(speed.up)}</bdi></p><h2>${L('این اتصال', 'This connection')}</h2><p>${icon('down')}<bdi>${size(live.down)}</bdi></p><p>${icon('up')}<bdi>${size(live.up)}</bdi></p><p>${icon('clock')}<bdi>${clock((Date.now() - since) / 1000)}</bdi></p>` : '';
function drawLive() {
  const side = $('#traffic'); if (side) { side.innerHTML = trafficText(); side.hidden = !side.innerHTML; }
  const t = $('#tunnel'); if (!t) return;
  t.toggleAttribute('data-flow', speed.up + speed.down > 2048); t.querySelector('[data-speed]').innerHTML = speedText();
  const p = $('#say .note'), text = sayText()[1]; if (p.innerHTML !== text) p.innerHTML = text;
}

/* the two cards under the button */
const ring = part => `<svg class="ring ${part < 0.15 ? 'low' : ''}" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="part" cx="22" cy="22" r="19" pathLength="100" stroke-dasharray="${Math.max(part > 0 ? 2 : 0, Math.round(part * 100))} 200"/><text x="22" y="26.500">${num(Math.round(part * 100))}${L('٪', '%')}</text></svg>`;
function serverCard() {
  const all = list(), one = S.source === 'mozilla' ? S.place !== 'REC' && S.places?.find(x => x.code === S.place) : all.find(x => x.id === S.pick[S.source]);
  const now = phase === 'on' && !one ? running[live?.best || 0] : null, show = one || now, code = show?.country || show?.code;
  const name = S.source === 'warp' ? L('نزدیک‌ترین سرور کلودفلر', 'Cloudflare’s nearest') : S.source === 'mozilla' ? (one ? country(one.code) : L('پیشنهاد موزیلا', 'Mozilla’s choice')) : show ? show.country ? where(show) : show.name : L('سریع‌ترین سرور', 'Fastest server');
  const about = S.source === 'warp' ? 'WARP' : S.source === 'mozilla' ? 'Mozilla' : one ? `<bdi>${esc(one.country ? one.name : SOURCES[S.source]())}</bdi>` : `${now?.country ? `${L('خودکار:', 'Automatic:')} <bdi>${esc(now.name)}</bdi>` : L('خودکار', 'Automatic')}`;
  return `<button type="button" class="tile" data-act="tab" data-tab="servers">${/^[A-Z]{2}$/.test(code || '') ? flag(code) : `<span class="disc">${icon(S.source === 'warp' ? 'cloud' : 'auto')}</span>`}<span class="grow"><span class="small ok">${about}</span><strong>${esc(name)}</strong></span>${icon('next', 'turn')}</button>`;
}
function usageCard() {
  const tile = (pic, about, name, more = '') => `<button type="button" class="tile" data-act="tab" data-tab="accounts">${pic}<span class="grow"><span class="small">${about}</span><strong class="num">${name}</strong>${more ? `<span class="small num">${more}</span>` : ''}</span>${icon('next', 'turn')}</button>`, disc = k => `<span class="disc">${icon(k)}</span>`;
  if (S.source === 'warp') return tile(disc('cloud'), L('روش اتصال', 'Connect with'), 'WARP', phase === 'on' && running[live?.best]?.through ? L('از داخل اشتراک شما', 'Inside your plan') : L('رایگان و بدون سقف حجم', 'Free, no data limit'));
  if (S.source === 'mozilla') return S.moz?.quota ? tile(ring(S.moz.left / S.moz.quota), L('حجم باقی‌مانده', 'Data left'), size(S.moz.left), L(`از ${size(S.moz.quota)} این ماه`, `of ${size(S.moz.quota)} this month`)) : tile(disc('user'), L('روش اتصال', 'Connect with'), 'Mozilla');
  if (S.source === 'free') return tile(disc('globe'), L('روش اتصال', 'Connect with'), L('کانفیگ رایگان', 'Free configs'), S.free.items.length ? L(`${num(S.free.items.length)} مورد سالم`, `${S.free.items.length} working`) : L('با اتصال، خودکار پیدا می‌شود', 'Found when you connect'));
  if (S.source === 'configs') return tile(disc('file'), L('روش اتصال', 'Connect with'), SOURCES.configs(), L(`${num(S.configs.length)} کانفیگ`, `${S.configs.length} ${S.configs.length === 1 ? "config" : "configs"}`));
  const d = S.plan.data, left = Core.planLeft(d), days = left.days === null ? L('بدون تاریخ پایان', 'no end date') : L(`${num(left.days)} روز باقی‌مانده`, `${left.days} ${left.days === 1 ? 'day' : 'days'} left`);
  return left.data === null ? tile(disc('user'), L('حجم باقی‌مانده', 'Data left'), L('نامحدود', 'Unlimited'), days) : tile(ring(1 - left.part), L('حجم باقی‌مانده', 'Data left'), size(left.data), L(`از ${size(d.quota)}، ${days}`, `of ${size(d.quota)}, ${days}`));
}
const MODES = { local: [() => L('پراکسی', 'Proxy'), 'link', () => L(`فقط برنامه‌هایی که این آدرس را در آن‌ها وارد می‌کنید: <bdi dir="ltr">127.0.0.1:${set().port}</bdi>`, `Only programs you give this address to: 127.0.0.1:${set().port}`)], proxy: [() => L('پراکسی سیستم', 'System proxy'), 'computer', () => L('مرورگر و بیشتر برنامه‌ها از VPN عبور می‌کنند.', 'The browser and most programs use the VPN.')], tun: [() => 'TUN', 'globe', () => L('کل کامپیوتر: همهٔ برنامه‌ها و بازی‌ها. ویندوز اجازهٔ مدیر می‌خواهد.', 'The whole PC, every program and game. Windows asks for administrator.')] };
const modes = () => `<div class="modes"><div class="tabs" role="group" aria-label="${L('حالت', 'Mode')}">${Object.entries(MODES).map(([k, [name, pic]]) => `<button type="button" data-act="mode" data-key="${k}" aria-pressed="${set().mode === k}" ${phase === 'starting' ? 'disabled' : ''}>${icon(pic)}${name()}</button>`).join('')}</div><p class="small">${MODES[set().mode][2]()}</p></div>`;

/* accounts: what to connect with */
function planCard() {
  if (!S.plan) return addForm();
  const d = S.plan.data, left = Core.planLeft(d), bad = ended();
  return `<section class="card"><div class="top"><h2><bdi>${esc(d.name)}</bdi></h2><button type="button" class="tool" data-act="refresh" aria-label="${L('به‌روزرسانی', 'Refresh')}">${icon('refresh', busy === 'plan' ? 'spin' : '')}</button></div>
    ${bad ? `<p class="error">${WHY.ended()}</p>` : ''}
    ${left.data === null ? '' : `<progress max="1" value="${left.part}" class="${left.part > 0.85 ? 'low' : ''}" aria-label="${L('حجم مصرف‌شده', 'Data used')}"></progress>`}
    <div class="figures num"><div><b>${left.data === null ? L('نامحدود', 'Unlimited') : size(left.data)}</b><span class="small">${L('حجم باقی‌مانده', 'data left')}</span></div>
      <div><b>${left.days === null ? L('نامحدود', 'No end') : `${num(left.days)} ${L('روز', left.days === 1 ? 'day' : 'days')}`}</b><span class="small">${d.wait ? L('از اولین اتصال', 'from the first connection') : L('زمان باقی‌مانده', 'time left')}</span></div>
      <div><b>${size(d.used)}</b><span class="small">${L('مصرف‌شده', 'used')}</span></div></div>
    ${d.log ? `<p class="small">${L('مدیر این اشتراک گزارش اتصال را نگه می‌دارد.', 'The admin keeps a connection log for this plan.')}</p>` : ''}
    <div class="btns">${d.support ? `<button type="button" class="btn btn--quiet" data-act="open" data-url="https://t.me/${esc(d.support.replace(/^@/, ''))}">${L('پشتیبانی', 'Support')} <bdi>${esc(d.support)}</bdi></button>` : ''}<button type="button" class="btn btn--quiet bad" data-act="ask" data-what="plan-off">${L('حذف اشتراک', 'Remove')}</button></div></section>`;
}
const addForm = () => `<form class="card" data-form="plan" novalidate><h2>${L('افزودن اشتراک', 'Add your subscription')}</h2><label class="field"><span>${L('شناسه یا لینک اشتراک', 'Subscription ID or link')}</span>
  <input class="ltr" type="text" name="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="AL1…"></label><p class="error" data-error hidden></p>
  <div class="btns"><button class="btn" type="submit">${L('افزودن', 'Add')}</button><button class="btn btn--quiet" type="button" data-act="paste">${icon('paste')}${L('چسباندن', 'Paste')}</button></div></form>`;
const insideRow = (key, on) => line(L('از داخل اشتراک من', 'Through my plan'), L('برای زمانی که مستقیم وصل نمی‌شود. از حجم اشتراک شما کم می‌شود.', 'For when the direct way is blocked. Uses the data of your plan.'), sw(on, key, L('از داخل اشتراک من', 'Through my plan'), !S.plan || phase !== 'off'));
function warpCard() {
  return `<section class="card"><p class="note">${L('رایگان است و ثبت‌نام نمی‌خواهد. کافی است دکمهٔ اتصال را بزنید.', 'Free, without sign-up. Just press connect.')}</p>
    <p class="small">${L('با اولین اتصال، یک دستگاه بی‌نام نزد کلودفلر ساخته می‌شود و استفاده از آن تابع', 'The first connection makes a nameless device at Cloudflare. Using it follows')} <button type="button" class="link link--in" data-act="open" data-url="https://www.cloudflare.com/application/terms/">${L('شرایط کلودفلر', 'Cloudflare’s terms')}</button>${L(' است.', '.')}</p></section>
  <section class="card list">${line(L('کمک گرفتن از اشتراک من', 'Help from my plan'), S.plan ? L('اگر اینترنت شما WARP را بسته باشد، از داخل سرور خودتان وصل می‌شود. فقط در این حالت از حجم اشتراک کم می‌شود.', 'Where your network blocks WARP, it connects inside your own server. Only then it uses the data of your plan.') : L('پس از افزودن اشتراک، این گزینه فعال می‌شود.', 'Add your subscription to use this.'), sw(S.warpVia, 'warp-in', L('کمک گرفتن از اشتراک من', 'Help from my plan'), !S.plan || phase !== 'off'))}
    ${S.warp ? `<button type="button" class="row" data-act="ask" data-what="warp-off"><span class="grow">${L('ساخت دستگاه تازهٔ WARP', 'Make a new WARP device')}</span>${icon('refresh')}</button>` : ''}</section>`;
}
function mozCard() {
  if (!S.moz) return `<section class="card"><h2>${L('VPN فایرفاکس موزیلا', 'Mozilla’s Firefox VPN')}</h2><p class="note">${L('با حساب رایگان موزیلا کار می‌کند و سهمیهٔ ماهانه دارد. رمز شما فقط در صفحهٔ خود موزیلا وارد می‌شود.', 'Works with a free Mozilla account and has a monthly allowance. Your password is typed only on Mozilla’s own page.')}</p>
    <p class="small">${L('این برنامه رسمی نیست و به موزیلا وابسته نیست.', 'This app is unofficial and not connected to Mozilla.')}</p><div class="btns"><button type="button" class="btn" data-act="moz-in" ${busy ? 'disabled' : ''}>${busy === 'moz' ? icon('refresh', 'spin') : ''}${L('ورود با موزیلا', 'Sign in with Mozilla')}</button></div></section>`;
  const m = S.moz;
  return `<section class="card">${m.quota ? `<progress max="${m.quota}" value="${m.quota - m.left}" aria-label="${L('حجم مصرف‌شده', 'Data used')}"></progress><div class="figures num"><div><b>${size(m.left)}</b><span class="small">${L('مانده از این ماه', 'left this month')}</span></div></div>` : `<p class="note">${L('وارد شده‌اید. بعد از اولین اتصال، حجم باقی‌مانده اینجا نمایش داده می‌شود.', 'Signed in. What is left this month shows after the first connection.')}</p>`}</section>
  <section class="card list">${insideRow('moz-inside', S.mozIn)}<button type="button" class="row" data-act="ask" data-what="moz-off"><span class="grow bad">${L('خروج از موزیلا', 'Sign out of Mozilla')}</span>${icon('out')}</button></section>`;
}
function freeCard() {
  const n = S.free.items.length, ago = Math.round((Date.now() - S.free.at) / 6e4);
  return `<section class="card"><p class="note">${hunt ? hunt.all ? L(`${num(hunt.tried)} از ${num(hunt.all)} مورد تست شد، ${num(n)} مورد سالم است.`, `${hunt.tried} of ${hunt.all} tried, ${n} working.`) : L('در حال دریافت فهرست', 'Loading the list') : n ? L(`${num(n)} کانفیگ سالم، آخرین تست ${ago < 1 ? 'همین حالا' : ago < 60 ? `${num(ago)} دقیقه پیش` : `${num(Math.round(ago / 60))} ساعت پیش`}`, `${n} working, tested ${ago < 1 ? 'just now' : ago < 60 ? `${ago} min ago` : `${Math.round(ago / 60)} h ago`}`) : L('برنامه فهرست عمومی را دریافت می‌کند، آن را روی اینترنت شما تست می‌کند و تا ۵۰ کانفیگ سالم نگه می‌دارد.', 'The app loads a public list, tests it on your own network and keeps up to 50 that work.')}</p>
    ${hunt?.all ? `<progress max="${hunt.all}" value="${hunt.tried}" aria-label="${L('پیشرفت تست', 'Test progress')}"></progress>` : ''}
    <button type="button" class="btn btn--quiet" data-act="${hunt ? 'free-stop' : 'free-find'}">${icon('refresh', hunt ? 'spin' : '')}${hunt ? L('توقف', 'Stop') : n ? L('دریافت و تست دوباره', 'Load and test again') : L('پیدا کردن کانفیگ سالم', 'Find working configs')}</button>
    <p class="small">${L('این سرورها متعلق به افراد ناشناس است. برای بانک و رمزهای مهم، از اشتراک خودتان استفاده کنید.', 'Strangers run these servers. For banking and important passwords, use your own plan.')}</p></section>`;
}
const WAYS = {
  reality: () => L('شبیه باز کردن یک سایت معروف', 'Looks like a visit to a well-known site'), xreality: () => L('همان ظاهر، با درخواست‌های کوتاه', 'The same look, in short requests'),
  xhttp: () => L('درخواست‌های معمولی وب', 'Ordinary web requests'), ws: () => L('از پشت کلودفلر هم رد می‌شود', 'Also passes through Cloudflare'),
  hysteria: () => L('سریع، روی UDP', 'Fast, over UDP'), obfs: () => L('سریع و بدون ظاهر مشخص، روی UDP', 'Fast, without a recognizable shape, over UDP'), shadowsocks: () => L('سبک و ساده', 'Light and simple'),
};
const wayName = () => { const w = planAll().find(x => x.kind === set().way); return w ? `<bdi>${esc(w.name)}</bdi>` : L('خودکار', 'Automatic'); };
const SCREENS = {
  home: () => `<div class="page page--home ${ready() ? '' : 'page--new'}"><header class="top brandbar">${MARK}<strong>Alirewa VPN</strong></header>${news ? `<button type="button" class="tile tile--news" data-act="open" data-url="${esc(news.url)}">${icon('down')}<span class="grow"><strong>${L('نسخهٔ جدید منتشر شده است', 'A new version is out')}</strong><span class="small num"><bdi>${esc(news.name)}</bdi></span></span>${icon('next', 'turn')}</button>` : ''}
    ${tunnel()}${phone() || !ready() ? '' : modes()}
    ${ready() ? `<div class="tiles">${serverCard()}${usageCard()}</div>` : S.source === 'plan' ? planCard() + (S.plan ? '' : `<section class="card list">${go('accounts', 'user', L('روش‌های دیگر', 'Other ways'), L('WARP، موزیلا یا کانفیگ شخصی', 'WARP, Mozilla or your own configs'))}</section>`) : `<section class="card list">${go('accounts', 'user', L('آماده کردن اتصال', 'Set up the connection'), SOURCES[S.source]())}</section>`}</div>`,
  servers() {
    const moz = S.source === 'mozilla', all = list(), auto = S.pick[S.source] === 'auto' || !all.some(x => x.id === S.pick[S.source]), site = all.some(x => Core.webHost(x.outbound));
    const row = (id, on, pic, name, about, right) => `<button type="button" class="row" role="radio" aria-checked="${on}" data-act="pick" data-id="${esc(id)}">${pic}<span class="grow"><strong><bdi>${esc(name)}</bdi></strong>${about ? `<span class="small">${esc(about)}</span>` : ''}</span>${right}<span class="radio"></span></button>`;
    const test = `<button type="button" class="link" data-act="measure" ${busy ? 'disabled' : ''}>${icon(busy === 'measure' ? 'refresh' : 'gauge', busy === 'measure' ? 'spin' : '')}${L('تست پینگ', 'Test delay')}</button>`;
    const open = Object.keys(SOURCES).filter(k => k === S.source || { plan: S.plan, warp: true, mozilla: S.moz, free: true, configs: S.configs.length }[k]), places = [...new Set(all.map(where))];
    return `<div class="page">${head(L('سرورها', 'Servers'))}
      ${open.length > 1 ? `<div class="tabs" role="group" aria-label="${L('روش اتصال', 'Connect with')}">${open.map(k => `<button type="button" data-act="source" data-key="${k}" aria-pressed="${S.source === k}">${SOURCES[k]()}</button>`).join('')}</div>` : ''}
      ${moz && S.moz ? (S.places ? group(L('کشورها', 'Locations'), `<div class="card list" role="radiogroup">${S.places.map(p => row(p.code, S.place === p.code, p.code === 'REC' ? icon('auto') : flag(p.code), p.code === 'REC' ? L('پیشنهاد موزیلا', 'Mozilla’s choice') : country(p.code), '', '')).join('')}</div>`) : `<section class="card"><p class="note">${L('فهرست کشورها هنوز دریافت نشده است.', 'The list of places is not loaded yet.')}</p><button type="button" class="btn" data-act="places">${L('دریافت', 'Load')}</button></section>`)
      : all.length ? group(L('خودکار', 'Automatic'), `<div class="card list" role="radiogroup">${row('auto', auto, icon('auto'), L('سریع‌ترین سرور', 'Fastest server'), L('اگر یکی قطع شد، به سرور بعدی می‌رود', 'Moves to the next one when a server stops'), '')}</div>`)
        + places.map((p, i) => group(esc(p) || SOURCES[S.source](), `<div class="card list" role="radiogroup">${all.filter(x => where(x) === p).map(x => row(x.id, !auto && S.pick[S.source] === x.id, x.country ? flag(x.country) : icon('globe'), x.name, S.source === 'free' ? x.kind : '', delay(x.id))).join('')}</div>`, i ? '' : test)).join('')
      : S.source === 'free' ? freeCard()
      : S.source === 'warp' ? `<section class="card"><p class="note">${L('WARP خودکار نزدیک‌ترین سرور کلودفلر را انتخاب می‌کند.', 'WARP chooses Cloudflare’s nearest server itself.')}</p></section>`
      : `<section class="card list">${go('accounts', 'user', L('هنوز سروری وجود ندارد', 'No server yet'), L('اشتراک یا کانفیگ خود را اضافه کنید', 'Add your subscription or configs'))}</section>`}
      ${site && !moz ? `<section class="card list">${go('set-clean', 'cloud', L('آی‌پی تمیز کلودفلر', 'Clean Cloudflare IPs'), L('برای وقتی که سرورها پاسخ نمی‌دهند', 'For when the servers do not answer'))}</section>` : ''}</div>`;
  },
  accounts() {
    const d = S.plan?.data, left = d && Core.planLeft(d), no = L('اضافه نشده', 'Not added');
    const about = { plan: !d ? no : ended() ? L('تمام شده', 'Used up') : `${left.data === null ? L('حجم نامحدود', 'Unlimited data') : L(`${size(left.data)} باقی‌مانده`, `${size(left.data)} left`)}`, warp: L('رایگان و آماده، بدون ثبت‌نام', 'Free and ready, no sign-up'), mozilla: S.moz ? L('وارد شده‌اید', 'Signed in') : L('با حساب رایگان موزیلا', 'With a free Mozilla account'), free: S.free.items.length ? L(`${num(S.free.items.length)} کانفیگ سالم`, `${S.free.items.length} working configs`) : L('کانفیگ‌های عمومی، تست‌شده روی اینترنت شما', 'Public configs, tested on your network'), configs: S.configs.length ? L(`${num(S.configs.length)} کانفیگ`, `${S.configs.length} ${S.configs.length === 1 ? "config" : "configs"}`) : L('vless، vmess، trojan، wireguard و لینک اشتراک', 'vless, vmess, trojan, wireguard, subscription links') };
    const pic = { plan: 'user', warp: 'cloud', mozilla: 'globe', free: 'auto', configs: 'file' };
    return `<div class="page">${head(L('حساب‌ها', 'Accounts'))}${group(L('روش اتصال', 'Connect with'), `<div class="card list" role="radiogroup">${Object.entries(SOURCES).map(([k, f]) => `<button type="button" class="row" role="radio" aria-checked="${S.source === k}" data-act="source" data-key="${k}">${icon(pic[k])}<span class="grow"><strong>${f()}</strong><span class="small num">${about[k]}</span></span><span class="radio"></span></button>`).join('')}</div>`)}
      ${S.source === 'plan' ? planCard() : S.source === 'warp' ? warpCard() : S.source === 'mozilla' ? mozCard() : S.source === 'free' ? freeCard() : configForm() + (S.configs.length ? `<section class="card list">${S.subs.length ? `<button type="button" class="row" data-act="subs">${icon('refresh', busy === 'subs' ? 'spin' : '')}<span class="grow">${L('به‌روز کردن لینک‌های اشتراک', 'Update the subscription links')}</span></button>` : ''}<button type="button" class="row" data-act="ask" data-what="config-one">${icon('trash')}<span class="grow">${L('حذف کانفیگ انتخاب‌شده', 'Delete the chosen config')}</span></button><button type="button" class="row" data-act="ask" data-what="config-all">${icon('trash')}<span class="grow bad">${L('حذف همه', 'Delete all')}</span></button></section>` : '')}</div>`;
  },
  settings: () => `<div class="page">${head(L('تنظیمات', 'Settings'))}
    ${group(L('عمومی', 'General'), `<div class="card list">${go('set-general', 'settings', L('عمومی', 'General'), L('زبان، تم، اتصال خودکار', 'Language, theme, connect on start'))}${go('set-backup', 'copy', L('پشتیبان‌گیری', 'Backup'))}</div>`)}
    ${group(L('شبکه', 'Network'), `<div class="card list">${go('set-connection', 'globe', L('اتصال', 'Connection'), phone() ? L('روش اتصال، MTU', 'Method, MTU') : L('روش اتصال، حالت، پورت پراکسی', 'Method, mode, proxy port'))}${go('set-routing', 'route', L('مسیریابی (Routing)', 'Routing'), L('سایت‌های ایرانی، تبلیغات، برنامه‌ها', 'Iranian sites, ads, apps').replace(phone() ? /$^/ : /، برنامه‌ها|, apps/, ''))}${go('set-dns', 'servers', 'DNS')}</div>`)}
    ${group(L('اگر وصل نمی‌شود', 'If it does not connect'), `<div class="card list">${go('set-ways', 'auto', L('روش اتصال', 'Connection method'), wayName())}${go('set-fragment', 'cut', L('فرگمنت (Fragment)', 'Fragment'))}${go('set-clean', 'cloud', L('آی‌پی تمیز کلودفلر', 'Clean Cloudflare IPs'))}${go('logs', 'logs', L('گزارش اتصال', 'Logs'))}</div>`)}
    <section class="card list">${go('about', 'info', L('دربارهٔ برنامه', 'About'), `<bdi class="num">${esc(info.version)}</bdi>`)}</section></div>`,
  'set-general': () => sub(L('عمومی', 'General'), `<section class="card list">${line(L('زبان', 'Language'), '', `<select data-act-change="lang" aria-label="${L('زبان', 'Language')}"><option value="fa" ${S.lang === 'fa' ? 'selected' : ''}>فارسی</option><option value="en" ${S.lang === 'en' ? 'selected' : ''}>English</option></select>`)}${line(L('تم روشن', 'Light theme'), '', sw(S.theme === 'light', 'theme', L('تم روشن', 'Light theme')))}</section>
    <section class="card list">${flip('auto', L('اتصال خودکار با باز شدن برنامه', 'Connect when the app opens'), '')}${phone() ? '' : line(L('باز شدن با ویندوز', 'Start with Windows'), '', sw(info.boot, 'boot', L('باز شدن با ویندوز', 'Start with Windows')))}</section>`),
  'set-backup': () => sub(L('پشتیبان‌گیری', 'Backup'), `<section class="card list"><button type="button" class="row" data-act="ask" data-what="backup">${icon('down')}<span class="grow"><strong>${L('گرفتن پشتیبان', 'Save a backup')}</strong><span class="small">${L('اشتراک، کانفیگ‌ها و تنظیمات در یک فایل', 'Subscription, configs and settings in one file')}</span></span></button><button type="button" class="row" data-act="restore">${icon('up')}<span class="grow"><strong>${L('بازگرداندن پشتیبان', 'Restore a backup')}</strong></span></button></section>`),
  'set-ways'() {
    const all = planAll(), s = set(), kinds = [...new Set(all.map(x => x.kind))], best = some => some.map(x => x.id).filter(id => S.ms[id] > 0).sort((a, b) => S.ms[a] - S.ms[b])[0] || some[0]?.id;
    const row = (key, on, value, name, about, some) => `<button type="button" class="row" role="radio" aria-checked="${on}" data-act="way" data-key="${key}" data-value="${value}"><span class="grow"><strong>${name}</strong>${about ? `<span class="small">${about}</span>` : ''}</span>${some ? delay(best(some)) : ''}<span class="radio"></span></button>`;
    const other = `<section class="card list">${go('accounts', 'user', L('WARP، موزیلا و کانفیگ شخصی', 'WARP, Mozilla and your own configs'), L('راه‌هایی جدا از سرور شما', 'Ways apart from your server'))}${go('set-fragment', 'cut', L('فرگمنت (Fragment)', 'Fragment'))}</section>`;
    return sub(L('روش اتصال', 'Connection method'), !all.length ? `<section class="card"><p class="note">${L('پس از اضافه کردن اشتراک، روش‌ها اینجا نمایش داده می‌شوند.', 'Add a subscription to see its methods here.')}</p></section>${other}`
      : group(L('روش', 'Method'), `<div class="card list" role="radiogroup">${row('way', !s.way || !kinds.includes(s.way), '', L('خودکار', 'Automatic'), L('همه را امتحان می‌کند و سریع‌ترین را نگه می‌دارد', 'Tries all of them and keeps the fastest'))}${kinds.map(k => row('way', s.way === k, k, `<bdi>${esc(all.find(x => x.kind === k).name)}</bdi>`, WAYS[k]?.() || '', all.filter(x => x.kind === k))).join('')}</div>`, `<button type="button" class="link" data-act="measure" ${busy ? 'disabled' : ''}>${icon(busy === 'measure' ? 'refresh' : 'gauge', busy === 'measure' ? 'spin' : '')}${L('تست پینگ', 'Test delay')}</button>`)
      + (all.some(x => x.via) && all.some(x => !x.via) ? group(L('مسیر', 'Route'), `<div class="card list" role="radiogroup">${[['', L('هر دو', 'Both')], ['iran', L('از طریق ایران', 'Through Iran')], ['direct', L('مستقیم به خارج', 'Straight abroad')]].map(([k, name]) => row('road', s.road === k, k, name, '')).join('')}</div>`) : '') + other);
  },
  'set-connection': () => sub(L('اتصال', 'Connection'), `${phone() ? '' : modes()}<section class="card list">${go('set-ways', 'route', L('روش اتصال', 'Connection method'), wayName())}</section><section class="card list">${flip('ipv6', 'IPv6', L('فقط اگر سرور شما هم IPv6 دارد', 'Only if your server has it too'))}
    ${line('MTU', L('۱۲۸۰ تا ۱۵۰۰', '1280 to 1500'), `<input type="number" class="ltr" inputmode="numeric" min="1280" max="1500" value="${set().mtu}" data-set="mtu" aria-label="MTU">`)}</section>
    <section class="card list">${line(L('پورت پراکسی', 'Proxy port'), L('SOCKS و HTTP روی همین پورت', 'SOCKS and HTTP on the same port'), `<input type="number" class="ltr" inputmode="numeric" min="1024" max="65000" value="${set().port}" data-set="port" aria-label="${L('پورت پراکسی', 'Proxy port')}">`)}
    ${flip('lan', L('اشتراک با شبکهٔ خانه (LAN)', 'Share on the home network (LAN)'), L('فقط روی شبکهٔ امن روشن کنید', 'Only on a network you trust'))}</section>`),
  'set-routing'() {
    const s = set();
    return sub(L('مسیریابی (Routing)', 'Routing'), `<section class="card list">${flip('iran', L('سایت‌های ایرانی مستقیم', 'Iranian sites go direct'), L('بانک و سایت‌های داخلی بدون VPN باز می‌شوند', 'Banks and local sites open without the VPN'))}
      ${flip('ads', L('بستن تبلیغات', 'Block ads'), L('اگر برنامه‌ای درست کار نکرد، آن را خاموش کنید', 'Turn it off if an app stops working'))}
      ${phone() ? `<button type="button" class="row" data-act="apps"><span class="grow"><strong>${L('برنامه‌ها', 'Apps')}</strong><span class="small">${s.appsMode === 'all' ? L('همهٔ برنامه‌ها از VPN عبور می‌کنند', 'Every app uses the VPN') : s.appsMode === 'only' ? L(`فقط ${num(s.apps.length)} برنامه`, `Only ${s.apps.length} apps`) : L(`همه به‌جز ${num(s.apps.length)} برنامه`, `All but ${s.apps.length} apps`)}</span></span>${icon('next', 'turn')}</button>` : ''}</section>
      <form class="card" data-form="direct" novalidate><label class="field"><span>${L('سایت‌هایی که بدون VPN باز شوند، هر خط یکی', 'Sites that open without the VPN, one on each line')}</span><textarea class="ltr" name="text" placeholder="example.com" spellcheck="false">${esc(s.direct)}</textarea></label><button class="btn btn--quiet" type="submit">${L('ذخیره', 'Save')}</button></form>`);
  },
  'set-dns': () => sub('DNS', `<div class="card list" role="radiogroup">${[['cloudflare', 'Cloudflare', '1.1.1.1'], ['google', 'Google', '8.8.8.8'], ['adguard', 'AdGuard', L('تبلیغات را هم می‌بندد', 'Also blocks ads')], ['quad9', 'Quad9', L('سایت‌های آلوده را هم می‌بندد', 'Also blocks harmful sites')]].map(([k, name, about]) => `<button type="button" class="row" role="radio" aria-checked="${set().dns === k}" data-act="dns" data-key="${k}"><span class="grow"><strong>${name}</strong><span class="small">${about}</span></span><span class="radio"></span></button>`).join('')}</div>`),
  'set-fragment': () => sub(L('فرگمنت (Fragment)', 'Fragment'), `<section class="card list">${flip('split', L('تکه‌تکه کردن شروع اتصال', 'Split the start of the connection'), L('روی بعضی اینترنت‌ها فیلتر را دور می‌زند. اگر بدون آن وصل می‌شوید، خاموش بماند.', 'Gets past the filter on some networks. Leave it off if you connect without it.'))}</section>`),
  'set-clean'() {
    const site = list().some(x => Core.webHost(x.outbound));
    return sub(L('آی‌پی تمیز کلودفلر', 'Clean Cloudflare IPs'), `<section class="card"><p class="note">${L('آدرس‌های کلودفلر را از روی همین اینترنت امتحان می‌کند و برای سریع‌ترین‌ها کانفیگ می‌سازد.', 'Tries Cloudflare’s addresses from this very connection and makes a config for each of the fastest.')}</p>
      ${site ? '' : `<p class="small">${L('سرور شما باید دامنه‌ای پشت کلودفلر داشته باشد. در حال حاضر چنین سروری انتخاب نشده است.', 'Your server needs a domain behind Cloudflare. There is no such server now.')}</p>`}
      ${found ? `<p class="small num">${busy === 'scan' ? L(`${num(found.done)} مورد امتحان شد`, `${found.done} tried`) : found.ips.length ? '' : L('آی‌پی سالمی پیدا نشد. با اینترنت دیگری امتحان کنید.', 'None answered. Try another connection.')}</p><ul>${found.ips.map(x => `<li class="num ltr"><bdi>${x.ip}</bdi> <bdi class="small">${x.ms} ms</bdi></li>`).join('')}</ul>` : ''}
      <button type="button" class="btn btn--quiet" data-act="${busy === 'scan' ? 'scan-stop' : 'scan'}" ${!site || busy && busy !== 'scan' ? 'disabled' : ''}>${icon(busy === 'scan' ? 'refresh' : 'search', busy === 'scan' ? 'spin' : '')}${busy === 'scan' ? L('توقف', 'Stop') : L('جست‌وجو', 'Search')}</button></section>`);
  },
  logs: () => `<div class="page">${head(L('گزارش اتصال', 'Logs'), `<button type="button" class="tool" data-act="log" aria-label="${L('به‌روزرسانی', 'Refresh')}">${icon('refresh')}</button><button type="button" class="tool" data-act="log-copy" aria-label="${L('کپی', 'Copy')}" ${log ? '' : 'disabled'}>${icon('copy')}</button>`)}<pre tabindex="0">${esc(log || L('گزارش خالی است.', 'The log is empty.'))}</pre></div>`,
  about: () => `<div class="page">${head(L('دربارهٔ برنامه', 'About'))}<section class="card about">${MARK}<strong>Alirewa VPN</strong><span class="small num"><bdi>${esc(info.version)}</bdi></span><span class="small"><bdi>${esc(info.core || '')}</bdi></span></section>
    <section class="card list"><button type="button" class="row" data-act="open" data-url="${REPO}">${icon('globe')}<span class="grow"><strong>${L('صفحهٔ برنامه در گیت‌هاب', 'The app on GitHub')}</strong></span>${icon('next', 'turn')}</button><button type="button" class="row" data-act="open" data-url="${REPO}/releases/latest">${icon('down')}<span class="grow"><strong>${news ? L('نسخهٔ جدید منتشر شده است', 'A new version is out') : L('آخرین نسخه', 'Newest version')}</strong>${news ? `<span class="small num"><bdi>${esc(news.name)}</bdi></span>` : ''}</span>${icon('next', 'turn')}</button></section></div>`,
};
const flip = (key, name, about) => line(name, about, sw(set()[key], 'flip:' + key, name));
const configForm = () => `<form class="card" data-form="configs" novalidate><h2>${L('اضافه کردن کانفیگ', 'Add configs')}</h2><label class="field"><span>${L('لینک کانفیگ، لینک اشتراک یا متن فایل', 'Config links, a subscription link, or the text of a file')}</span><textarea class="ltr" name="text" placeholder="vless://" spellcheck="false" autocapitalize="off"></textarea></label><p class="error" data-error hidden></p>
  <div class="btns"><button class="btn" type="submit">${L('افزودن', 'Add')}</button><button class="btn btn--quiet" type="button" data-act="paste">${icon('paste')}${L('چسباندن', 'Paste')}</button></div></form>`;

function draw() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'fa' ? 'rtl' : 'ltr'; document.documentElement.dataset.theme = S.theme;
  const TABS = { home: L('خانه', 'Home'), servers: L('سرورها', 'Servers'), accounts: L('حساب‌ها', 'Accounts'), settings: L('تنظیمات', 'Settings'), logs: L('گزارش', 'Logs'), about: L('درباره', 'About') }, at = tab.startsWith('set-') ? 'settings' : tab;
  const main = $('#main'), top = main.scrollTop, same = main.dataset.tab === tab, typed = same ? [...main.querySelectorAll('[name="text"]')].map(x => x.value) : [], focus = document.activeElement?.closest?.('#main, #nav') ? document.activeElement : null;
  const key = focus && [focus.dataset.act, focus.dataset.key, focus.dataset.id, focus.dataset.tab, focus.dataset.what, focus.name, focus.dataset.set].join('|');
  $('#nav').innerHTML = `<span class="brand">${MARK}Alirewa VPN</span>` + Object.entries(TABS).map(([k, t]) => `<button type="button" data-act="tab" data-tab="${k}" ${at === k ? 'aria-current="page"' : ''}>${icon(k)}<span>${t}</span></button>`).join('') + '<aside class="traffic num" id="traffic" hidden></aside>';
  main.innerHTML = SCREENS[tab](); main.dataset.tab = tab; main.scrollTop = same ? top : 0;
  if (same) main.querySelectorAll('[name="text"]').forEach((x, i) => { if (typed[i] && typed.length === main.querySelectorAll('[name="text"]').length) x.value = typed[i]; });
  if (key) [...document.querySelectorAll('#main button, #main input, #main select, #main textarea, #nav button')].find(x => [x.dataset.act, x.dataset.key, x.dataset.id, x.dataset.tab, x.dataset.what, x.name, x.dataset.set].join('|') === key)?.focus({ preventScroll: true });
  drawLive();
}

/* ---------- questions ---------- */

const ASK = {
  elevate: () => [L('اجازهٔ مدیر لازم است', 'Administrator is needed'), L('حالت TUN یک کارت شبکه می‌سازد. برنامه بسته می‌شود و با اجازهٔ مدیر دوباره باز می‌شود.', 'TUN adds a network card. The app closes and opens again as administrator.'), L('باز کردن', 'Open as administrator'), () => N.elevate()],
  'plan-off': () => [L('اشتراک حذف شود؟', 'Remove the subscription?'), L('فقط از روی همین دستگاه پاک می‌شود. با شناسه دوباره می‌توانید آن را اضافه کنید.', 'Only from this device. You can add it again with the ID.'), L('حذف', 'Remove'), () => { S.plan = null; S.clean = []; S.mozIn = false; }],
  'warp-off': () => [L('دستگاه تازه ساخته شود؟', 'Make a new device?'), L('کلید فعلی پاک می‌شود و با اتصال بعدی، کلید تازه‌ای ساخته می‌شود.', 'The key you have is deleted and the next connection makes a new one.'), L('ساخت', 'Make'), () => { S.warp = null; }],
  'moz-off': () => [L('از موزیلا خارج می‌شوید؟', 'Sign out of Mozilla?'), L('ورود ذخیره‌شده از این دستگاه پاک می‌شود.', 'The saved sign-in is deleted from this device.'), L('خروج', 'Sign out'), () => { S.moz = null; S.places = null; S.place = 'REC'; }],
  'config-one': () => { const c = S.configs.find(x => x.id === S.pick.configs); return c ? [L('این کانفیگ حذف شود؟', 'Delete this config?'), esc(c.name), L('حذف', 'Delete'), () => { S.configs = S.configs.filter(x => x !== c); S.pick.configs = 'auto'; }] : [L('کانفیگی انتخاب نشده', 'No config is chosen'), L('ابتدا یکی را از فهرست انتخاب کنید.', 'Choose one in the list first.'), '', null]; },
  'config-all': () => [L('همهٔ کانفیگ‌ها حذف شوند؟', 'Delete every config?'), L(`${num(S.configs.length)} کانفیگ و لینک‌های اشتراکشان پاک می‌شوند. اشتراک شما باقی می‌ماند.`, `${S.configs.length} configs and their links are deleted. Your own plan stays.`), L('حذف همه', 'Delete all'), () => { S.configs = []; S.subs = []; S.pick.configs = 'auto'; }],
  backup: () => [L('پشتیبان را در جای امن نگه دارید', 'Keep the backup safe'), L('هر کسی این فایل را داشته باشد می‌تواند از اشتراک و حساب‌های شما استفاده کند.', 'Anyone with this file can use your subscription and accounts.'), L('ذخیرهٔ فایل', 'Save the file'), async () => { if (await N.saveFile({ name: 'alirewa-vpn-backup.json', text: JSON.stringify(S) })) toast(L('ذخیره شد', 'Saved')); }],
};
function ask(what) {
  const [head, text, yes, go] = ASK[what](), d = $('#ask');
  d.innerHTML = `<form method="dialog"><h2 id="ask-title">${head}</h2><p class="note">${text}</p><div class="btns">${go ? `<button class="btn" value="yes">${yes}</button>` : ''}<button class="btn btn--quiet" value="">${go ? L('انصراف', 'Cancel') : L('تأیید', 'OK')}</button></div></form>`;
  d.onclose = async () => { if (d.returnValue === 'yes') { await go(); save(); draw(); } };
  d.returnValue = ''; d.showModal();
}
async function askApps() {
  const s = set(), d = $('#ask'), all = await N.apps(), on = new Set(s.apps);
  all.sort((a, b) => on.has(b.id) - on.has(a.id) || a.name.localeCompare(b.name));
  d.innerHTML = `<form method="dialog"><h2 id="ask-title">${L('کدام برنامه‌ها؟', 'Which apps?')}</h2><select name="mode" aria-label="${L('حالت', 'Mode')}"><option value="all">${L('همه از VPN عبور کنند', 'All use the VPN')}</option><option value="only">${L('فقط انتخاب‌شده‌ها', 'Only the chosen ones')}</option><option value="but">${L('همه به‌جز انتخاب‌شده‌ها', 'All but the chosen ones')}</option></select>
    <div class="list">${all.map(a => `<label class="row"><input type="checkbox" value="${esc(a.id)}" ${on.has(a.id) ? 'checked' : ''}><span class="grow"><bdi>${esc(a.name)}</bdi></span></label>`).join('')}</div><div class="btns"><button class="btn" value="yes">${L('ذخیره', 'Save')}</button><button class="btn btn--quiet" value="">${L('انصراف', 'Cancel')}</button></div></form>`;
  d.querySelector('select').value = s.appsMode;
  d.onclose = () => { if (d.returnValue !== 'yes') return; const apps = [...d.querySelectorAll('input:checked')].map(x => x.value), mode = d.querySelector('select').value; S.set = { ...S.set, apps, appsMode: apps.length ? mode : 'all' }; save(); draw(); };
  d.returnValue = ''; d.showModal();
}

/* ---------- what the buttons do ---------- */

const ACT = {
  connect, measure, scan, apps: askApps, 'scan-stop': () => { busy = ''; }, ask: d => ask(d.what), open: d => N.open({ url: d.url }),
  tab: async d => { tab = d.tab; if (tab === 'logs') log = await N.log(); draw(); $('#main').focus({ preventScroll: true }); }, back: () => ACT.tab({ tab: 'settings' }),
  source: async d => { if (S.source === d.key) return; const on = phase !== 'off'; if (on) await disconnect(); S.source = d.key; note = ''; found = null; save(); draw(); if (on && ready()) connect(); },
  mode: async d => { const on = phase !== 'off'; if (set().mode === d.key) return; S.set = { ...S.set, mode: d.key }; save(); draw(); if (on) { await disconnect(); connect(); } }, dns: d => { S.set = { ...S.set, dns: d.key }; save(); draw(); },
  pick: async d => { S.source === 'mozilla' ? S.place = d.id : S.pick[S.source] = d.id; save(); draw(); if (phase !== 'off') { await disconnect(); connect(); } },
  refresh: async () => { busy = 'plan'; draw(); await refreshPlan(); busy = ''; draw(); },
  paste: async (d, b) => { const text = await N.paste(), x = b.closest('form').elements.text; if (!text) return toast(L('چیزی کپی نشده است.', 'Nothing was copied.')); x.value = text.trim(); b.closest('form').requestSubmit(); },
  'warp-in': () => { S.warpVia = !S.warpVia; save(); draw(); }, 'moz-inside': () => { S.mozIn = !S.mozIn; save(); draw(); },
  'moz-in': async () => { busy = 'moz'; draw(); const go = await Core.mozSignIn(), answer = await N.signin({ url: go.url }); if (!answer) return; S.moz = await Core.mozFinish(N, go, answer); S.places = await Core.mozServers(N).catch(() => null); save(); },
  way: async d => { S.set = { ...S.set, [d.key]: d.value }; S.source = 'plan'; S.pick.plan = 'auto'; save(); draw(); if (phase !== 'off') { await disconnect(); connect(); } },
  'free-find': async () => {
    if (phase !== 'off' && (phone() || set().mode === 'tun')) return toast(L('برای تست، ابتدا اتصال را قطع کنید.', 'Disconnect first, then test.'));
    await findFree();
  },
  'free-stop': () => { if (hunt) hunt.stop = true; },
  places: async () => { S.places = await Core.mozServers(N); save(); },
  subs: async () => { busy = 'subs'; draw(); for (const url of S.subs) await addConfigs(url); },
  theme: () => { S.theme = S.theme === 'light' ? 'dark' : 'light'; save(); draw(); N.info({ theme: S.theme }); }, boot: async () => { info.boot = await N.boot({ on: !info.boot }); draw(); },
  log: async () => { log = await N.log(); draw(); }, 'log-copy': async () => { await N.copy({ text: log }); toast(L('کپی شد', 'Copied')); },
  restore: async () => { const text = await N.openFile(); if (!text) return; const x = JSON.parse(text); if (x.v !== 1 || !Array.isArray(x.configs)) throw new Error(); S = { ...S, ...x, last: null }; save(); toast(L('برگشت', 'Restored')); },
};
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const act = b.dataset.act;
  if (act.startsWith('flip:')) { const k = act.slice(5); S.set = { ...S.set, [k]: !set()[k] }; save(); return draw(); }
  const mine = ['moz-in', 'places', 'subs'].includes(act);
  try { await ACT[act](b.dataset, b); } catch (err) { if (act !== 'restore') toast(why(err)); else toast(L('این فایل پشتیبان نیست.', 'This is not a backup file.')); }
  if (mine) { busy = ''; draw(); } else if (act === 'restore') draw();
});
document.addEventListener('change', e => {
  const x = e.target, k = x.dataset.set;
  if (x.dataset.actChange === 'lang') { S.lang = x.value; save(); return draw(); }
  if (!k) return;
  let v = x.value;
  if (x.type === 'number') { v = Math.min(+x.max, Math.max(+x.min, Math.round(+v) || Core.SETTINGS[k])); x.value = v; }
  S.set = { ...S.set, [k]: v }; save(); draw();
});
document.addEventListener('submit', async e => {
  const f = e.target, kind = f.dataset.form; if (!kind) return;
  e.preventDefault();
  const text = f.elements.text.value, err = f.querySelector('[data-error]'), b = f.querySelector('[type="submit"]');
  if (kind === 'direct') { S.set = { ...S.set, direct: text.trim() }; save(); return toast(L('ذخیره شد', 'Saved')); }
  if (!text.trim()) return f.elements.text.focus();
  err.hidden = true; b.disabled = true;
  try { f.elements.text.value = ''; await (kind === 'plan' ? addPlan : addConfigs)(text); tab = 'home'; draw(); }
  catch (x) { const now = document.querySelector(`form[data-form="${kind}"]`); if (now) { now.elements.text.value = text; const p = now.querySelector('[data-error]'); p.textContent = why(x); p.hidden = false; now.elements.text.focus(); } }
  b.disabled = false;
});

async function open(link) { // alirewa:// from the user's page, or a link shared with the app
  if (!link) return;
  tab = 'home'; draw();
  try { await addPlan(link); } catch (e) { toast(why(e)); }
}
async function checkNews() { // only asks GitHub for the newest version number
  const r = await N.http({ url: 'https://api.github.com/repos/Alirewa/Alirewa-VPN-Client/releases/latest', headers: { 'User-Agent': 'AlirewaVPN', Accept: 'application/vnd.github+json' }, timeout: 15000 }).catch(() => null);
  if (r?.status === 200) { const x = JSON.parse(r.body); if (Core.newer(x.tag_name, info.version)) { news = { name: x.tag_name, url: `${REPO}/releases/latest` }; draw(); } }
}
(async () => {
  info = await N.info({});
  const text = await N.load();
  if (text) { try { S = { ...S, ...JSON.parse(text) }; } catch { /* a broken file starts fresh */ } } else S.lang = /^fa/.test(info.lang || 'fa') ? 'fa' : 'en';
  if (info.first) { const x = JSON.parse(info.first); S.lang = x.lang === 'en' ? 'en' : 'fa'; S.set = { ...S.set, iran: !!x.iran }; save(); }
  N.info({ theme: S.theme });
  N.on('link', open); window.__back = () => { const d = $('#ask'); if (d.open) d.close(); else if (tab !== 'home') ACT.tab({ tab: tab.startsWith('set-') || phone() && ['logs', 'about'].includes(tab) ? 'settings' : 'home' }); else return false; return true; }; N.on('status', () => watch());
  const now = await N.status();
  if (now.running && S.last) { ({ ports } = S.last); S.source = S.last.source; running = S.last.names; since = now.since; phase = 'starting'; watch(); }
  draw();
  if (info.link) await open(info.link); else if (S.plan) refreshPlan(true);
  if (phase === 'off' && (set().auto || info.resume) && ready()) connect();
  setTimeout(checkNews, 5000);
})();
