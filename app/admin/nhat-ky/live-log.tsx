"use client";

import { useEffect, useState } from "react";
import { ExportTable } from "@/components/export-table";
import { deleteLog } from "../actions";
import { animalLabel, linesLabel } from "@/lib/animals";
import { formatVnd } from "@/lib/money";
import type { AgentEvent } from "@/lib/firestore";

type Doc = { id: string; agent_code: string; agent_name: string; events?: (AgentEvent & { at: string })[] };

const TYPE: Record<AgentEvent["type"], [string, string]> = {
  bet: ["Bán", "bg-green-100 text-green-800"],
  delete_bet: ["Xoá lượt mua", "bg-red-100 text-red-800"],
  edit_code: ["Sửa mã", "bg-amber-100 text-amber-800"],
  tich: ["Nộp tịch", "bg-blue-100 text-blue-800"],
  bank_in: ["Tiền vào", "bg-emerald-100 text-emerald-800"],
};

/** Nghe SSE /admin/nhat-ky/stream. Lỗi chỉ hiện trạng thái, không ảnh hưởng trang khác. */
export function LiveLog({ date, canDelete }: { date: string; canDelete: boolean }) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [status, setStatus] = useState<"connecting" | "live" | "error">("connecting");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const es = new EventSource(`/admin/nhat-ky/stream?date=${date}`);
    es.addEventListener("logs", (e) => {
      setDocs(JSON.parse(e.data));
      setStatus("live");
    });
    es.addEventListener("fail", (e) => {
      setMsg(JSON.parse(e.data));
      setStatus("error");
    });
    es.onerror = () => setStatus((s) => (s === "live" ? "connecting" : s)); // EventSource tự nối lại
    return () => es.close();
  }, [date]);

  const rows = docs
    .flatMap((d) => (d.events ?? []).map((e) => ({ ...e, docId: d.id, agent: `${d.agent_code} · ${d.agent_name}` })))
    .sort((a, b) => b.at.localeCompare(a.at));

  const detail = (r: (typeof rows)[number]) =>
    r.type === "bank_in"
      ? `${formatVnd(r.amount)} · "${r.content}" · ${r.status === "matched" ? "Đã khớp tịch" : r.note ?? "Chưa khớp"}`
      : r.type === "edit_code"
      ? `Mã ${r.numbers} → ${r.player_name} (${r.player_phone})`
      : r.type === "tich"
      ? `Mã GD ${r.txn_id} · ${linesLabel(r.lines)} · ${formatVnd(r.amount)}`
      : `${r.player_name}${r.type === "bet" ? ` (${r.player_phone})` : ""} · ${r.lines ? linesLabel(r.lines) : animalLabel((r as unknown as { animal: number }).animal) /* event cũ trước 0004 */} · ${formatVnd(r.amount)}`;
  const time = (at: string) => new Date(at).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

  async function remove(docId: string, at: string, type: string) {
    if (!confirm("Xoá dòng log này?")) return;
    const err = await deleteLog(docId, at, type);
    if (err) alert(`Xoá không được: ${err}`);
  }

  return (
    <>
      <p className="mb-2 text-xs" role="status">
        {status === "live" && <span className="text-green-700"><i className="fa-solid fa-circle mr-1 text-[8px]" aria-hidden="true" />Đang cập nhật trực tiếp</span>}
        {status === "connecting" && <span className="text-slate-500"><i className="fa-solid fa-spinner fa-spin mr-1" aria-hidden="true" />Đang kết nối…</span>}
        {status === "error" && <span className="text-red-700"><i className="fa-solid fa-triangle-exclamation mr-1" aria-hidden="true" />{msg}. Các chức năng khác vẫn dùng bình thường.</span>}
      </p>
      <ExportTable
        sheet={`Nhật ký ${date}`}
        head={["Giờ", "Loại", "Đại lý", "Nội dung", "Mã loto"]}
        rows={rows.map((r) => [time(r.at), TYPE[r.type][0], r.agent, detail(r), r.type === "bet" || r.type === "delete_bet" ? r.codes.join(" | ") : ""])}
      />
      {rows.length ? (
        <ul className="divide-y divide-slate-100 text-sm">
          {rows.map((r) => (
            <li key={`${r.agent}-${r.at}-${r.type}`} className="py-2">
              <div className="flex items-center justify-between gap-2">
                <span>
                  <span className={`mr-1 rounded px-1.5 py-0.5 text-xs font-semibold ${TYPE[r.type][1]}`}>{TYPE[r.type][0]}</span>
                  <b>{r.agent}</b>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <time className="text-xs text-slate-500">{time(r.at)}</time>
                  {canDelete && (
                    <button type="button" onClick={() => remove(r.docId, r.at, r.type)} className="rounded px-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700" aria-label="Xoá log">
                      <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
                    </button>
                  )}
                </span>
              </div>
              <p className="mt-1 text-slate-700">
                {detail(r)}
              </p>
              {(r.type === "bet" || r.type === "delete_bet") && r.codes.length > 0 && (
                <p className={`mt-1 font-mono text-xs ${r.type === "delete_bet" ? "text-red-700 line-through" : "text-slate-500"}`}>{r.codes.join(" | ")}</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        status !== "connecting" && <p className="py-6 text-center text-sm text-slate-500">Chưa có hoạt động</p>
      )}
    </>
  );
}
