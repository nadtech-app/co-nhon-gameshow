"use client";

import { LoadingOverlay } from "@/components/loading-overlay";
import { useActionState } from "react";
import { generateAgentLogin } from "@/app/admin/actions";
import { btn } from "@/components/ui";

/** Sinh username/mật khẩu cho đại lý; mật khẩu chỉ hiện ngay sau khi bấm (DB chỉ lưu hash). */
export function AgentLoginButton({ id, hasLogin }: { id: number; hasLogin: boolean }) {
  const [state, action, pending] = useActionState(generateAgentLogin, {});
  return (
    <form action={action} data-no-progress className="grid gap-3">
      {pending && <LoadingOverlay />}
      <input type="hidden" name="id" value={id} />
      {state.password && (
        <div role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-900 ring-1 ring-green-200">
          <p>
            Username: <b className="font-mono select-all">{state.username}</b>
          </p>
          <p>
            Mật khẩu: <b className="font-mono select-all">{state.password}</b>
          </p>
          <p className="mt-1 text-xs">Gửi cho đại lý ngay — mật khẩu sẽ không hiện lại.</p>
        </div>
      )}
      {state.err && <p className="text-sm text-red-700">{state.err}</p>}
      <button
        className={btn}
        disabled={pending}
        onClick={(e) => (hasLogin || state.password) && !confirm("Đặt lại mật khẩu? Mật khẩu cũ sẽ không dùng được nữa.") && e.preventDefault()}
      >
        <i className={`fa-solid ${pending ? "fa-spinner fa-spin" : "fa-key"}`} aria-hidden="true" /> {hasLogin || state.password ? "Tạo lại mật khẩu" : "Tạo tài khoản đăng nhập"}
      </button>
    </form>
  );
}
