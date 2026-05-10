import Link from "next/link";

import { ForgotPasswordForm } from "@/components/AuthForms";

export default function ForgotPasswordPage() {
  return (
    <div className="auth-page">
      <section className="auth-copy">
        <div className="landing-eyebrow">비밀번호 재설정</div>
        <h1>가입 이메일로 재설정 링크를 보내드립니다.</h1>
        <p>
          보안을 위해 가입 여부와 관계없이 같은 안내가 표시됩니다. 메일이 오지 않으면 스팸함을 확인해 주세요.
        </p>
      </section>

      <section className="auth-card">
        <h2>비밀번호 찾기</h2>
        <p>가입한 이메일을 입력해 주세요.</p>
        <ForgotPasswordForm />
        <Link className="btn" href="/">
          처음으로
        </Link>
      </section>
    </div>
  );
}
