import { redirect } from "next/navigation";

import AdminLoginForm from "@/components/AdminLoginForm";
import { getCurrentAdmin } from "@/server/admin-auth";

export const metadata = {
  title: "어드민 로그인 | 씀씀이"
};

export default async function AdminLoginPage() {
  const admin = await getCurrentAdmin();
  if (admin) redirect("/admin");

  return (
    <div className="auth-page admin-login-page">
      <section className="auth-copy admin-login-copy">
        <div className="landing-eyebrow">운영자 전용</div>
        <h1>씀씀이 운영 현황을 확인하세요.</h1>
        <p>가입, 예산 설정, 단축어 연동, 실제 문자 반영까지 사용자가 어디에서 멈추는지 볼 수 있습니다.</p>
        <div className="auth-points">
          <div>가입·활성 사용자 퍼널</div>
          <div>접속 추이와 상위 페이지</div>
          <div>연동 미완료 사용자 확인</div>
        </div>
      </section>

      <section className="auth-card">
        <h2>어드민 로그인</h2>
        <p>기존 서비스 계정인 bulpan@gmail.com으로 접속하면 통계 대시보드가 열립니다.</p>
        <AdminLoginForm />
      </section>
    </div>
  );
}
