"use client";

import { useState } from "react";
import { AnimalAmountGrid, gridTotal } from "@/components/animal-amount-grid";
import { ANIMALS } from "@/lib/animals";
import { btn, formatVnd, input, label } from "@/components/ui";
import { addBetLog } from "../actions";

/** 1 người chơi mua nhiều con: nhập tiền ngay trên ô từng con, lưu 1 lần. */
export function BetForm() {
  const [values, setValues] = useState<Record<number, string>>({});
  const [selected, setSelected] = useState<number>();
  const total = gridTotal(values);
  const count = Object.values(values).filter((v) => Number(v) > 0).length;

  return (
    <form action={addBetLog} onReset={() => (setValues({}), setSelected(undefined))} className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="player_name" className={label}>
            Tên người mua
          </label>
          <input id="player_name" name="player_name" placeholder="Không bắt buộc" className={input} />
        </div>
        <div>
          <label htmlFor="player_phone" className={label}>
            Số điện thoại
          </label>
          <input id="player_phone" name="player_phone" type="tel" inputMode="numeric" placeholder="Không bắt buộc" className={input} />
        </div>
      </div>
      <p className="text-xs text-slate-500">Chạm vào con khách mua, rồi bấm nhanh 10K, 20K, 50K, 100K hoặc tự gõ tiền (gõ 40 = 40.000đ). Con nào không mua thì để trống.</p>
      <AnimalAmountGrid values={values} onChange={(n, v) => setValues((o) => ({ ...o, [n]: v }))} selected={selected} onSelect={setSelected} />
      <div className="rounded-2xl bg-blue-900 p-3 text-white">
        <div className="flex items-center justify-between text-sm">
          <span>{count} con</span>
          <span className="text-lg font-bold">{formatVnd(total)}</span>
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="min-w-0 flex-1 truncate text-xs text-blue-100">
            {selected ? `${String(selected).padStart(2, "0")} ${ANIMALS[selected - 1].name}` : "Chạm vào một con trước"}
          </span>
          {[10, 20, 50, 100].map((k) => (
            <button
              key={k}
              type="button"
              disabled={!selected}
              // giữ focus ở ô con đang nhập
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => selected && setValues((o) => ({ ...o, [selected]: String(k) }))}
              className="rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/40 active:bg-white active:text-blue-900 disabled:opacity-40"
            >
              {k}K
            </button>
          ))}
        </div>
        <button disabled={!total} className={`${btn.replace("bg-blue-900 text-white", "bg-white text-blue-900").replace("text-sm", "text-[24px]")} mt-2 w-full disabled:opacity-40`}>
          <i className="fa-solid fa-cart-shopping" aria-hidden="true" /> Bán
        </button>
      </div>
    </form>
  );
}
