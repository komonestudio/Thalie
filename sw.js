// THALIE Studio : service worker (ouverture hors connexion)
const CACHE = 'thalie-v46';
const SHELL = ['./', './index.html', './scenographie.html', './catalogue.html', './portfolio.html', './portfolio-pdf.js', './siteweb.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png', './logo-thalie.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // jamais en cache : données et connexion Firebase
  // jamais en cache : la publication du site sur GitHub
  if (url.hostname === 'api.github.com') return;
  if (/firestore\.googleapis\.com|identitytoolkit|securetoken|firebaseinstallations|googleapis\.com\/v1/.test(url.href)) return;
  const sameOrigin = url.origin === self.location.origin;
  if (req.mode === 'navigate' || (sameOrigin && url.pathname.endsWith('.html'))) {
    // page : réseau d'abord (toujours la dernière version), cache en secours.
    // Chaque page garde sa propre copie (Thalie, l'atelier de scénographie, le Catalogue et Portfolio).
    const page = sameOrigin && /scenographie\.html$/.test(url.pathname) ? './scenographie.html' : sameOrigin && /catalogue\.html$/.test(url.pathname) ? './catalogue.html' : sameOrigin && /portfolio\.html$/.test(url.pathname) ? './portfolio.html' : sameOrigin && /siteweb\.html$/.test(url.pathname) ? './siteweb.html' : './index.html';
    e.respondWith(fetch(req).then((r) => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(page, cp)); } return r; })
      .catch(() => caches.match(page).then((m) => m || caches.match('./index.html')).then((m) => m || caches.match('./'))));
    return;
  }
  // le reste (React, polices, Firebase SDK…) : cache d'abord, mise à jour en arrière-plan
  e.respondWith(caches.match(req).then((m) => {
    const net = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return r; }).catch(() => m);
    return m || net;
  }));
});
