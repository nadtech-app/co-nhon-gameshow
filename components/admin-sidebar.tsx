"use client";

import { useState, type ReactNode } from "react";
import { TetDeco, tetBg } from "./ui";

const BRAND = (
  <p className="font-semibold">
    <i className="fa-solid fa-dragon mr-1" aria-hidden="true" /> Cổ Nhơn · Admin
  </p>
);

// Sidebar cố định bên trái từ md trở lên; mobile thành drawer mở bằng nút hamburger.
export function AdminSidebar({ links, actions }: { links: ReactNode; actions: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside
        className={`${tetBg} fixed inset-y-0 left-0 z-30 w-60 overflow-x-hidden overflow-y-auto transition-transform md:translate-x-0 print:hidden ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <TetDeco />
        <div className="flex items-center justify-between px-4 py-3">
          {BRAND}
          <button onClick={() => setOpen(false)} className="rounded-lg p-2 md:hidden" aria-label="Đóng menu">
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
        {/* bấm link nào cũng đóng drawer (mobile) */}
        <nav onClick={() => setOpen(false)} className="space-y-1 px-3 pb-4">
          {links}
        </nav>
      </aside>
      {open && <div onClick={() => setOpen(false)} className="fixed inset-0 z-20 bg-black/40 md:hidden" aria-hidden="true" />}
      <header className={`${tetBg} sticky overflow-hidden top-0 z-10 flex items-center gap-2 px-4 py-2 md:ml-60 print:hidden`}>
        <TetDeco />
        <button onClick={() => setOpen(true)} className="-ml-2 rounded-lg p-2 md:hidden" aria-label="Mở menu" aria-expanded={open}>
          <i className="fa-solid fa-bars" aria-hidden="true" />
        </button>
        <div className="md:hidden">{BRAND}</div>
        <div className="ml-auto">{actions}</div>
      </header>
    </>
  );
}
