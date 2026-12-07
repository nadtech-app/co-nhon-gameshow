import type { ReactNode } from "react";

export const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-3 text-sm font-semibold text-white active:scale-[.98] disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 active:scale-[.98]";
export const btnSm = "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold";
export const input =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200";
export const label = "mb-1 block text-sm font-medium text-slate-700";

export const formatVnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</section>;
}

export function Title({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <h1 className="mb-3 flex items-center gap-2 text-lg font-bold text-blue-900">
      <i className={`fa-solid ${icon}`} aria-hidden="true" />
      {children}
    </h1>
  );
}

/** Thông báo từ server action (redirect kèm ?ok= / ?err=). */
export function Flash({ ok, err }: { ok?: string; err?: string }) {
  if (!ok && !err) return null;
  return (
    <p
      role="status"
      className={`mb-3 rounded-xl px-3 py-2 text-sm ${err ? "bg-red-50 text-red-800 ring-1 ring-red-200" : "bg-green-50 text-green-800 ring-1 ring-green-200"}`}
    >
      <i className={`fa-solid ${err ? "fa-circle-exclamation" : "fa-circle-check"} mr-1`} aria-hidden="true" />
      {err ?? ok}
    </p>
  );
}

const STATUS: Record<string, [string, string]> = {
  pending: ["Chờ nhận tiền", "bg-amber-100 text-amber-800"],
  confirmed: ["Đã xác nhận", "bg-green-100 text-green-800"],
  paid: ["Đã chi", "bg-green-100 text-green-800"],
  unpaid: ["Chưa chi", "bg-amber-100 text-amber-800"],
  cancelled: ["Đã huỷ", "bg-slate-200 text-slate-600"],
  active: ["Hợp lệ", "bg-blue-100 text-blue-800"],
};

export const statusText = (status: string) => STATUS[status]?.[0] ?? status;

export function Badge({ status }: { status: string }) {
  const [text, cls] = STATUS[status] ?? [status, "bg-slate-100 text-slate-700"];
  return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{text}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-500">{children}</p>;
}

type SP = Promise<Record<string, string | string[] | undefined>>;
/** Lấy 1 tham số query dạng chuỗi. */
export async function param(searchParams: SP, key: string): Promise<string | undefined> {
  const v = (await searchParams)[key];
  return Array.isArray(v) ? v[0] : v;
}

/** Nền banner Tết (dùng cho banner và thanh menu): đặt <TetDeco /> bên trong. */
export const tetBg = "isolate bg-gradient-to-r from-red-700 via-red-600 to-red-700 text-amber-200";
export function TetDeco() {
  return (
    <>
      <i className="fa-solid fa-fan pointer-events-none absolute -z-10 -left-3 -top-3 text-5xl text-amber-300/30" aria-hidden="true" />
      <i className="fa-solid fa-fan pointer-events-none absolute -z-10 -bottom-3 -right-3 text-5xl text-amber-300/30" aria-hidden="true" />
    </>
  );
}

export function TetBanner() {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 text-center shadow ring-2 ring-amber-400 ${tetBg}`}>
      <TetDeco />
      <p className="text-sm font-semibold uppercase tracking-widest text-amber-100">Cổ Nhơn Bồng Sơn</p>
      <p className="mt-1 text-2xl font-extrabold text-amber-300">Tết Đinh Mùi</p>
    </div>
  );
}
