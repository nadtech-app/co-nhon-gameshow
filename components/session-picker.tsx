import { btnSm, input } from "./ui";

/** Form GET chọn ngày + buổi → ?session=YYYY-MM-DD_S */
export function SessionPicker({ date, slot, withAll }: { date: string; slot: string; withAll?: boolean }) {
  return (
    <form className="mb-3 flex gap-2">
      <input type="date" name="date" defaultValue={date} className={`${input} py-2`} aria-label="Ngày" />
      <select name="slot" defaultValue={slot} className={`${input} w-32 py-2`} aria-label="Buổi">
        <option value="S">Sáng</option>
        <option value="C">Chiều</option>
        {withAll && <option value="">Cả ngày</option>}
      </select>
      <button className={`${btnSm} bg-blue-900 text-white`} aria-label="Xem">
        <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
      </button>
    </form>
  );
}
