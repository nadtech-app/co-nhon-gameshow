"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, icon, children, exact, variant }: { href: string; icon: string; children: string; exact?: boolean; variant: "bottom" | "side" }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(`${href}/`);
  if (variant === "bottom")
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? "text-blue-900" : "text-slate-500"}`}
      >
        <i className={`fa-solid ${icon} text-lg`} aria-hidden="true" />
        {children}
      </Link>
    );
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${active ? "bg-amber-300 text-red-800" : "text-amber-100 hover:bg-white/10"}`}
    >
      <i className={`fa-solid ${icon} w-4 text-center`} aria-hidden="true" />
      {children}
    </Link>
  );
}
