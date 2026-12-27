self.addEventListener("push", e => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(d.titulo || "Maintenance Tools", { body: d.texto || "", icon: "icon.png" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true })
    .then(abiertas => abiertas.length ? abiertas[0].focus() : clients.openWindow("./")));
});
