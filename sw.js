// Guarda la app en el teléfono para que abra al instante, y muestra las notificaciones
const CACHE = "app-v1";
const BASE = ["./", "manifest.webmanifest", "icon.png"];
const LIBRERIAS = [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
  "https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(BASE).catch(() => {});
    for (const u of LIBRERIAS) await fetch(u, { mode: "no-cors" }).then(r => c.put(u, r)).catch(() => {});
  }));
  self.skipWaiting();
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

const bajar = async (peticion, clave) => {
  const r = await fetch(peticion);
  if (r.ok || r.type === "opaque") await (await caches.open(CACHE)).put(clave, r.clone());
  return r;
};

self.addEventListener("fetch", e => {
  const pedido = e.request, url = new URL(pedido.url);
  if (pedido.method !== "GET") return;
  const propia = url.origin === location.origin;
  if (!propia && url.hostname !== "cdn.jsdelivr.net") return; // los datos los maneja la app
  if (url.searchParams.has("t")) return; // revisión de versión nueva: siempre por internet

  const esPagina = pedido.mode === "navigate";
  const clave = esPagina ? new URL("./", location).href : pedido.url;
  const red = () => bajar(esPagina ? new Request(pedido.url, { cache: "no-store" }) : pedido, clave);
  e.respondWith((async () => {
    const guardado = await caches.match(clave);
    // Versión nueva (?v=): primero internet
    if (esPagina && url.searchParams.has("v")) return red().catch(() => guardado || Response.error());
    if (!guardado) return red();
    e.waitUntil(red().catch(() => {}));
    return guardado;
  })());
});

self.addEventListener("push", e => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(d.titulo || "Maintenance Tools", { body: d.texto || "", icon: "icon.png" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true })
    .then(abiertas => abiertas.length ? abiertas[0].focus() : clients.openWindow("./")));
});
