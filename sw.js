// Rede primeiro (sempre a versão mais nova); sem internet, usa a cópia guardada.
const CACHE = "faturas-v282";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || (u.origin !== location.origin && !/gstatic\.com|googleapis\.com\/css|fonts\.gstatic|cdnjs\.cloudflare\.com/.test(u.host))) return;
  if (/firestore|identitytoolkit|securetoken/.test(u.host)) return;
  const mesmo = u.origin === location.origin;
  // navegação não aceita opções extras: monta um pedido novo pela URL, sempre conferindo com o servidor
  const req = mesmo ? new Request(u.href, { cache: "no-cache", credentials: "same-origin" }) : e.request;
  e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match("./"))));
});
// Avisos (web push): o robô "Avisos do Financeiro" manda {title, body, n}; o Android mostra a bolinha no ícone junto com a notificação.
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (er) { d = { title: "Financeiro Casagrande", body: e.data ? e.data.text() : "" }; }
  const n = +d.n || 0;
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || "Financeiro Casagrande", { body: d.body || "", icon: "icon-192-v2.png", badge: "icon-192-v2.png", tag: d.tag || "financeiro", renotify: true, data: { url: "./#avisos" } }),
    n && self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge(n).catch(() => {}) : Promise.resolve()
  ]));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => { for (const c of cs) if ("focus" in c) return c.focus(); return self.clients.openWindow("./"); }));
});
