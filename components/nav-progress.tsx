"use client";

import { useEffect, useState } from "react";

/**
 * Thanh loading trên cùng khi chuyển trang hoặc chờ server action, + khoá nút của form đang gửi (chống bấm 2 lần).
 * Bật: bấm link nội bộ / submit form. Tắt: Next đổi URL (pushState/replaceState sau khi commit), quay lại từ bfcache, hoặc quá 20 giây.
 * Form tự hiển thị trạng thái chờ (useActionState, không điều hướng khi lỗi) gắn data-no-progress.
 */
export function NavProgress() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    let form: HTMLFormElement | null = null;
    let timer = 0;
    const stop = () => {
      clearTimeout(timer);
      form?.removeAttribute("data-pending");
      form = null;
      setOn(false);
    };
    const start = () => {
      clearTimeout(timer);
      timer = window.setTimeout(stop, 20_000);
      setOn(true);
    };

    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      // không xét e.defaultPrevented: next/link luôn preventDefault để tự điều hướng
      const u = new URL(a.href, location.href);
      if (u.origin === location.origin && u.pathname + u.search !== location.pathname + location.search) start();
    };
    const onSubmit = (e: SubmitEvent) => {
      const f = e.target as HTMLFormElement;
      if (f.hasAttribute("data-no-progress")) return;
      form?.removeAttribute("data-pending");
      form = f;
      f.setAttribute("data-pending", "");
      start();
    };
    const onShow = (e: PageTransitionEvent) => e.persisted && stop();

    const { pushState, replaceState } = history;
    history.pushState = function (...args) {
      stop();
      return pushState.apply(this, args);
    };
    history.replaceState = function (...args) {
      stop();
      return replaceState.apply(this, args);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    window.addEventListener("pageshow", onShow);
    return () => {
      history.pushState = pushState;
      history.replaceState = replaceState;
      document.removeEventListener("click", onClick);
      document.removeEventListener("submit", onSubmit);
      window.removeEventListener("pageshow", onShow);
      clearTimeout(timer);
    };
  }, []);

  if (!on) return null;
  return (
    <div role="progressbar" aria-label="Đang tải" className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-blue-200 print:hidden">
      <div className="nav-progress h-full w-1/3 bg-amber-400" />
    </div>
  );
}
