"use client";

import { LoadingOverlay } from "@/components/loading-overlay";
import { useActionState, useState } from "react";
import { AnimalAmountGrid } from "@/components/animal-amount-grid";
import { ImageInput } from "@/components/image-input";
import { btn, formatVnd } from "@/components/ui";
import { MIN_ANIMALS_FOR_COMMISSION } from "@/lib/settlement";
import { submitTich, type TichState } from "../actions";

/** Lưới 36 con như tờ tịch giấy: nhập tiền (nghìn đồng) cho từng con, tự cộng tổng. */
export function TichForm({ initial, paid }: { initial: Record<number, string>; paid: number[] }) {
  const [state, action, pending] = useActionState<TichState, FormData>(submitTich, {});
  const [values, setValues] = useState<Record<number, string>>(initial);
  const amount = (v: string) => Math.round(Number(v) * 1000) || 0;
  const total = Object.values(values).reduce((a, v) => a + amount(v), 0);
  const count = Object.keys(values).filter((n) => amount(values[Number(n)]) > 0).length;
  // Cả đợt = con đã nộp ∪ con trên tịch này.
  const sessionCount = new Set([...paid, ...Object.keys(values).filter((n) => amount(values[Number(n)]) > 0).map(Number)]).size;

  return (
    <form action={action} data-no-progress className="space-y-3">
      {pending && <LoadingOverlay />}
      <p className="text-xs text-slate-500">Gõ tiền theo nghìn đồng: gõ 40 nghĩa là 40.000đ. Con nào không có thì để trống.</p>
      <AnimalAmountGrid values={values} onChange={(n, v) => setValues((o) => ({ ...o, [n]: v }))} />

      <ImageInput name="photo" required label="Bấm vào đây để chụp ảnh tờ tịch (bắt buộc)" />

      <div className="rounded-2xl bg-blue-900 p-3 text-white">
        <div className="flex items-center justify-between text-sm">
          <span>{count}/36 con</span>
          <span className="shrink-0 text-lg font-bold">{formatVnd(total)}</span>
        </div>
        {paid.length > 0 && <p className="mt-1 text-xs text-blue-100">Tính cả tịch đã nộp trong đợt: {sessionCount}/36 con</p>}
        {sessionCount < MIN_ANIMALS_FOR_COMMISSION && (
          <p role="status" className="mt-2 rounded-lg bg-amber-400 px-2 py-1 text-sm font-semibold text-amber-950">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /> Cần từ {MIN_ANIMALS_FOR_COMMISSION} con trở lên mới được hoa hồng
          </p>
        )}
        <label className="mt-2 flex items-center gap-2 text-base font-semibold">
          <input type="checkbox" name="agree" required className="size-5 accent-amber-400" /> Tôi đã kiểm tra và đồng ý
        </label>
        {state.error && <p className="mt-2 rounded-lg bg-red-500/30 px-2 py-1 text-sm">{state.error}</p>}
        <button disabled={pending || total <= 0} className={`${btn.replace("bg-blue-900 text-white", "bg-white text-blue-900").replace("text-sm", "text-[24px]")} mt-2 w-full`}>
          <i className={`fa-solid ${pending ? "fa-spinner fa-spin" : "fa-qrcode"}`} aria-hidden="true" />
          {pending ? "Đang nộp…" : `Nộp tịch ${formatVnd(total)}`}
        </button>
      </div>
    </form>
  );
}
