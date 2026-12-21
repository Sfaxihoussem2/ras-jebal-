self.addEventListener("push", (event) => {
  let payload = {
    title: "Ras Jebel Digital",
    body: "Nouvelle notification",
    url: "/compte/notifications",
  };
  if (event.data) {
    try {
      payload = { ...payload, ...event.data.json() };
    } catch {
      payload.body = event.data.text();
    }
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/rj-digital-icon.svg",
      badge: "/rj-digital-icon.svg",
      tag: payload.tag || "rj-notification",
      data: { url: payload.url || "/compte/notifications" },
      renotify: false,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/compte/notifications";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => new URL(client.url).pathname === new URL(url, self.location.origin).pathname);
      if (existing) {
        return existing.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});
