'use strict';
// One promise per call to the system side. Windows answers over WebView2 messages, Android over a Java object.
const N = (() => {
  const waiting = new Map(), on = {};
  let last = 0;
  window.__reply = (id, ok, value) => { const w = waiting.get(id); waiting.delete(id); if (w) ok ? w[0](value) : w[1](Object.assign(new Error(value), { code: value })); };
  window.__event = (name, value) => on[name]?.(value);
  const windows = window.chrome?.webview, android = window.AlirewaNative;
  if (windows) windows.addEventListener('message', e => e.data.event ? window.__event(e.data.event, e.data.value) : window.__reply(e.data.id, e.data.ok, e.data.value));
  const send = (method, args) => windows ? windows.postMessage({ id: last, method, args }) : android.call(last, method, JSON.stringify(args));
  const call = method => (args = {}) => window.__demo ? window.__demo(method, args) : new Promise((ok, no) => { waiting.set(++last, [ok, no]); send(method, args); });
  const api = { on: (name, f) => { on[name] = f; } };
  for (const m of ['info', 'load', 'save', 'http', 'free', 'start', 'stop', 'status', 'probe', 'open', 'copy', 'paste', 'saveFile', 'openFile', 'signin', 'apps', 'log', 'boot', 'elevate']) api[m] = call(m);
  api.resolve = name => window.__demo ? window.__demo('resolve', { name }) : call('resolve')({ name });
  return api;
})();
