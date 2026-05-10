import Link from "next/link";

import { ResetPasswordForm } from "@/components/AuthForms";

export default async function ResetPasswordPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = params.token ?? "";

  return (
    <div className="auth-page">
      <section className="auth-copy">
        <div className="landing-eyebrow">새 비밀번호</div>
        <h1>새 비밀번호를 설정하세요.</h1>
        <p>메일로 받은 재설정 링크는 30분 동안만 유효합니다.</p>
      </section>

      <section className="auth-card">
        <h2>비밀번호 재설정</h2>
        {token ? (
          <ResetPasswordForm token={token} />
        ) : (
          <div className="auth-message error">재설정 링크가 올바르지 않아요.</div>
        )}
        <Link className="btn" href="/login">
          로그인으로 이동
        </Link>
      </section>
    </div>
  );
}
