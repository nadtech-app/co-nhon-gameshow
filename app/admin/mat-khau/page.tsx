import { PasswordForm } from "@/components/password-form";
import { param } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export default async function MatKhauPage({ searchParams }: PageProps<"/admin/mat-khau">) {
  await requireUser("mod");
  return <PasswordForm ok={await param(searchParams, "ok")} err={await param(searchParams, "err")} />;
}
