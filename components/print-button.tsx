"use client";

import { btn } from "./ui";

export function PrintButton({ label = "In / Lưu PDF", className = "" }: { label?: string; className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={`${className ? btn.replace("bg-blue-900 text-white", "") : btn} shrink-0 ${className}`}>
      <i className="fa-solid fa-print" aria-hidden="true" /> {label}
    </button>
  );
}
