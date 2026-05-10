import Link from "next/link";

import { getCurrentUser } from "@/server/auth";

const updates: Array<{ date: string; title: string; items: string[] }> = [
  {
    date: "2026-05-10",
    title: "내역 편의 기능 강화",
    items: [
      "내역별 메모 입력/수정 기능 추가",
      "내역 체크 선택과 선택 합산 금액 표시 추가",
      "선택한 여러 내역을 한 번에 다른 예산으로 이동 기능 추가"
    ]
  },
  {
    date: "2026-05-09",
    title: "대시보드 사용성 개선",
    items: [
      "예산관리/설정 탭 구조 단순화",
      "모바일 우선 버튼 배치와 다크모드 톤 개선",
      "iOS 단축어 안내 흐름과 캡처 가이드 정리"
    ]
  },
  {
    date: "2026-05-08",
    title: "기본 기능 안정화",
    items: [
      "카드 실적 설정/누적 로직 반영",
      "예산 항목 추가/수정/내역 흐름 정비",
      "운영 배포 파이프라인과 백업 절차 고정"
    ]
  }
];

export default async function UpdatesPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="auth-page">
        <section className="auth-card">
          <div className="landing-eyebrow">로그인이 필요해요</div>
          <h1>업데이트 기록은 로그인 후 확인할 수 있습니다.</h1>
          <p>서비스 변경 내역은 계속 추가됩니다.</p>
          <Link className="btn primary auth-main-button" href="/login">
            로그인 하러가기
          </Link>
        </section>
      </div>
    );
  }

  return (
    <section className="updates-page" aria-label="업데이트 기록">
      <header className="updates-hero glass-card">
        <p className="integration-eyebrow">UPDATED</p>
        <h1>계속 좋아지고 있어요</h1>
        <p>새 기능, 사용성 개선, 안정화 작업을 날짜별로 짧게 정리했습니다.</p>
      </header>

      <div className="updates-timeline">
        {updates.map((update) => (
          <article key={update.date} className="updates-item glass-card">
            <div className="updates-date">{update.date}</div>
            <h2>{update.title}</h2>
            <ul>
              {update.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
