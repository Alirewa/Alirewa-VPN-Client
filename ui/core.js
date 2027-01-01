'use strict';
// Everything the app decides, without a screen: reading codes and links, asking the panel, building the Xray
// config, and the WARP and Mozilla accounts. Runs in the app's web view and in Node for the tests.
// "native" is the small bridge each system gives: http, resolve, probe.
const Core = (() => {
  const GB = 2 ** 30;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
  const b64url = bytes => b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = text => {
    const t = text.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
    return Uint8Array.from(atob(t + '='.repeat((4 - t.length % 4) % 4)), c => c.charCodeAt(0));
  };
  const text64 = text => { try { return dec.decode(unb64(text)); } catch { return ''; } };
  const unquote = s => { try { return decodeURIComponent(s); } catch { return s; } };
  const isIp = h => /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(':');
  const random = n => crypto.getRandomValues(new Uint8Array(n));
  const fail = (code, more) => Object.assign(new Error(code), { code, more });

  /* ---------- subscription of the Alirewa panel ---------- */

  // A licence code, or any address of the user's page. Gives {token, hosts: [{host, ip}]} or null.
  function readCode(text) {
    const code = /AL1\.([\w-]+)/.exec(text);
    if (code) {
      const m = /^(.+)\/([\w-]{8,})$/.exec(text64(code[1]));
      if (!m) return null;
      const hosts = m[1].split(',').map(x => x.split('=')).filter(x => /^[\w.-]+(:\d+)?$/.test(x[0])).map(([host, ip]) => ({ host, ip: ip || '' }));
      return hosts.length ? { token: m[2], hosts } : null;
    }
    const url = /https:\/\/([\w.-]+(?::\d+)?)\/u\/([\w-]{8,})/.exec(text);
    return url ? { token: url[2], hosts: [{ host: url[1], ip: '' }] } : null;
  }

  // Asks every address of the panel at the same time and takes the first good answer.
  async function askPanel(native, plan) {
    const tries = [], seen = new Set();
    for (const { host, ip } of plan.hosts) for (const at of ip ? ['', ip] : ['']) {
      if (seen.has(host + at)) continue;
      seen.add(host + at);
      tries.push((async () => {
        const r = await native.http({ url: `https://${host}/u/${plan.token}/app`, ip: at, timeout: 9000 });
        if (r.status === 404) throw fail('unknown');
        let data = null;
        try { data = JSON.parse(r.body); } catch { /* not our panel */ }
        if (r.status !== 200 || !data || data.v !== 1 || !Array.isArray(data.servers)) throw fail('notpanel');
        return data;
      })());
    }
    try { return await Promise.any(tries); } catch (e) {
      const codes = (e.errors || []).map(x => x.code);
      throw fail(codes.includes('unknown') ? 'unknown' : codes.includes('notpanel') ? 'notpanel' : 'offline');
    }
  }

  // The server in Iran only hands over to the one abroad, so the country shown is where the traffic comes out.
  const planServers = data => data.servers.flatMap(s => s.links.map((l, i) => {
    const c = parseLink(l.text), abroad = s.id === 'iran' && data.servers.find(x => x.id !== 'iran' && x.country)?.country;
    return c && { id: `${s.id}/${l.key}${s.links.findIndex(x => x.key === l.key) === i ? '' : '/' + i}`, country: abroad || s.country, via: !!abroad, kind: l.key, name: KINDS[l.key] || c.name, outbound: c.outbound, group: s.id };
  }).filter(Boolean));

  // The servers of one way (Reality, XHTTP, ...) and one road (through Iran or direct). Never an empty list.
  const narrow = (all, way, road) => {
    const some = all.filter(x => (!way || x.kind === way) && (!road || x.via === (road === 'iran')));
    return some.length ? some : all;
  };

  const planLeft = data => ({
    data: data.quota ? Math.max(0, data.quota - data.used) : null,
    part: data.quota ? Math.min(1, data.used / data.quota) : 0,
    days: data.wait || (data.expires ? Math.max(0, Math.ceil((data.expires - data.time) / 86400)) : null),
  });

  /* ---------- links people have ---------- */

  const KINDS = { reality: 'Reality', ws: 'WebSocket', xhttp: 'XHTTP', hysteria: 'Hysteria2', shadowsocks: 'Shadowsocks', wireguard: 'WireGuard', obfs: 'Hysteria2 Hidden', xreality: 'XHTTP Reality' };

  function stream(q, host) {
    const net = { tcp: 'raw', raw: 'raw', '': 'raw', h2: 'xhttp', http: 'xhttp', splithttp: 'xhttp', kcp: 'mkcp' }[q.type || ''] || q.type;
    const s = { network: net, security: ['tls', 'reality'].includes(q.security) ? q.security : 'none' };
    const at = q.host || q.sni || '';
    if (net === 'ws') s.wsSettings = { path: q.path || '/', ...(at && { host: at }) };
    if (net === 'httpupgrade') s.httpupgradeSettings = { path: q.path || '/', ...(at && { host: at }) };
    if (net === 'xhttp') {
      let extra;
      try { extra = q.extra && JSON.parse(q.extra); } catch { /* a broken extra is ignored */ }
      s.xhttpSettings = { path: q.path || '/', mode: q.mode || 'auto', ...(at && { host: at }), ...(extra && { extra }) };
    }
    if (net === 'grpc') s.grpcSettings = { serviceName: q.serviceName || '', multiMode: q.mode === 'multi', ...(q.authority && { authority: q.authority }) };
    if (net === 'raw' && q.headerType === 'http') s.rawSettings = { header: { type: 'http', request: { path: (q.path || '/').split(','), headers: { Host: (q.host || '').split(',') } } } };
    const name = q.sni || q.peer || (isIp(q.host || ':') ? '' : q.host) || (isIp(host) ? '' : host);
    if (s.security === 'tls') s.tlsSettings = { ...(name && { serverName: name }), fingerprint: q.fp || 'chrome', ...(q.alpn && { alpn: q.alpn.split(',') }), ...(q.pcs && { pinnedPeerCertSha256: q.pcs }) };
    if (s.security === 'reality') s.realitySettings = { serverName: q.sni || '', fingerprint: q.fp || 'chrome', password: q.pbk || '', shortId: q.sid || '', ...(q.spx && { spiderX: q.spx }), ...(q.pqv && { mldsa65Verify: q.pqv }) };
    return s;
  }

  // One share link to {name, outbound}; null when it is not one the core can use.
  function parseLink(text) {
    text = text.trim();
    try {
      if (/^vmess:\/\//i.test(text)) {
        const raw = JSON.parse(text64(text.slice(8)));
        const q = { type: raw.net, security: raw.tls, host: raw.host, path: raw.path, sni: raw.sni, fp: raw.fp, alpn: raw.alpn, headerType: raw.type, serviceName: raw.path, mode: raw.type };
        return raw.add && +raw.port && { name: raw.ps || raw.add, outbound: { protocol: 'vmess', settings: { address: raw.add, port: +raw.port, id: raw.id, security: raw.scy || 'auto' }, streamSettings: stream(q, raw.add) } };
      }
      const m = /^([a-z0-9]+):\/\/(?:([^@/?#]*(?:\/[^@/?#]*)*)@)?(\[[^\]]+\]|[^:/?#]+)(?::(\d+)(?:[,-][\d,-]+)?)?\/?(\?[^#]*)?(#.*)?$/i.exec(text);
      const kind = (/^([a-z0-9]+):/i.exec(text) || [])[1]?.toLowerCase();
      if (kind === 'ss') {
        const [head, name = ''] = text.slice(5).split('#'), [body, query = ''] = head.split('?');
        if (/plugin=/.test(query) && unquote(query).split('plugin=')[1].split('&')[0]) return null; // plugins are programs of their own
        const whole = body.includes('@') ? body : text64(body.replace(/\/$/, '')), cut = whole.lastIndexOf('@');
        const at = /^(\[[^\]]+\]|[^:]+):(\d+)/.exec(whole.slice(cut + 1));
        let user = whole.slice(0, cut);
        user = user.includes(':') ? unquote(user) : unquote(user).includes(':') ? unquote(user) : text64(user);
        const i = user.indexOf(':');
        return at && i > 0 ? { name: unquote(name) || at[1], outbound: { protocol: 'shadowsocks', settings: { address: at[1].replace(/[[\]]/g, ''), port: +at[2], method: user.slice(0, i), password: user.slice(i + 1) } } } : null;
      }
      if (!m) return null;
      const user = unquote(m[2] || ''), address = m[3].replace(/[[\]]/g, ''), port = +m[4] || 443;
      const q = Object.fromEntries([...new URLSearchParams((m[5] || '?').slice(1).replace(/\+/g, '%2B'))]), name = unquote((m[6] || '').slice(1)) || address;
      if (kind === 'vless') return { name, outbound: { protocol: 'vless', settings: { address, port, id: user, encryption: q.encryption || 'none', ...(q.flow && { flow: q.flow }) }, streamSettings: stream(q, address) } };
      if (kind === 'trojan') return { name, outbound: { protocol: 'trojan', settings: { address, port, password: user }, streamSettings: stream({ security: 'tls', ...q }, address) } };
      if (kind === 'hysteria2' || kind === 'hy2') {
        const pin = (q.pinSHA256 || '').replace(/:/g, '').toLowerCase();
        return { name, outbound: { protocol: 'hysteria', settings: { version: 2, address, port }, streamSettings: { network: 'hysteria', security: 'tls', hysteriaSettings: { version: 2, auth: user },
          tlsSettings: { serverName: q.sni || (isIp(address) ? '' : address), alpn: ['h3'], ...(pin && { pinnedPeerCertSha256: pin }) },
          ...(q.obfs === 'salamander' && { finalmask: { udp: [{ type: 'salamander', settings: { password: q['obfs-password'] || '' } }] } }) } } };
      }
      if (kind === 'socks' || kind === 'socks5' || ((kind === 'http' || kind === 'https') && m[4] && !/\/[^?#]/.test(text.replace(/^\w+:\/\//, '')))) {
        const [u, p] = (user.includes(':') || !user ? user : text64(user)).split(':');
        return { name, outbound: { protocol: kind.startsWith('socks') ? 'socks' : 'http', settings: { address, port, ...(u && { user: u, pass: p || '' }) }, ...(kind === 'https' && { streamSettings: { network: 'raw', security: 'tls', tlsSettings: { serverName: address } } }) } };
      }
      if (kind === 'wireguard' || kind === 'wg') return { name, outbound: wireguard({ key: user, peer: q.publickey, at: `${m[3]}:${port}`, address: (q.address || '10.0.0.2/32').split(','), reserved: (q.reserved || '').split(',').filter(Boolean).map(Number), mtu: +q.mtu || 1280, psk: q.presharedkey }) };
    } catch { /* not a link */ }
    return null;
  }

  const wireguard = ({ key, peer, at, address, reserved, mtu, psk }) => ({ protocol: 'wireguard', settings: { secretKey: key, address, mtu: mtu || 1280, noKernelTun: true,
    peers: [{ publicKey: peer, endpoint: at, keepAlive: 25, ...(psk && { preSharedKey: psk }) }], ...(reserved?.length === 3 && { reserved }) } });

  function parseWgFile(text) {
    const get = k => (new RegExp(`^\\s*${k}\\s*=\\s*(.+?)\\s*$`, 'im').exec(text) || [])[1];
    if (!get('PrivateKey') || !get('PublicKey') || !get('Endpoint')) return null;
    return { name: get('Endpoint').replace(/:\d+$/, ''), outbound: wireguard({ key: get('PrivateKey'), peer: get('PublicKey'), at: get('Endpoint'), address: (get('Address') || '10.0.0.2/32').split(/\s*,\s*/), mtu: +get('MTU') || 1280, psk: get('PresharedKey') }) };
  }

  // Whatever was pasted or downloaded: links, a base64 list, a WireGuard file, or a whole Xray config.
  function parseMany(text) {
    text = text.trim();
    if (!text) return [];
    if (/^\s*\[Interface\]/im.test(text)) return [parseWgFile(text)].filter(Boolean).map(x => ({ ...x, text }));
    if (/^[[{]/.test(text)) {
      try {
        return [].concat(JSON.parse(text)).flatMap(c => (c.outbounds || [c]).filter(o => o.protocol && !['freedom', 'blackhole', 'dns', 'loopback'].includes(o.protocol))
          .map(o => { const { tag, ...outbound } = o; return { name: c.remarks || tag || o.protocol, outbound, text: JSON.stringify(outbound) }; }));
      } catch { return []; }
    }
    if (!/:\/\//.test(text)) text = text64(text);
    return text.split(/\s*[\r\n]+\s*/).map(line => { const c = parseLink(line); return c && { ...c, text: line.trim() }; })
      .filter(c => c && addressOf(c.outbound) !== '127.0.0.1');
  }

  const addressOf = o => o.protocol === 'wireguard' ? (o.settings.peers[0].endpoint || '').replace(/:\d+$/, '').replace(/[[\]]/g, '') : o.settings?.address || o.settings?.vnext?.[0]?.address || o.settings?.servers?.[0]?.address || '';
  function withAddress(o, ip) {
    o = structuredClone(o);
    if (o.protocol === 'wireguard') o.settings.peers[0].endpoint = o.settings.peers[0].endpoint.replace(/^.*(:\d+)$/, (ip.includes(':') ? `[${ip}]` : ip) + '$1');
    else (o.settings.vnext?.[0] || o.settings.servers?.[0] || o.settings).address = ip;
    return o;
  }
  const webHost = o => { const s = o.streamSettings || {}; return ['ws', 'xhttp', 'httpupgrade'].includes(s.network) && s.security === 'tls' ? s.tlsSettings?.serverName || '' : ''; };

  /* ---------- free configs ---------- */

  const FREE = ['https://raw.githubusercontent.com/Alirewa/V2ray-Configs/main/config.txt', 'https://cdn.jsdelivr.net/gh/Alirewa/V2ray-Configs@main/config.txt', 'https://fastly.jsdelivr.net/gh/Alirewa/V2ray-Configs@main/config.txt'];

  // The public list, without doubles, and the kinds that pass filters most often first. The copies may be hours old, so they wait a moment.
  async function freeList(native) {
    const one = async (url, i) => {
      if (i) await new Promise(r => setTimeout(r, 4000));
      const get = ip => native.http({ url, ip, timeout: 25000 }).then(r => { const all = r.status === 200 ? parseMany(r.body) : []; if (all.length < 20) throw fail('offline'); return all; });
      return get('').catch(async () => { const ip = (await resolve(native, new URL(url).hostname))[0]; if (!ip) throw fail('offline'); return get(ip); });
    };
    const all = await Promise.any(FREE.map(one)).catch(() => { throw fail('offline'); }), seen = new Set();
    return all.filter(({ outbound: o }) => { const k = [addressOf(o), o.settings.port, o.streamSettings?.network, webHost(o)].join(); return sound(o) && !seen.has(k) && seen.add(k); })
      .map(x => ({ text: x.text, outbound: x.outbound, kind: freeKind(x.outbound), at: rank(x.outbound) + Math.random() })).sort((a, b) => a.at - b.at); // mixed, so not everybody lands on the same few servers
  }
  const rank = o => o.streamSettings?.security === 'reality' || ['shadowsocks', 'hysteria', 'vmess'].includes(o.protocol) ? 0 : 1;
  const freeKind = o => o.streamSettings?.security === 'reality' ? 'Reality' : { shadowsocks: 'Shadowsocks', hysteria: 'Hysteria2', vmess: 'VMess', trojan: 'Trojan', vless: 'VLESS' }[o.protocol] || o.protocol;
  // Without encryption the owner of every network on the way could read along, and the core refuses it too.
  const sound = o => o.settings?.port > 0 && !(o.protocol === 'shadowsocks' && !/^(2022-|aes-(128|256)-gcm$|x?chacha20-(ietf-)?poly1305$)/.test(o.settings.method)) && !(['vless', 'trojan'].includes(o.protocol) && !['tls', 'reality'].includes(o.streamSettings?.security)) && !(o.streamSettings?.security === 'reality' && unb64(o.streamSettings.realitySettings.password || '').length !== 32);

  // Tries them in groups until enough answered. One that the core refuses would stop its whole group, so such a group is halved, without waiting for answers.
  async function freeTest(native, all, { want = 50, size = 50, found = () => {}, stopped = () => false }) {
    let good = 0;
    const ask = async (part, timeout) => {
      const free = (await native.free({ n: part.length })).sort((a, b) => a - b), config = buildProbe(part.map(x => x.outbound), free[0]);
      config.inbounds.forEach((x, i) => { x.port = free[i]; });
      return native.probe({ config: JSON.stringify(config), ports: free, url: 'https://www.gstatic.com/generate_204', timeout }).catch(() => part.map(() => -1));
    };
    const clean = async part => { // what the core accepts
      if (stopped() || (await ask(part, 1))[0] !== -2) return part;
      const half = part.length >> 1; return half ? [...await clean(part.slice(0, half)), ...await clean(part.slice(half))] : [];
    };
    const named = x => { // a filtered name server lies, and connecting asks around it too
      const name = addressOf(x.outbound); if (!name || isIp(name)) return x;
      return Promise.race([resolve(native, name).then(a => a[0] ? { ...x, outbound: withAddress(x.outbound, a.find(ip => !ip.includes(':')) || a[0]) } : x), new Promise(r => setTimeout(r, 4000, x))]).catch(() => x);
    };
    const test = async list => {
      let part = await Promise.all(list.map(named)), ms = await ask(part, 6000);
      if (ms[0] === -2) { part = await clean(part); if (!part.length) return; ms = await ask(part, 6000); }
      const some = part.map((x, i) => ({ ...x, ms: ms[i] })).filter(x => x.ms > 0);
      good += some.length; found(some);
    };
    for (let i = 0; i < all.length && good < want && !stopped(); i += size) { await test(all.slice(i, i + size)); found([], Math.min(all.length, i + size)); }
    return good;
  }

  /* ---------- names to addresses ---------- */

  const fake = ip => /^(0\.|10\.10\.34\.|127\.)/.test(ip); // what a filter answers instead of the real address
  async function resolve(native, name) {
    if (isIp(name)) return [name];
    let found = (await native.resolve(name).catch(() => [])).filter(ip => !fake(ip));
    if (found.length) return found;
    const ask = (host, ip) => native.http({ url: `https://${host}/${host === 'dns.google' ? 'resolve' : 'dns-query'}?name=${name}&type=A`, ip, headers: { Accept: 'application/dns-json' }, timeout: 5000 })
      .then(r => { const a = (JSON.parse(r.body).Answer || []).filter(x => x.type === 1).map(x => x.data).filter(x => !fake(x)); if (!a.length) throw fail('empty'); return a; });
    return Promise.any([ask('dns.google', '8.8.8.8'), ask('cloudflare-dns.com', '1.1.1.1'), ask('cloudflare-dns.com', '104.16.249.249')]).catch(() => []);
  }

  /* ---------- the config ---------- */

  const DNS = { cloudflare: 'https://1.1.1.1/dns-query', google: 'https://8.8.8.8/dns-query', adguard: 'https://94.140.14.14/dns-query', quad9: 'https://9.9.9.9/dns-query' };
  const PRIVATE = ['0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.168.0.0/16', '224.0.0.0/3', '::1/128', 'fc00::/7', 'fe80::/10', 'ff00::/8'];
  const SETTINGS = { mode: 'proxy', iran: true, ads: false, split: false, lan: false, port: 10808, dns: 'cloudflare', mtu: 1400, ipv6: false, direct: '', apps: [], appsMode: 'all', auto: false, boot: false, way: '', road: '' };

  // ways: [{tag-less outbound}]; the fastest living one is used when there are several.
  // carrier: an outbound everything else travels through (WARP or Mozilla inside the plan).
  // through: for each way, the outbound it travels in, or nothing. This is how one list holds direct ways and ways inside the plan.
  function build({ ways, carrier, through = [], settings, mode, ports, hosts, systemDns, moz, logFile, phone }) {
    const set = { ...SETTINGS, ...settings }, tls = o => { const s = o.streamSettings; return s && ['tls', 'reality'].includes(s.security) && !['hysteria', 'mkcp'].includes(s.network) && o.protocol !== 'masque'; };
    const cut = o => { // the first packet goes out in pieces, for filters that read names
      if (!set.split || !tls(o)) return o;
      o = structuredClone(o);
      o.streamSettings.finalmask = { ...o.streamSettings.finalmask, tcp: [{ type: 'fragment', settings: { packets: 'tlshello', lengths: ['100-200'], delays: ['10-20'] } }] };
      return o;
    };
    const list = ways.map((o, i) => {
      o = { ...cut(o), tag: `way-${i}` };
      if (carrier && !moz) o.streamSettings = { ...o.streamSettings, sockopt: { ...o.streamSettings?.sockopt, dialerProxy: 'carrier' } };
      else if (through[i]) o.streamSettings = { ...o.streamSettings, sockopt: { ...o.streamSettings?.sockopt, dialerProxy: `carrier-${i}` } };
      return o;
    });
    const many = list.length > 1, to = many ? { balancerTag: 'best' } : { outboundTag: 'way-0' };
    const own = set.direct.split(/[\s,]+/).filter(Boolean), local = systemDns?.filter(x => !fake(x)) || [];
    const near = [...own.filter(x => !isIp(x) && !x.includes('/')).map(x => 'domain:' + x.replace(/^\*?\./, '')), ...(set.iran ? ['domain:ir', 'geosite:category-ir'] : [])];
    const nearIp = [...own.filter(x => isIp(x) || x.includes('/')), ...(set.iran ? ['geoip:ir'] : [])];
    const sniffing = { enabled: true, destOverride: ['http', 'tls', 'quic'], routeOnly: true };
    const inbounds = [];
    inbounds.push({ tag: 'in', listen: set.lan ? '0.0.0.0' : '127.0.0.1', port: ports.proxy, protocol: 'mixed', settings: { udp: true }, sniffing });
    if (mode === 'tun') inbounds.push({ tag: 'tun', protocol: 'tun', sniffing, settings: phone ? { name: 'alirewa', mtu: set.mtu } : { name: 'AlirewaVPN', mtu: set.mtu, gateway: ['172.19.0.1/30', 'fdfe:dcba:9876::1/126'], dns: ['172.19.0.2'],
      autoSystemRoutingTable: ['0.0.0.0/0', '::/0'], autoOutboundsInterface: 'auto', autoSystemWfpBlockLeak: ['dns', 'misconfigtun'] } });
    if (moz) inbounds.push({ tag: 'moz', listen: '127.0.0.1', port: ports.moz, protocol: 'mixed', settings: { udp: false } });
    return {
      log: { loglevel: 'warning', access: 'none', ...(logFile && { error: logFile }) },
      stats: {}, policy: { system: { statsOutboundUplink: true, statsOutboundDownlink: true } },
      metrics: { tag: 'metrics', listen: `127.0.0.1:${ports.metrics}` },
      dns: {
        tag: 'dns', queryStrategy: set.ipv6 ? 'UseIP' : 'UseIPv4', disableFallbackIfMatch: true, ...(hosts && Object.keys(hosts).length && { hosts }),
        servers: [...(local.length && near.length ? [{ address: local[0], domains: near, skipFallback: true, tag: 'dns-near' }] : []), DNS[set.dns] || set.dns],
      },
      inbounds,
      outbounds: [...list, ...(carrier ? [{ ...cut(carrier), tag: 'carrier' }] : []), ...through.flatMap((o, i) => o ? [{ ...cut(o), tag: `carrier-${i}` }] : []),
        { tag: 'direct', protocol: 'freedom', streamSettings: { sockopt: { domainStrategy: set.ipv6 ? 'UseIP' : 'UseIPv4' } } }, { tag: 'block', protocol: 'blackhole', settings: {} }, { tag: 'dns-out', protocol: 'dns', settings: {} }],
      observatory: { subjectSelector: ['way-'], probeUrl: 'https://www.gstatic.com/generate_204', probeInterval: phone ? '90s' : '45s', enableConcurrency: true },
      routing: {
        domainStrategy: nearIp.length ? 'IPIfNonMatch' : 'AsIs',
        ...(many && { balancers: [{ tag: 'best', selector: ['way-'], fallbackTag: 'way-0', strategy: { type: 'leastPing' } }] }),
        rules: [
          ...(moz ? [{ inboundTag: ['moz'], outboundTag: carrier ? 'carrier' : 'direct' }] : []),
          { inboundTag: ['dns-near'], outboundTag: 'direct' }, { inboundTag: ['dns'], ...to },
          ...(mode === 'tun' ? [{ inboundTag: ['tun'], port: 53, outboundTag: 'dns-out' }] : []),
          { ip: PRIVATE, outboundTag: 'direct' },
          ...(set.ads ? [{ domain: ['geosite:category-ads-all'], outboundTag: 'block' }] : []),
          ...(near.length ? [{ domain: near, outboundTag: 'direct' }] : []), ...(nearIp.length ? [{ ip: nearIp, outboundTag: 'direct' }] : []),
          ...(moz ? [{ network: 'udp', outboundTag: 'block' }] : []), // Mozilla's servers carry TCP only
          { network: 'tcp,udp', ...to },
        ],
      },
    };
  }

  // A config only for measuring: one local port per way.
  const buildProbe = (ways, first) => ({
    log: { loglevel: 'none' }, inbounds: ways.map((_, i) => ({ tag: `in-${i}`, listen: '127.0.0.1', port: first + i, protocol: 'mixed', settings: {} })),
    outbounds: ways.map((o, i) => ({ ...o, tag: `way-${i}` })), routing: { rules: ways.map((_, i) => ({ inboundTag: [`in-${i}`], outboundTag: `way-${i}` })) },
  });

  // What /debug/vars of the core says, for the screen.
  function readVars(body) {
    const v = JSON.parse(body), out = { up: 0, down: 0, direct: 0, ways: [] };
    for (const [tag, s] of Object.entries(v.stats?.outbound || {})) {
      if (/^way-/.test(tag)) { out.up += s.uplink || 0; out.down += s.downlink || 0; }
      if (tag === 'direct') out.direct = (s.uplink || 0) + (s.downlink || 0);
    }
    for (const [tag, o] of Object.entries(v.observatory || {})) if (/^way-/.test(tag)) out.ways[+tag.slice(4)] = o.alive ? o.delay : -1;
    const alive = out.ways.map((ms, i) => [ms, i]).filter(x => x[0] > 0).sort((a, b) => a[0] - b[0]);
    out.best = alive.length ? alive[0][1] : 0;
    return out;
  }

  /* ---------- WARP ---------- */

  const P = 2n ** 255n - 19n, mod = a => ((a % P) + P) % P;
  function inverse(a) { let r = 1n, e = P - 2n; for (a = mod(a); e; e >>= 1n) { if (e & 1n) r = mod(r * a); a = mod(a * a); } return r; }
  // RFC 7748. Only used once to make a key on this device, never on a server, so speed and timing do not matter.
  function x25519(key, point = 9n) {
    const k = Uint8Array.from(key);
    k[0] &= 248; k[31] = k[31] & 127 | 64;
    const n = k.reduceRight((a, b) => a << 8n | BigInt(b), 0n);
    let [x2, z2, x3, z3, swap] = [1n, 0n, point, 1n, 0n];
    for (let t = 254n; t >= 0n; t--) {
      const bit = n >> t & 1n;
      if (swap ^ bit) [x2, x3, z2, z3] = [x3, x2, z3, z2];
      swap = bit;
      const a = mod(x2 + z2), aa = mod(a * a), b = mod(x2 - z2), bb = mod(b * b), e = mod(aa - bb), da = mod((x3 - z3) * a), cb = mod((x3 + z3) * b);
      x3 = mod((da + cb) ** 2n); z3 = mod(point * mod((da - cb) ** 2n)); x2 = mod(aa * bb); z2 = mod(e * (aa + 121665n * e));
    }
    if (swap) [x2, z2] = [x3, z3];
    let r = mod(x2 * inverse(z2));
    return Uint8Array.from({ length: 32 }, () => { const b = Number(r & 255n); r >>= 8n; return b; });
  }

  const CF = 'https://api.cloudflareclient.com/v0a4471/reg';
  // A free WARP device for this phone or computer, made with the first connection. The screen names Cloudflare's terms.
  async function warpRegister(native) {
    const headers = { 'User-Agent': 'WARP for Android', 'CF-Client-Version': 'a-6.35-4471', 'Content-Type': 'application/json; charset=UTF-8' };
    const call = async (method, url, body, token) => {
      const r = await native.http({ url, method, headers: { ...headers, ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body), timeout: 15000 }).catch(() => { throw fail('offline'); });
      if (r.status !== 200) throw fail('warp', `${r.status}`);
      return JSON.parse(r.body);
    };
    const key = random(32);
    const a = await call('POST', CF, { key: b64(x25519(key)), install_id: '', fcm_token: '', tos: new Date().toISOString(), model: 'PC', serial_number: [...random(8)].map(x => x.toString(16).padStart(2, '0')).join(''), os_version: '', key_type: 'curve25519', tunnel_type: 'wireguard', locale: 'en_US' });
    const out = { key: b64(key), peer: a.config.peers[0].public_key, v4: a.config.interface.addresses.v4, v6: a.config.interface.addresses.v6, reserved: [...unb64(a.config.client_id)], at: Date.now() };
    try { // a second device for the TLS way, for networks that stop UDP
      const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      const b = await call('POST', CF, { key: b64(x25519(random(32))), install_id: '', fcm_token: '', tos: new Date().toISOString(), model: 'PC', serial_number: [...random(8)].map(x => x.toString(16).padStart(2, '0')).join(''), os_version: '', key_type: 'curve25519', tunnel_type: 'wireguard', locale: 'en_US' });
      const c = await call('PATCH', `${CF}/${b.id}`, { key: b64(new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey))), key_type: 'secp256r1', tunnel_type: 'masque' }, b.token);
      const p = c.config.peers[0];
      out.masque = { key: b64(new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey))), peer: p.public_key.replace(/-----[^-]+-----|\s/g, ''), ip: (p.endpoint?.v4 || '').replace(/:\d+$/, '') || '162.159.198.2', v4: c.config.interface.addresses.v4, v6: c.config.interface.addresses.v6 };
    } catch { /* WireGuard alone is fine */ }
    return out;
  }

  // Every way into WARP; the app keeps the fastest that answers. The ways inside the plan come first: they work
  // where a network drops WARP itself, and a direct one wins by its shorter delay wherever it gets through.
  // Free accounts get no answer from 162.159.193.0/24. Filters that know WireGuard by its first packet see a QUIC-like one before it.
  const NOISE = { udp: [{ type: 'noise', settings: { reset: '30-60', noise: [{ type: 'exp', packet: '<b c20000000114><r 20><b 0044d0><r 1200>', delay: '1-3' }, ...Array.from({ length: 6 }, () => ({ rand: '23-911', delay: '0-2' }))] } }] };
  function warpWays(w, plan = []) {
    const address = [`${w.v4}/32`, `${w.v6}/128`], wg = (at, noise) => { const outbound = wireguard({ key: w.key, peer: w.peer, at, address, reserved: w.reserved }); if (noise) outbound.streamSettings = { finalmask: NOISE }; return { name: `WireGuard ${at.split(':')[1]}`, outbound }; };
    const m = w.masque, tls = (port, sni, alpn) => ({ name: `MASQUE ${alpn === 'h2' ? 'TCP' : 'UDP'} ${port}`, outbound: { protocol: 'masque', settings: { address: m.ip || '162.159.198.2', port }, streamSettings: { network: 'masque', security: 'tls', tlsSettings: { serverName: sni, alpn: [alpn], fingerprint: 'chrome' },
      masqueSettings: { warp: { privateKey: m.key, publicKey: m.peer, address: [`${m.v4}/32`, `${m.v6}/128`] } } } } });
    const main = 'consumer-masque.cloudflareclient.com';
    return [...plan.map((x, i) => ({ ...wg(['162.159.192.1:2408', '188.114.97.3:4500', '162.159.195.5:8854'][i % 3]), through: x })),
      wg('162.159.192.1:2408'), wg('162.159.192.1:500', true), wg('188.114.97.3:4500', true), wg('162.159.195.5:8854', true),
      ...(m ? [tls(443, main, 'h2'), tls(8443, 'www.cloudflare.com', 'h2'), tls(443, main, 'h3')] : [])];
  }

  /* ---------- Mozilla, signed in by the person on Mozilla's own page ---------- */

  const MOZ = { client: '5882386c6d801776', scope: 'profile https://identity.mozilla.com/apps/vpn', token: 'https://oauth.accounts.firefox.com/v1/token', guardian: 'https://vpn.mozilla.org' };
  async function mozSignIn() {
    const verifier = b64url(random(32)), state = b64url(random(16));
    const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(verifier))));
    const q = new URLSearchParams({ client_id: MOZ.client, scope: MOZ.scope, state, code_challenge: challenge, code_challenge_method: 'S256', access_type: 'offline', response_type: 'code', context: 'oauth_webchannel_v1', action: 'email' });
    return { url: `https://accounts.firefox.com/authorization?${q}`, verifier, state };
  }
  async function mozToken(native, body) {
    const r = await native.http({ url: MOZ.token, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_id: MOZ.client, ...body }), timeout: 15000 }).catch(() => { throw fail('offline'); });
    if (r.status !== 200) throw fail(r.status === 400 || r.status === 401 ? 'signin' : 'mozilla', `${r.status}`);
    const d = JSON.parse(r.body);
    return { access: d.access_token, ...(d.refresh_token && { refresh: d.refresh_token }), until: Date.now() + d.expires_in * 1000 };
  }
  const mozFinish = (native, go, answer) => { if (answer.state !== go.state) throw fail('signin'); return mozToken(native, { grant_type: 'authorization_code', code: answer.code, code_verifier: go.verifier }); };
  async function mozFresh(native, m) { return m.until - Date.now() > 120000 ? m : { ...m, ...await mozToken(native, { grant_type: 'refresh_token', refresh_token: m.refresh, scope: MOZ.scope }) }; }

  // The short-lived pass for the servers, and what is left of this month. Also shows whether the account may use it.
  async function mozPass(native, m) {
    const ask = (path, method = 'GET') => native.http({ url: MOZ.guardian + path, method, headers: { Authorization: `Bearer ${m.access}`, ...(method === 'POST' && { 'Content-Type': 'application/json' }) }, ...(method === 'POST' && { body: '' }), timeout: 15000 }).catch(() => { throw fail('offline'); });
    let r = await ask('/api/v1/fpn/token');
    if (r.status === 403) { await ask('/api/v1/fpn/activate', 'POST'); r = await ask('/api/v1/fpn/token'); }
    if (r.status === 401) throw fail('signin');
    if (r.status === 429) throw fail('quota');
    if (r.status !== 200) throw fail('mozilla', `${r.status}`);
    const h = Object.fromEntries(Object.entries(r.headers || {}).map(([k, v]) => [k.toLowerCase(), v])), n = x => +h[x] || 0;
    return { pass: JSON.parse(r.body).token, quota: n('x-quota-limit'), left: n('x-quota-remaining'), reset: h['x-quota-reset'] || '' };
  }
  async function mozServers(native) {
    const r = await native.http({ url: 'https://firefox.settings.services.mozilla.com/v1/buckets/main/collections/vpn-serverlist/records', timeout: 15000 }).catch(() => { throw fail('offline'); });
    if (r.status !== 200) throw fail('mozilla', `${r.status}`);
    const out = new Map();
    for (const c of JSON.parse(r.body).data) {
      if (c.locked) continue; // places Mozilla keeps for its paid plans stay closed here too
      const at = c.cities.flatMap(x => x.servers).filter(s => !s.quarantined).map(s => ({ host: s.hostname, port: s.port }));
      if (at.length && !out.has(c.code)) out.set(c.code, { code: c.code, name: c.name || c.code, servers: at });
    }
    return [...out.values()].sort((a, b) => (b.code === 'REC') - (a.code === 'REC') || a.name.localeCompare(b.name));
  }

  /* ---------- clean Cloudflare addresses ---------- */

  const CLOUDFLARE = [['104.16.0.0', 13], ['104.24.0.0', 14], ['172.64.0.0', 13], ['162.159.0.0', 18], ['188.114.96.0', 20], ['141.101.64.0', 18], ['108.162.192.0', 18], ['190.93.240.0', 20], ['198.41.128.0', 17]];
  function cloudflareIps(n) {
    return Array.from({ length: n }, () => {
      const [net, bits] = CLOUDFLARE[Math.floor(Math.random() * CLOUDFLARE.length)];
      const at = net.split('.').reduce((a, b) => a * 256 + +b, 0) + Math.floor(Math.random() * 2 ** (32 - bits));
      return [24, 16, 8, 0].map(s => Math.floor(at / 2 ** s) % 256).join('.');
    });
  }
  // Tries addresses against the config's own site and gives the fastest, best first.
  async function scanClean(native, host, { total = 160, at = 20, want = 5, onFound = () => {}, stopped = () => false } = {}) {
    const ips = cloudflareIps(total), found = [];
    await Promise.all(Array.from({ length: at }, async () => {
      while (ips.length && !stopped()) {
        const ip = ips.pop(), t = Date.now();
        const r = await native.http({ url: `https://${host}/cdn-cgi/trace`, ip, timeout: 2500 }).catch(() => null);
        if (r?.status === 200 && /colo=/.test(r.body)) { found.push({ ip, ms: Date.now() - t }); found.sort((a, b) => a.ms - b.ms); onFound(found.slice(0, want), total - ips.length); }
      }
    }));
    return found.slice(0, want);
  }

  const newer = (a, b) => { const n = v => v.replace(/^v/, '').split('.').map(Number), x = n(a), y = n(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };

  return { GB, KINDS, SETTINGS, DNS, MOZ, b64, unb64, readCode, askPanel, planServers, narrow, planLeft, parseLink, parseMany, addressOf, withAddress, webHost, isIp, resolve, build, buildProbe, readVars, x25519, warpRegister, warpWays, mozSignIn, mozFinish, mozFresh, mozPass, mozServers, scanClean, freeList, freeTest, cloudflareIps, newer };
})();
if (typeof module !== 'undefined') module.exports = Core;
