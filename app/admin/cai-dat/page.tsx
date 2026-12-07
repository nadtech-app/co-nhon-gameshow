import { btn, btnSm, Card, Empty, Flash, input, label, param, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { all } from "@/lib/db";
import { DEFAULT_SLOTS, formatDate, SLOT_LABEL, vnToday, type Override } from "@/lib/time";
import { getBanks } from "@/lib/vietqr";
import { deleteOverride, saveAdminBank, saveOverride, saveSeason } from "../actions";

export default async function CaiDatPage({ searchParams }: PageProps<"/admin/cai-dat">) {
  await requireUser("admin");
  const [s, banks, overrides] = await Promise.all([
    getSettings(),
    getBanks(),
    all<Override>("SELECT * FROM session_overrides WHERE date >= ? ORDER BY date, slot", [vnToday()]),
  ]);

  return (
    <>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      <Card>
        <Title icon="fa-building-columns">Tài khoản admin nhận tiền tịch</Title>
        <form action={saveAdminBank} className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="bank_bin" className={label}>
              Ngân hàng
            </label>
            <select id="bank_bin" name="bank_bin" defaultValue={s.admin_bank_bin ?? ""} required className={input}>
              <option value="">— Chọn —</option>
              {banks.map((b) => (
                <option key={b.bin} value={b.bin}>
                  {b.shortName} — {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="account_no" className={label}>
              Số tài khoản
            </label>
            <input id="account_no" name="account_no" defaultValue={s.admin_account_no} inputMode="numeric" required className={input} />
          </div>
          <div>
            <label htmlFor="account_name" className={label}>
              Chủ tài khoản
            </label>
            <input id="account_name" name="account_name" defaultValue={s.admin_account_name} className={input} />
          </div>
          <button className={`${btn} sm:col-span-3`}>Lưu tài khoản</button>
        </form>
      </Card>

      <Card>
        <Title icon="fa-calendar-days">Mùa gameshow</Title>
        <form action={saveSeason} className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="season_start" className={label}>
              Bắt đầu
            </label>
            <input id="season_start" name="season_start" type="date" defaultValue={s.season_start} required className={input} />
          </div>
          <div>
            <label htmlFor="season_end" className={label}>
              Kết thúc
            </label>
            <input id="season_end" name="season_end" type="date" defaultValue={s.season_end} required className={input} />
          </div>
          <button className={`${btn} col-span-2`}>Lưu mùa</button>
        </form>
      </Card>

      <Card>
        <Title icon="fa-clock">Đổi giờ đợt theo ngày</Title>
        <p className="mb-3 text-xs text-slate-500">
          Mặc định: Sáng {DEFAULT_SLOTS.S.start}–{DEFAULT_SLOTS.S.end}, Chiều {DEFAULT_SLOTS.C.start}–{DEFAULT_SLOTS.C.end}. Chỉ ngày được đổi mới khác mặc định.
        </p>
        <form action={saveOverride} className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
          <input name="date" type="date" required defaultValue={vnToday()} className={`${input} col-span-2 sm:col-span-1`} aria-label="Ngày" />
          <select name="slot" className={input} aria-label="Buổi">
            <option value="S">Sáng</option>
            <option value="C">Chiều</option>
          </select>
          <input name="start" type="time" required className={input} aria-label="Giờ mở" />
          <input name="end" type="time" required className={input} aria-label="Giờ đóng" />
          <button className={`${btn} col-span-2 sm:col-span-1`}>Lưu</button>
        </form>
        {overrides.length ? (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {overrides.map((o) => (
              <li key={`${o.date}${o.slot}`} className="flex items-center justify-between py-2">
                <span>
                  {formatDate(o.date)} · {SLOT_LABEL[o.slot]} {o.start}–{o.end}
                </span>
                <form action={deleteOverride}>
                  <input type="hidden" name="date" value={o.date} />
                  <input type="hidden" name="slot" value={o.slot} />
                  <button className={`${btnSm} text-red-700`} aria-label="Xoá">
                    <i className="fa-solid fa-trash" aria-hidden="true" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Chưa đổi giờ ngày nào</Empty>
        )}
      </Card>
    </>
  );
}
