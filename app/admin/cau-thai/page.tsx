import { ExportTable } from "@/components/export-table";
import { btnSm, Card, Flash, input, param, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { saveCauThai } from "../actions";

export default async function CauThaiPage({ searchParams }: PageProps<"/admin/cau-thai">) {
  const [, rows] = await Promise.all([
    requireUser("admin"),
    all<{ id: number; content: string }>("SELECT id, content FROM cau_thai ORDER BY id"),
  ]);
  return (
    <Card>
      <Title icon="fa-scroll">Ngân hàng câu thai (50 câu)</Title>
      <Flash ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />
      <p className="mb-3 text-xs text-slate-500">Gán câu cho từng đợt ở trang Kết quả.</p>
      <ExportTable sheet="Câu thai" head={["Câu số", "Nội dung"]} rows={rows.map((r) => [r.id, r.content])} />
      <div className="space-y-3">
        {rows.map((r) => (
          <form key={r.id} id={`cau-${r.id}`} action={saveCauThai} className="flex items-start gap-2">
            <input type="hidden" name="id" value={r.id} />
            <span className="w-8 shrink-0 pt-3 text-right text-sm font-bold text-blue-900">{r.id}</span>
            <textarea name="content" defaultValue={r.content} rows={2} placeholder="Câu thai lục bát…" className={`${input} text-sm`} aria-label={`Câu ${r.id}`} />
            <button className={`${btnSm} mt-2 bg-blue-900 text-white`} aria-label={`Lưu câu ${r.id}`}>
              <i className="fa-solid fa-check" aria-hidden="true" />
            </button>
          </form>
        ))}
      </div>
    </Card>
  );
}
