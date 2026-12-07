"use client";

import { useState } from "react";
import { ANIMALS } from "@/lib/animals";

/** Lưới 36 con, chọn 1 con (radio). Dùng cho ghi cược và công bố kết quả. */
export function AnimalPicker({ name, defaultValue, required = true }: { name: string; defaultValue?: number; required?: boolean }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <fieldset className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
      <legend className="sr-only">Chọn con vật</legend>
      {ANIMALS.map((a) => (
        <label
          key={a.n}
          className={`flex cursor-pointer flex-col items-center rounded-xl px-1 py-2 text-center ring-1 ${
            value === a.n ? "bg-blue-900 text-white ring-blue-900" : "bg-white text-slate-800 ring-slate-200"
          }`}
        >
          <input type="radio" name={name} value={a.n} required={required} checked={value === a.n} onChange={() => setValue(a.n)} className="sr-only" />
          <span className="text-base font-bold leading-none">{String(a.n).padStart(2, "0")}</span>
          <span className="mt-1 text-[10px] leading-tight">{a.name}</span>
          <span className={`text-[10px] leading-tight ${value === a.n ? "text-blue-100" : "text-slate-500"}`}>{a.animal}</span>
        </label>
      ))}
    </fieldset>
  );
}
