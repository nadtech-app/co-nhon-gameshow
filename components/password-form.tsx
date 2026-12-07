import { changePassword } from "@/app/login/actions";
import { btn, Card, Flash, input, label, Title } from "./ui";

/** Form tự đổi mật khẩu (đại lý ở Hồ sơ, moderator ở /admin/mat-khau). Thông báo chỉ hiện khi đến từ form này (sec=pw). */
export function PasswordForm({ ok, err }: { ok?: string; err?: string }) {
  const field = (name: string, text: string, auto: string) => (
    <div>
      <label htmlFor={name} className={label}>
        {text}
      </label>
      <input id={name} name={name} type="password" required minLength={name === "current" ? 1 : 6} autoComplete={auto} className={input} />
    </div>
  );
  return (
    <Card>
      <div id="mat-khau" />
      <Title icon="fa-key">Đổi mật khẩu</Title>
      <Flash ok={ok} err={err} />
      <form action={changePassword} className="space-y-3">
        {field("current", "Mật khẩu đang dùng", "current-password")}
        {field("next", "Mật khẩu mới (ít nhất 6 ký tự)", "new-password")}
        {field("confirm", "Nhập lại mật khẩu mới", "new-password")}
        <button className={`${btn} w-full`}>
          <i className="fa-solid fa-key" aria-hidden="true" /> Đổi mật khẩu
        </button>
      </form>
    </Card>
  );
}
