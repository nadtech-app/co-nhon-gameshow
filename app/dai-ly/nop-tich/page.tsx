import { Card, Empty, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getSettings, overridesAround } from "@/lib/data";
import { openSession, SLOT_LABEL, vnToday } from "@/lib/time";
import { TichForm } from "./tich-form";

export default async function NopTichPage() {
  await requireUser("agent");
  const now = new Date();
  const open = openSession(now, await overridesAround(vnToday(now)));
  const settings = await getSettings();

  return (
    <Card>
      <Title icon="fa-file-invoice-dollar">Nộp tịch {open && `đợt ${SLOT_LABEL[open.slot]}`}</Title>
      {!open ? (
        <Empty>
          <i className="fa-solid fa-lock mr-1" aria-hidden="true" /> Ngoài giờ nộp tịch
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
