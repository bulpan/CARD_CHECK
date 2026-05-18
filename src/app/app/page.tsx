import Link from "next/link";

import { getCurrentUser } from "@/server/auth";
import { CURRENT_POLICY_VERSION, hasCurrentPolicyConsent } from "@/server/policy";

import AppTabs from "@/components/AppTabs";
import PolicyConsentGate from "@/components/PolicyConsentGate";

export default async function AppPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="auth-page">
        <section className="auth-card">
          <div className="landing-eyebrow">로그인이 필요해요</div>
          <h1>내 소비 예산은 로그인 후 확인할 수 있습니다.</h1>
          <p>사용자별 전송 키와 예산 항목 데이터는 계정별로 분리됩니다.</p>
          <Link className="btn primary auth-main-button" href="/login">
            로그인 하러가기
          </Link>
        </section>
      </div>
    );
  }

  if (!hasCurrentPolicyConsent(user)) {
    return <PolicyConsentGate email={user.email} policyVersion={CURRENT_POLICY_VERSION} />;
  }

  return (
    <div className="app-dashboard">
      <AppTabs />
    </div>
  );
}
