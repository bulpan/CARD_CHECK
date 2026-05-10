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
        <h1>생활 예산을 지키는 계정을 만들어볼까요?</h1>
        <p>
          항목별 예산, 카드 실적, 승인 문자 자동 반영을 내 계정 기준으로 분리해 관리합니다. 현재는 테스트
          기간이라 이메일 인증을 잠시 건너뛰고 바로 시작할 수 있습니다.
        </p>
        <div className="auth-points">
          <div>개인별 전송 키 자동 분리</div>
          <div>문자 원문 대신 최소 정보 저장</div>
          <div>테스트 기간 이메일 인증 생략</div>
        </div>
      </section>

      <section className="auth-card">
        <h2>가입하기</h2>
        <p>비밀번호는 8자 이상, 영문·숫자·특수문자 중 2종 이상 조합을 권장합니다.</p>
        <SignupForm />
        <Link className="btn" href="/">
          처음으로
        </Link>
      </section>
    </div>
  );
}
