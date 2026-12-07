"use client";

import { btn } from "./ui";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${btn} shrink-0`}>
      <i className="fa-solid fa-print" aria-hidden="true" /> In / Lưu PDF
    </button>
  );
}
