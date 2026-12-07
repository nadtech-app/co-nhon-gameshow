"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { savePushToken } from "@/app/push/actions";
import { FIREBASE_CDN, FIREBASE_WEB_CONFIG } from "@/lib/firebase-web";

// Firebase compat SDK từ CDN (luật dự án): khai báo tối thiểu phần dùng tới.
type Payload = { data?: Record<string, string> };
type Messaging = { getToken(o: { serviceWorkerRegistration: ServiceWorkerRegistration }): Promise<string>; onMessage(cb: (p: Payload) => void): void };
declare global {
  interface Window {
    firebase?: { apps: unknown[]; initializeApp(c: object): void; messaging(): Messaging };
  }
}

const loadScript = (src: string) =>
  new Promise<void>((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const s = Object.assign(document.createElement("script"), { src, async: false, onload: () => res(), onerror: rej });
    document.head.appendChild(s);
  });

let listening = false;
/** Đăng ký SW + lấy token + lưu Firestore cho tài khoản đang đăng nhập + nghe thông báo khi tab đang mở. Mọi lỗi chỉ trả false. */
async function enablePush(): Promise<boolean> {
  try {
    await loadScript(`${FIREBASE_CDN}/firebase-app-compat.min.js`);
    await loadScript(`${FIREBASE_CDN}/firebase-messaging-compat.min.js`);
    const fb = window.firebase!;
    if (!fb.apps.length) fb.initializeApp(FIREBASE_WEB_CONFIG);
    const q = new URLSearchParams({ cdn: FIREBASE_CDN, config: JSON.stringify(FIREBASE_WEB_CONFIG) });
    const reg = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${q}`);
    await navigator.serviceWorker.ready;
    const messaging = fb.messaging();
    const token = await messaging.getToken({ serviceWorkerRegistration: reg });
    // Lưu lại mỗi lần vào app (kể cả đổi tài khoản trên cùng máy) để Firestore luôn trỏ đúng người.
    if (!token || !(await savePushToken(token))) return false;
    document.cookie = `fcm_token=${token}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    if (!listening) {
      messaging.onMessage(({ data = {} }) => {
        reg.showNotification(data.title || "Cổ Nhơn", { body: data.body, tag: data.tag || undefined, data: { link: data.link || "/" } });
      });
      listening = true;
    }
    return true;
  } catch (e) {
    console.warn("[push] không bật được thông báo", e);
    return false;
  }
}

/** Gắn vào nút Đăng nhập: xin quyền thông báo ngay trong cú bấm (Safari bắt buộc có thao tác), tối đa 10 giây rồi đăng nhập tiếp. */
export function askPushOnLogin(e: MouseEvent<HTMLButtonElement>) {
  const form = e.currentTarget.form;
  if (!("Notification" in window) || Notification.permission !== "default" || !form?.checkValidity()) return;
  e.preventDefault();
  Promise.race([Notification.requestPermission(), new Promise((r) => setTimeout(r, 10_000))])
    .catch(() => {})
    .finally(() => form.requestSubmit());
}

/** Nút chuông ở header: vào app là tự lấy + lưu token nếu đã cho phép; chưa thì bấm để xin quyền. */
export function PushRegister() {
  const [state, setState] = useState<"hidden" | "ask" | "on" | "denied" | "error">("hidden");

  useEffect(() => {
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc quyền trình duyệt 1 lần khi mount
    if (Notification.permission === "denied") return setState("denied");
    if (Notification.permission === "default") return setState("ask");
    enablePush().then((ok) => setState(ok ? "on" : "error"));
  }, []);

  if (state === "hidden") return null;
  const icon = { ask: "fa-bell", on: "fa-bell", denied: "fa-bell-slash", error: "fa-triangle-exclamation" }[state];
  const title = {
    ask: "Bật thông báo",
    on: "Đang nhận thông báo",
    denied: "Trình duyệt đang chặn thông báo — mở cài đặt trang để cho phép",
    error: "Chưa bật được thông báo — bấm để thử lại",
  }[state];
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={state === "on" || state === "denied"}
      onClick={async () => {
        if ((await Notification.requestPermission()) !== "granted") return setState("denied");
        setState((await enablePush()) ? "on" : "error");
      }}
      className={`relative rounded-lg p-2 ${state === "on" ? "text-blue-100" : "text-amber-300"}`}
    >
      <i className={`fa-solid ${icon}`} aria-hidden="true" />
      {state === "ask" && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-400" />}
    </button>
  );
}
