// MusicBite service worker: fast loads, works offline, updates on request.
const VERSION = '36d9df8504';
const SHELL = 'pb-shell-' + VERSION;
const RUNTIME = 'pb-runtime';
const ASSETS = ['/', '/index.html', '/supabase.js', '/landing.js?v=1', '/journey.js?v=1', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/brand/omerlin-mark.svg', '/brand/omerlin-logo-horizontal-light.svg', '/fonts/nunito-latin-wght-normal.woff2', '/fonts/fredoka-latin-wght-normal.woff2', '/fonts/dm-serif-display-latin-400-italic.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(ASSETS)));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('pb-shell-') && k !== SHELL).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co')) return;            // live data: always network
  if (req.mode === 'navigate' && url.origin === location.origin && !/^\/(index\.html)?$/.test(url.pathname)) return;   // other pages (privacy, safeguarding): plain network
  if (req.mode === 'navigate') {                                // the app page: network first, cached copy offline
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const c = await caches.open(SHELL); c.put('/index.html', fresh.clone());
        return fresh;
      } catch (err) {
        return (await caches.match('/index.html')) || (await caches.match('/')) || Response.error();
      }
    })());
    return;
  }
  if (url.origin === location.origin) {                         // app files: cache first
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) caches.open(SHELL).then(c => c.put(req, res.clone()));
      return res;
    })));
    return;
  }
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {   // fonts: keep a copy
    e.respondWith(caches.open(RUNTIME).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
