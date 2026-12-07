"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LoadingOverlay } from "@/components/loading-overlay";

const SHEETJS = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
const SELECTOR = "table[data-sheet]";

type XLSX = {
  utils: { book_new(): unknown; table_to_sheet(t: HTMLElement, o?: object): unknown; book_append_sheet(b: unknown, s: unknown, n: string): void };
  writeFile(b: unknown, name: string): void;
};

function loadSheetJs(): Promise<XLSX> {
  const w = window as unknown as { XLSX?: XLSX };
  if (w.XLSX) return Promise.resolve(w.XLSX);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SHEETJS;
    s.onload = () => resolve(w.XLSX!);
    s.onerror = () => reject(new Error("Không tải được thư viện Excel"));
    document.head.appendChild(s);
  });
}

/** Tên sheet Excel: ≤ 31 ký tự, không có : \ / ? * [ ], không trùng. */
export function sheetName(name: string, used: Set<string>) {
  const base = (name.replace(/[:\\/?*[\]]/g, "-").trim() || "Sheet").slice(0, 28);
  let n = base;
  for (let i = 2; used.has(n.toLowerCase()); i++) n = `${base} ${i}`;
  used.add(n.toLowerCase());
  return n;
}

/** Xuất mọi bảng data-sheet trong trang ra 1 file .xlsx (mỗi bảng 1 sheet). */
export async function exportTables(pathname: string, fileName?: string) {
  const XLSX = await loadSheetJs();
  const tables = [...document.querySelectorAll<HTMLTableElement>(SELECTOR)];
  const wb = XLSX.utils.book_new();
  const used = new Set<string>();
  for (const t of tables) XLSX.utils.book_append_sheet(wb, XLSX.utils.table_to_sheet(t, { raw: true }), sheetName(t.dataset.sheet!, used));
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  XLSX.writeFile(wb, fileName ?? tables[0]?.dataset.file ?? `${pathname.split("/").filter(Boolean).join("_") || "trang-chu"}_${today}.xlsx`);
}

/**
 * Nút xuất Excel dùng chung ở layout: gom mọi bảng có data-sheet trong trang (mỗi bảng 1 sheet).
 * Trang không có bảng nào → không hiện nút. Tên file lấy từ data-file của bảng đầu, mặc định theo đường dẫn.
 */
export function ExportButton({ className }: { className: string }) {
  const pathname = usePathname();
  const [has, setHas] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const check = () => setHas(!!document.querySelector(SELECTOR));
    check();
    const obs = new MutationObserver(check); // trang stream/đổi bộ lọc mà không đổi pathname
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [pathname]);

  async function onClick() {
    setBusy(true);
    try {
      await exportTables(pathname);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!has) return null;
  return (
    <>
      {busy && <LoadingOverlay />}
      <button type="button" onClick={onClick} disabled={busy} className={className}>
        <i className="fa-solid fa-file-excel" aria-hidden="true" /> Xuất Excel
      </button>
    </>
  );
}
