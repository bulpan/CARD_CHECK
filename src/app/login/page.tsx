import Link from "next/link";

import { getCurrentUser } from "@/server/auth";
import { LoginForm } from "@/components/AuthForms";

function getVerifyMessage(value: string | undefined) {
  if (!value) return null;
  if (value === "expired") return { type: "error" as const, text: "인증 링크가 만료되었어요. 다시 가입 요청을 해 주세요." };
  if (value === "used") return { type: "success" as const, text: "이미 인증된 링크예요. 이메일과 비밀번호로 로그인해 주세요." };
  return { type: "error" as const, text: "인증 링크가 올바르지 않아요." };
}

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ verify?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) {
    return (
      <div className="auth-page">
        <section className="auth-card">
          <div className="landing-eyebrow">로그인 완료</div>
          <h1>이미 로그인되어 있어요</h1>
          <p>씀씀이에서 항목별 예산, 카드 실적, 알림 설정을 바로 확인할 수 있습니다.</p>
          <Link className="btn primary auth-main-button" href="/app">
            대시보드로 이동
          </Link>
        </section>
      </div>
    );
  }

  const params = await searchParams;
  const verifyMessage = getVerifyMessage(params.verify);

  return (
    <div className="auth-page">
      <section className="auth-copy">
        <div className="landing-eyebrow">이메일 로그인</div>
        <h1>내 생활 예산 대시보드에 로그인하세요.</h1>
        <p>
          씀씀이는 소비를 기록하는 것보다, 정한 한도 안에서 생활비를 조용히 통제하는 데 초점을 둡니다.
          로그인 후 내 전송 키와 예산 항목은 계정별로 분리되어 관리됩니다.
        </p>
        <div className="auth-points">
          <div>예산 항목 · 카드 실적 계정별 분리</div>
          <div>사용자별 전송 키 자동 분리</div>
          <div>이메일 · 비밀번호 기반 로그인</div>
        </div>
      </section>

      <section className="auth-card">
        <h2>로그인</h2>
        <p>가입한 이메일과 비밀번호를 입력하면 바로 예산관리 화면으로 이동합니다.</p>
        <LoginForm initialMessage={verifyMessage} />
        <Link className="btn" href="/">
          처음으로
        </Link>
      </section>
    </div>
  );
}
