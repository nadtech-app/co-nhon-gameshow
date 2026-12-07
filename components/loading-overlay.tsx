/** Màn chờ toàn trang: spinner giữa màn hình + nền mờ che lại để chặn thao tác lặp. */
export function LoadingOverlay() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Đang tải"
      className="fixed inset-0 z-[100] flex cursor-progress items-center justify-center bg-white/40 backdrop-blur-sm print:hidden"
    >
      <span className="size-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-900" />
      <span className="sr-only">Đang tải…</span>
    </div>
  );
}
