"use client";

import { ANIMALS } from "@/lib/animals";
import { MAX_K } from "@/lib/money";

/** Lưới 36 con, mỗi con 1 ô nhập tiền (nghìn đồng), tên input `a{n}`. Dùng cho nộp tịch và mua. */
export function AnimalAmountGrid({
  values,
  onChange,
  selected,
  onSelect,
}: {
  values: Record<number, string>;
  onChange: (n: number, v: string) => void;
  selected?: number;
  onSelect?: (n: number) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
      {ANIMALS.map((a) => (
        <label key={a.n} className={`rounded-xl p-1.5 ${values[a.n] ? "bg-blue-50" : "bg-white"} ${
            selected === a.n ? "ring-2 ring-blue-900" : values[a.n] ? "ring-1 ring-blue-300" : "ring-1 ring-slate-200"
          }`}>
          <span className="flex items-baseline gap-1">
            <span className="text-sm font-bold text-blue-900">{String(a.n).padStart(2, "0")}</span>
            <span className="truncate text-[10px] leading-tight text-slate-600">{a.name}</span>
          </span>
          <span className="block truncate text-sm font-bold leading-tight text-slate-900">{a.animal}</span>
          <input
            name={`a${a.n}`}
            type="number"
            inputMode="decimal"
            min="0"
            max={MAX_K}
            step="any"
            value={values[a.n] ?? ""}
            onChange={(e) => e.target.value.replace(/\D/g, "").length <= 6 && onChange(a.n, e.target.value)}
            onFocus={() => onSelect?.(a.n)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-1.5 py-1.5 text-right text-base"
            aria-label={`Tiền con ${a.n} ${a.name}`}
          />
        </label>
      ))}
    </div>
  );
}

export const gridTotal = (values: Record<number, string>) =>
  Object.values(values).reduce((s, v) => s + (Math.round(Number(v) * 1000) || 0), 0);
