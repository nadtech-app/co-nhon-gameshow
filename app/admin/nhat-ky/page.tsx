import { Card, input, label, param, Title } from "@/components/ui";
import { requireUser, STAFF } from "@/lib/auth";
import { vnToday } from "@/lib/time";
import { LiveLog } from "./live-log";

export default async function NhatKyPage({ searchParams }: PageProps<"/admin/nhat-ky">) {
  const u = await requireUser(STAFF);
  const d = await param(searchParams, "date");
  const date = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : vnToday();
  return (
    <Card>
      <Title icon="fa-satellite-dish">Nhật ký đại lý (realtime)</Title>
      <form className="mb-3 flex items-end gap-2">
        <div>
          <label htmlFor="date" className={label}>
            Ngày
          </label>
          <input id="date" name="date" type="date" defaultValue={date} className={input} />
        </div>
        <button className="rounded-lg bg-slate-100 px-3 py-3 text-sm font-semibold">Xem</button>
      </form>
      <LiveLog key={date} date={date} canDelete={u.role === "admin"} />
    </Card>
  );
}
