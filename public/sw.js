self.addEventListener("push", (event) => {
  let payload = {
    title: "Ras Jebel Digital",
    body: "Rappel de prière",
    url: "/prieres",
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
      tag: payload.tag || "prayer-reminder",
      data: { url: payload.url || "/prieres" },
      renotify: false,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/prieres";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => client.url.includes("/prieres"));
      if (existing) {
        return existing.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});
