"use client";

import { btn } from "@/components/ui";
import { askPushOnLogin } from "./push-register";

export function LoginButton() {
  return (
    <button className={`${btn} w-full`} onClick={askPushOnLogin}>
      <i className="fa-solid fa-right-to-bracket" aria-hidden="true" /> Đăng nhập
    </button>
  );
}
