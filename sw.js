const VERSION = "v4.3.0";
const SHELL = `shell-${VERSION}`;
const RUNTIME = `runtime-${VERSION}`;
const SHELL_FILES = ["/", "/index.html", "/manifest.json"];
const CDN_HOSTS = ["fonts.googleapis.com","fonts.gstatic.com","cdnjs.cloudflare.com","www.gstatic.com"];
const NO_CACHE = ["firestore.googleapis.com","identitytoolkit.googleapis.com","securetoken.googleapis.com"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(SHELL).then(c => c.addAll(SHELL_FILES).catch(err => console.warn("Shell partial:", err)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== SHELL && k !== RUNTIME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (NO_CACHE.some(h => url.hostname.includes(h))) return;

  if (req.mode === "navigate" || url.pathname === "/" || url.pathname.endsWith(".html")){
    e.respondWith(
      fetch(req).then(res => {
        const clone = res.clone();
        caches.open(SHELL).then(c => c.put(req, clone)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then(r => r || caches.match("/index.html")))
    );
    return;
  }

  if (CDN_HOSTS.some(h => url.hostname.includes(h))){
    e.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        const clone = res.clone();
        caches.open(RUNTIME).then(c => c.put(req, clone)).catch(() => {});
        return res;
      }))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(res => {
      const clone = res.clone();
      caches.open(RUNTIME).then(c => c.put(req, clone)).catch(() => {});
      return res;
    }).catch(() => cached))
  );
});

self.addEventListener("message", e => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});
