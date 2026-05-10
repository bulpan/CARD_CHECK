import type { Metadata } from "next";
import Link from "next/link";

import IosShortcutDownloadClient from "@/components/IosShortcutDownloadClient";
import { getCurrentUser } from "@/server/auth";

export const metadata: Metadata = {
  title: "AutoSmsAlim 다운로드 | 씀씀이",
  description: "씀씀이 iOS AutoSmsAlim 단축어 다운로드 진행 화면"
};

export default async function IosShortcutDownloadPage({
  searchParams
}: {
  searchParams: Promise<{ name?: string }>;
}) {
  const user = await getCurrentUser();
  const params = await searchParams;

  if (!user) {
    return (
      <div className="auth-page">
        <section className="auth-card">
          <div className="landing-eyebrow">로그인이 필요해요</div>
          <h1>단축어는 로그인 후 받을 수 있습니다.</h1>
          <p>개인별 전송 키가 단축어에 들어가므로 계정 확인이 먼저 필요합니다.</p>
          <Link className="btn primary auth-main-button" href="/login">
            로그인 하러가기
          </Link>
        </section>
      </div>
    );
  }

  return <IosShortcutDownloadClient name={params.name || "AutoSmsAlim"} />;
}
