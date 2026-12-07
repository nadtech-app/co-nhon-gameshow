"use client";

import { useActionState, useState } from "react";
import { ImageInput } from "@/components/image-input";
import { btn, formatVnd } from "@/components/ui";
import { ANIMALS } from "@/lib/animals";
import { submitTich, type TichState } from "../actions";

/** Lưới 36 con như tờ tịch giấy: nhập tiền (nghìn đồng) cho từng con, tự cộng tổng. */
export function TichForm() {
  const [state, action, pending] = useActionState<TichState, FormData>(submitTich, {});
  const [values, setValues] = useState<Record<number, string>>({});
  const amounts = Object.values(values).map((v) => Math.round(Number(v) * 1000) || 0);
  const total = amounts.reduce((a, b) => a + b, 0);
  const count = amounts.filter((a) => a > 0).length;

  return (
    <form action={action} data-no-progress className="space-y-3">
      <p className="text-xs text-slate-500">Nhập số tiền theo nghìn đồng (vd 40 = 40.000đ). Bỏ trống con không cược.</p>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {ANIMALS.map((a) => (
          <label key={a.n} className={`rounded-xl p-1.5 ring-1 ${values[a.n] ? "bg-blue-50 ring-blue-300" : "bg-white ring-slate-200"}`}>
            <span className="flex items-baseline gap-1">
              <span className="text-sm font-bold text-blue-900">{String(a.n).padStart(2, "0")}</span>
              <span className="truncate text-[10px] leading-tight text-slate-600">{a.name}</span>
            </span>
            <span className="block truncate text-[10px] text-slate-500">{a.animal}</span>
            <input
              name={`a${a.n}`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={values[a.n] ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, [a.n]: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-1.5 py-1.5 text-right text-base"
              aria-label={`Tiền con ${a.n} ${a.name}`}
            />
          </label>
        ))}
      </div>

      <ImageInput name="photo" required label="Chụp ảnh tờ tịch (bắt buộc)" />

      <div className="sticky bottom-20 rounded-2xl bg-blue-900 p-3 text-white shadow-lg">
        <div className="flex items-center justify-between text-sm">
          <span>
            {count}/36 con {count < 20 && <span className="text-amber-300">(dưới 20 con: không có hoa hồng)</span>}
          </span>
          <span className="shrink-0 text-lg font-bold">{formatVnd(total)}</span>
        </div>
        {state.error && <p className="mt-2 rounded-lg bg-red-500/30 px-2 py-1 text-sm">{state.error}</p>}
        <button disabled={pending || total <= 0} className={`${btn.replace("bg-blue-900 text-white", "bg-white text-blue-900")} mt-2 w-full`}>
          <i className={`fa-solid ${pending ? "fa-spinner fa-spin" : "fa-qrcode"}`} aria-hidden="true" />
          {pending ? "Đang nộp…" : `Nộp tịch & lấy mã QR ${formatVnd(total)}`}
        </button>
      </div>
    </form>
  );
}
