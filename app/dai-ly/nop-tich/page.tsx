import { Card, Empty, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { agentSession, getSettings } from "@/lib/data";
import { all } from "@/lib/db";
import { parseLines, unpaidLines } from "@/lib/settlement";
import { SLOT_LABEL } from "@/lib/time";
import { TichForm } from "./tich-form";

export default async function NopTichPage() {
  const u = await requireUser("agent");
  const { open, reason } = await agentSession(u);
  const settings = await getSettings();
  // Điền sẵn từ sổ ghi cược của đợt, trừ phần đã nộp tịch (nộp bù chỉ còn phần thiếu).
  const rows = async (table: string, extra: string) =>
    open ? (await all<{ lines: string }>(`SELECT lines FROM ${table} WHERE agent_id = ? AND session_key = ?${extra}`, [u.id, open.key])).map((r) => parseLines(r.lines)) : [];
  const unpaid = unpaidLines(await rows("bet_logs", " AND deleted = 0"), await rows("tiches", ""));
  const initial = Object.fromEntries(Object.entries(unpaid).map(([n, v]) => [n, String(v / 1000)]));

  return (
    <Card>
      <Title icon="fa-file-invoice-dollar">Nộp tịch {open && `đợt ${SLOT_LABEL[open.slot]}`}</Title>
      {!open ? (
        <Empty>
          <i className="fa-solid fa-lock mr-1" aria-hidden="true" /> {reason}
        </Empty>
      ) : !settings.admin_bank_bin ? (
        <Empty>Admin chưa cấu hình tài khoản nhận tiền. Vui lòng liên hệ admin.</Empty>
      ) : (
        <>
          <p className="mb-3 text-xs text-slate-500">
            Tịch đã nộp không sửa được. Thiếu thì nộp bù bằng tịch mới. Nộp xong chuyển khoản đúng số tiền, đúng nội dung để được xác nhận tự động.
          </p>
          {Object.keys(initial).length > 0 && (
            <p className="mb-3 rounded-lg bg-blue-50 px-2 py-1.5 text-xs text-blue-900">
              <i className="fa-solid fa-wand-magic-sparkles mr-1" aria-hidden="true" />
              Đã điền sẵn tiền bán trong đợt (chưa nộp). Kiểm tra, sửa/thêm nếu cần rồi chụp ảnh tịch.
            </p>
          )}
          <TichForm initial={initial} />
        </>
      )}
    </Card>
  );
}
