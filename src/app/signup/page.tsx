import Link from "next/link";

import { getCurrentUser } from "@/server/auth";
import { SignupForm } from "@/components/AuthForms";

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) {
    return (
      <div className="auth-page">
        <section className="auth-card">
          <div className="landing-eyebrow">가입 완료</div>
          <h1>이미 로그인되어 있어요</h1>
          <p>대시보드에서 항목별 예산과 알림 설정을 바로 확인할 수 있습니다.</p>
          <Link className="btn primary auth-main-button" href="/app">
            대시보드로 이동
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <section className="auth-copy">
        <div className="landing-eyebrow">이메일 가입</div>
        <h1>이메일과 비밀번호만 입력하면 바로 시작합니다.</h1>
        <p>
          테스트 기간에는 이메일 인증을 잠시 건너뛰고, 가입이 완료되면 바로 내 예산 대시보드로 이동합니다.
          메일 인증은 운영 전 다시 연결할 예정입니다.
        </p>
        <div className="auth-points">
          <div>SNS 계정 연동 없음</div>
          <div>테스트 기간 인증 생략</div>
          <div>개인별 전송 키 자동 분리</div>
        </div>
      </section>

      <section className="auth-card">
        <h2>가입하기</h2>
        <p>비밀번호는 8자 이상, 영문/숫자/특수문자 중 2종 이상을 권장합니다.</p>
        <SignupForm />
        <Link className="btn" href="/">
          처음으로
        </Link>
      </section>
    </div>
  );
}
