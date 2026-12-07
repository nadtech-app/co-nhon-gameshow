import { ImageInput } from "@/components/image-input";
import { PasswordForm } from "@/components/password-form";
import { btn, Card, Flash, input, label, param, Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getBanks } from "@/lib/vietqr";
import { updateProfile } from "../actions";

export default async function HoSoPage({ searchParams }: PageProps<"/dai-ly/ho-so">) {
  const u = await requireUser("agent");
  const banks = await getBanks();
  const field = (name: keyof typeof u, text: string, type = "text", extra: Record<string, string> = {}) => (
    <div>
      <label htmlFor={name} className={label}>
        {text}
      </label>
      <input id={name} name={name} type={type} defaultValue={(u[name] as string | null) ?? ""} className={input} {...extra} />
    </div>
  );

  const [ok, err, sec] = [await param(searchParams, "ok"), await param(searchParams, "err"), await param(searchParams, "sec")];
  const pw = sec === "pw";

  return (
    <>
    <Card>
      <Title icon="fa-user">Thông tin của bạn</Title>
      <Flash ok={pw ? undefined : ok} err={pw ? undefined : err} />
      <p className="mb-3 text-sm text-slate-600">
        Mã đại lý <b>{u.agent_code}</b> · {u.name}
      </p>
      <form action={updateProfile} className="space-y-3">
        {field("phone", "Số điện thoại", "tel", { inputMode: "numeric" })}
        {field("zalo", "Số điện thoại Zalo", "tel", { inputMode: "numeric" })}
        {field("email", "Email", "email")}
        <div>
          <label htmlFor="bank_bin" className={label}>
            Ngân hàng nhận tiền
          </label>
          <select id="bank_bin" name="bank_bin" defaultValue={u.bank_bin ?? ""} className={input}>
            <option value="">— Chọn ngân hàng —</option>
            {banks.map((b) => (
              <option key={b.bin} value={b.bin}>
                {b.shortName} — {b.name}
              </option>
            ))}
          </select>
        </div>
        {field("account_no", "Số tài khoản nhận tiền", "text", { inputMode: "numeric" })}
        {field("account_name", "Tên chủ tài khoản (gõ không dấu, vd NGUYEN VAN A)")}
        {field("address", "Địa chỉ đại lý (không bắt buộc)")}
        <div>
          <span className={label}>Ảnh CCCD (không bắt buộc)</span>
          {u.cccd_key && (
            <a href={`/api/files/${u.cccd_key}`} target="_blank" className="mb-2 block text-sm text-blue-800 underline">
              Xem ảnh CCCD đã lưu
            </a>
          )}
          <ImageInput name="cccd" label="Bấm để chụp hoặc chọn ảnh CCCD" />
        </div>
        <button className={`${btn} w-full`}>
          <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> Lưu thông tin
        </button>
      </form>
    </Card>
    <PasswordForm ok={pw ? ok : undefined} err={pw ? err : undefined} />
    </>
  );
}
