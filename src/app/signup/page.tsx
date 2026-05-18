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
        <div className="landing-eyebrow">초대 기반 가입</div>
        <h1>초대받은 사용자만 씀씀이를 시작할 수 있어요.</h1>
        <p>
          씀씀이는 개인 운영 베타로 전환되어 공개 가입을 받지 않습니다. 초대코드가 있는 경우에만 항목별 예산,
          카드 실적, 승인 문자 자동 반영을 계정별로 분리해 관리할 수 있습니다.
        </p>
        <div className="auth-points">
          <div>개인별 전송 키 자동 분리</div>
          <div>문자 원문 대신 최소 정보 저장</div>
          <div>개정 약관과 개인정보처리방침 동의 필수</div>
        </div>
      </section>

      <section className="auth-card">
        <h2>가입하기</h2>
        <p>초대코드가 없으면 가입할 수 없습니다. 비밀번호는 8자 이상, 영문·숫자·특수문자 중 2종 이상 조합을 권장합니다.</p>
        <SignupForm />
        <Link className="btn" href="/">
          처음으로
        </Link>
      </section>
    </div>
  );
}
