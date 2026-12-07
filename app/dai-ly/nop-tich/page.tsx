import { Card, Empty, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { agentSession, getSettings } from "@/lib/data";
import { SLOT_LABEL } from "@/lib/time";
import { TichForm } from "./tich-form";

export default async function NopTichPage() {
  const { open, reason } = await agentSession(await requireUser("agent"));
  const settings = await getSettings();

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
          <TichForm />
        </>
      )}
    </Card>
  );
}
