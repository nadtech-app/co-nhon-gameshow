"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { exportTables } from "@/components/export-button";

/**
 * Trang tịch tự refresh; thấy tịch mới nộp (id lớn hơn lần trước, kể cả chưa xác nhận) → tự tải Excel trang.
 * Lần đầu mở trên máy này chỉ ghi mốc, không tải.
 */
export function AutoExportNewTich({ userId, maxId, fileName }: { userId: number; maxId: number; fileName: string }) {
  const pathname = usePathname();
  useEffect(() => {
    const KEY = `tich-max-id-${userId}`; // mỗi tài khoản 1 mốc: admin và moderator thấy phạm vi khác nhau
    const seen = localStorage.getItem(KEY);
    if (seen !== null && maxId <= Number(seen)) return;
    localStorage.setItem(KEY, String(maxId));
    if (seen !== null) exportTables(pathname, fileName).catch(() => {});
  }, [userId, maxId, fileName, pathname]);
  return null;
}
