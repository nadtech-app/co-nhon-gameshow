"use client";

import { btn } from "@/components/ui";

const SHEETJS = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";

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

/** Xuất các bảng có data-sheet trong trang thành 1 file .xlsx, mỗi bảng 1 sheet. */
export function ExportButton({ filename }: { filename: string }) {
  async function onClick() {
    const XLSX = await loadSheetJs();
    const wb = XLSX.utils.book_new();
    document.querySelectorAll<HTMLTableElement>("table[data-sheet]").forEach((t) => {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.table_to_sheet(t, { raw: true }), t.dataset.sheet!);
    });
    XLSX.writeFile(wb, filename);
  }
  return (
    <button type="button" onClick={onClick} className={btn}>
      <i className="fa-solid fa-file-excel" aria-hidden="true" /> Xuất Excel
    </button>
  );
}
