// Service worker FCM: hiện thông báo khi tab đóng/ẩn. Cấu hình truyền qua query (?config=...) từ components/push-register.tsx.
const params = new URL(self.location.href).searchParams;
importScripts(`${params.get("cdn")}/firebase-app-compat.min.js`, `${params.get("cdn")}/firebase-messaging-compat.min.js`);
firebase.initializeApp(JSON.parse(params.get("config")));
const messaging = firebase.messaging();

// Gửi dạng data-only để tự hiện thông báo (đồng nhất trên mọi trình duyệt).
messaging.onBackgroundMessage((p) => {
  const d = p.data || {};
  return self.registration.showNotification(d.title || "Cổ Nhơn", { body: d.body, data: { link: d.link || "/" }, tag: d.tag });
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const link = e.notification.data?.link || "/";
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const w = list.find((c) => new URL(c.url).origin === self.location.origin);
      return w ? w.focus().then((c) => c.navigate(link)) : clients.openWindow(link);
    }),
  );
});
