"use client";

import type { ReactNode } from "react";

/** Nút submit có hỏi lại trước khi gửi (thao tác khó hoàn tác). */
export function ConfirmButton({ message, className, children }: { message: string; className: string; children: ReactNode }) {
  return (
    <button type="submit" className={className} onClick={(e) => !confirm(message) && e.preventDefault()}>
      {children}
    </button>
  );
}
