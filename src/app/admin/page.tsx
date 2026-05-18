import { redirect } from "next/navigation";

import AdminInquiryReplyForm from "@/components/AdminInquiryReplyForm";
import AdminDormantCleanupButton from "@/components/AdminDormantCleanupButton";
import AdminLogoutButton from "@/components/AdminLogoutButton";
import { getCurrentAdmin } from "@/server/admin-auth";
import { prisma } from "@/server/db";
import { getDormantSignupUserWhere } from "@/server/user-cleanup";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "어드민 통계 | 씀씀이"
};

const DAY_MS = 1000 * 60 * 60 * 24;
const HOUR_MS = 1000 * 60 * 60;
const KST_TIME_ZONE = "Asia/Seoul";

function formatNumber(value: number): string {
  return value.toLocaleString("ko-KR");
}

function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

function statusLabel(status: string): string {
  if (status === "ANSWERED") return "답변 완료";
  if (status === "CLOSED") return "종료";
  return "접수";
}

function formatDateTime(value: Date | null | undefined): string {
  if (!value) return "-";
  return value.toLocaleString("ko-KR", {
    timeZone: KST_TIME_ZONE,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function dayKey(value: Date): string {
  return value.toLocaleDateString("sv-SE", { timeZone: KST_TIME_ZONE });
}

function dayLabel(value: Date): string {
  return value.toLocaleDateString("ko-KR", { timeZone: KST_TIME_ZONE, month: "numeric", day: "numeric" });
}

function ratio(part: number, total: number): number {
  if (total <= 0) return 0;
  return (part / total) * 100;
}

function maxDate(...values: Array<Date | null | undefined>): Date | null {
  const times = values.filter(Boolean).map((value) => value!.getTime());
  if (times.length === 0) return null;
  return new Date(Math.max(...times));
}

function buildDailyRows(
  labels: Array<{ key: string; label: string }>,
  pageViewCounts: Map<string, number>,
  signupCounts: Map<string, number>,
  transactionCounts: Map<string, number>
) {
  const rows = labels.map((day) => ({
    ...day,
    pageViews: pageViewCounts.get(day.key) ?? 0,
    signups: signupCounts.get(day.key) ?? 0,
    transactions: transactionCounts.get(day.key) ?? 0
  }));
  const maxPageViews = Math.max(1, ...rows.map((row) => row.pageViews));
  const maxSignups = Math.max(1, ...rows.map((row) => row.signups));
  const maxTransactions = Math.max(1, ...rows.map((row) => row.transactions));

  return rows.map((row) => ({
    ...row,
    pageViewWidth: ratio(row.pageViews, maxPageViews),
    signupWidth: ratio(row.signups, maxSignups),
    transactionWidth: ratio(row.transactions, maxTransactions)
  }));
}

function increment(map: Map<string, number>, key: string | null | undefined): void {
  if (!key) return;
  map.set(key, (map.get(key) ?? 0) + 1);
}

function sortEntries(map: Map<string, number>, limit: number): Array<[string, number]> {
  return [...map.entries()].sort((left, right) => right[1] - left[1]).slice(0, limit);
}

function startOfKstHour(value: Date): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: KST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23"
  }).formatToParts(value);
  const map = new Map(parts.map((part) => [part.type, part.value]));
  const year = Number(map.get("year"));
  const month = Number(map.get("month"));
  const day = Number(map.get("day"));
  const hour = Number(map.get("hour"));
  return new Date(Date.UTC(year, month - 1, day, hour - 9, 0, 0));
}

function buildHourlyRows(now: Date, views: Array<{ createdAt: Date }>) {
  const anchor = startOfKstHour(now);
  const rows = Array.from({ length: 24 }, (_, index) => {
    const start = new Date(anchor.getTime() - HOUR_MS * (23 - index));
    const end = new Date(start.getTime() + HOUR_MS);
    return {
      key: start.toISOString(),
      label: start.toLocaleTimeString("ko-KR", { timeZone: KST_TIME_ZONE, hour: "2-digit", hour12: false }),
      value: views.filter((view) => view.createdAt >= start && view.createdAt < end).length
    };
  });
  const max = Math.max(1, ...rows.map((row) => row.value));
  return rows.map((row) => ({ ...row, height: ratio(row.value, max) }));
}

function buildWeeklyRows(now: Date, views: Array<{ createdAt: Date }>) {
  const todayStart = new Date(dayKey(now) + "T00:00:00+09:00");
  const since = new Date(todayStart.getTime() - DAY_MS * 6);
  const rows = Array.from({ length: 7 }, (_, index) => {
    const start = new Date(since.getTime() + DAY_MS * index);
    const end = new Date(start.getTime() + DAY_MS);
    return {
      key: start.toISOString().slice(0, 10),
      label: start.toLocaleDateString("ko-KR", { timeZone: KST_TIME_ZONE, month: "numeric", day: "numeric" }),
      value: views.filter((view) => view.createdAt >= start && view.createdAt < end).length
    };
  });
  const max = Math.max(1, ...rows.map((row) => row.value));
  return rows.map((row) => ({ ...row, height: ratio(row.value, max) }));
}

export default async function AdminPage() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const now = new Date();
  const since24h = new Date(now.getTime() - DAY_MS);
  const since7d = new Date(now.getTime() - DAY_MS * 7);
  const since14d = new Date(now.getTime() - DAY_MS * 13);
  since14d.setUTCHours(0, 0, 0, 0);

  const excludedAccountWhere = {
    OR: [{ email: "bulpan@gmail.com" }, { email: { contains: "tester", mode: "insensitive" as const } }]
  };
  const excludedUsers = await prisma.user.findMany({
    where: excludedAccountWhere,
    select: { id: true }
  });
  const excludedUserIds = excludedUsers.map((user) => user.id);
  const nonExcludedUserViewFilter =
    excludedUserIds.length > 0
      ? { OR: [{ userId: null }, { userId: { notIn: excludedUserIds } }] }
      : {};

  const adminViewFilter = {
    NOT: [{ path: { startsWith: "/admin" } }, { path: { startsWith: "/api/admin" } }]
  };

  const [
    users,
    recentPageViews,
    recentTransactions,
    totalPageViews,
    totalTransactions,
    totalCards,
    totalTokens,
    supportInquiries,
    openInquiryCount,
    dormantSignupUsers,
    dormantSignupCount
  ] = await Promise.all([
      prisma.user.findMany({
        where: {
          deletedAt: null,
          NOT: excludedAccountWhere
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          emailVerifiedAt: true,
          _count: {
            select: {
              cards: true,
              ingestTokens: true,
              transactions: true
            }
          },
          cards: {
            select: {
              id: true,
              isActive: true,
              matchKeywords: true
            }
          },
          ingestTokens: {
            select: {
              createdAt: true,
              lastUsedAt: true,
              revokedAt: true
            }
          },
          transactions: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              createdAt: true
            }
          },
          notificationSettings: {
            select: {
              telegramEnabled: true,
              telegramChatId: true
            }
          }
        }
      }),
      prisma.pageView.findMany({
        where: {
          createdAt: { gte: since14d },
          ...adminViewFilter,
          ...nonExcludedUserViewFilter
        },
        orderBy: { createdAt: "asc" },
        select: {
          path: true,
          referrer: true,
          visitorId: true,
          userId: true,
          createdAt: true
        }
      }),
      prisma.transaction.findMany({
        where: {
          createdAt: { gte: since14d },
          ...(excludedUserIds.length > 0 ? { userId: { notIn: excludedUserIds } } : {})
        },
        orderBy: { createdAt: "asc" },
        select: {
          userId: true,
          amount: true,
          createdAt: true,
          isCancel: true,
          isExcluded: true
        }
      }),
      prisma.pageView.count({
        where: {
          ...adminViewFilter,
          ...nonExcludedUserViewFilter
        }
      }),
      prisma.transaction.count({
        where: excludedUserIds.length > 0 ? { userId: { notIn: excludedUserIds } } : {}
      }),
      prisma.card.count({
        where: { isActive: true, user: { NOT: excludedAccountWhere } }
      }),
      prisma.ingestToken.count({
        where: { revokedAt: null, user: { NOT: excludedAccountWhere } }
      }),
      prisma.supportInquiry.findMany({
        where: {
          user: { NOT: excludedAccountWhere }
        },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          user: {
            select: {
              email: true,
              name: true
            }
          }
        }
      }),
      prisma.supportInquiry.count({
        where: { status: "OPEN", user: { NOT: excludedAccountWhere } }
      }),
      prisma.user.findMany({
        where: getDormantSignupUserWhere(),
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true
        },
        take: 20
      }),
      prisma.user.count({
        where: getDormantSignupUserWhere()
      })
    ]);

  const totalUsers = users.length;
  const verifiedUsers = users.filter((user) => Boolean(user.emailVerifiedAt)).length;
  const usersWithCards = users.filter((user) => user._count.cards > 0).length;
  const usersWithActiveToken = users.filter((user) => user.ingestTokens.some((token) => !token.revokedAt)).length;
  const usersWithUsedToken = users.filter((user) => user.ingestTokens.some((token) => Boolean(token.lastUsedAt))).length;
  const usersWithTransactions = users.filter((user) => user._count.transactions > 0).length;
  const telegramUsers = users.filter(
    (user) => user.notificationSettings?.telegramEnabled || Boolean(user.notificationSettings?.telegramChatId)
  ).length;
  const usersWithKeywords = users.filter((user) => user.cards.some((card) => Boolean(card.matchKeywords?.trim()))).length;

  const views24h = recentPageViews.filter((view) => view.createdAt >= since24h).length;
  const views7d = recentPageViews.filter((view) => view.createdAt >= since7d).length;
  const visitors7d = new Set(
    recentPageViews.filter((view) => view.createdAt >= since7d).map((view) => view.visitorId).filter(Boolean)
  ).size;
  const authenticatedViews7d = recentPageViews.filter((view) => view.createdAt >= since7d && view.userId).length;

  const linkedButNoUsage = users.filter(
    (user) =>
      user.ingestTokens.some((token) => !token.revokedAt) &&
      user.ingestTokens.every((token) => !token.lastUsedAt) &&
      user._count.transactions === 0
  ).length;
  const budgetButNoLink = users.filter(
    (user) => user._count.cards > 0 && !user.ingestTokens.some((token) => !token.revokedAt)
  ).length;
  const signupButNoBudget = users.filter((user) => Boolean(user.emailVerifiedAt) && user._count.cards === 0).length;

  const dayLabels = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(since14d.getTime() + DAY_MS * index);
    return { key: dayKey(date), label: dayLabel(date) };
  });
  const pageViewCounts = new Map<string, number>();
  const signupCounts = new Map<string, number>();
  const transactionCounts = new Map<string, number>();
  const pathCounts = new Map<string, number>();
  const referrerCounts = new Map<string, number>();

  for (const view of recentPageViews) {
    increment(pageViewCounts, dayKey(view.createdAt));
    increment(pathCounts, view.path.split("?")[0]);
    if (view.referrer) {
      let referrerHost = view.referrer;
      try {
        referrerHost = new URL(view.referrer).host || view.referrer;
      } catch {
        referrerHost = view.referrer;
      }
      increment(referrerCounts, referrerHost);
    }
  }

  for (const user of users) {
    if (user.createdAt >= since14d) increment(signupCounts, dayKey(user.createdAt));
  }

  for (const transaction of recentTransactions) {
    increment(transactionCounts, dayKey(transaction.createdAt));
  }

  const dailyRows = buildDailyRows(dayLabels, pageViewCounts, signupCounts, transactionCounts);
  const hourlyRows = buildHourlyRows(now, recentPageViews);
  const weeklyRows = buildWeeklyRows(now, recentPageViews);
  const activeTransactionAmount = recentTransactions
    .filter((transaction) => !transaction.isCancel && !transaction.isExcluded)
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const recentActiveUsers = new Set(recentTransactions.map((transaction) => transaction.userId)).size;

  const funnel = [
    { label: "가입", value: totalUsers },
    { label: "이메일 인증", value: verifiedUsers },
    { label: "예산 설정", value: usersWithCards },
    { label: "전송 키 발급", value: usersWithActiveToken },
    { label: "연동 실행", value: usersWithUsedToken },
    { label: "문자 반영", value: usersWithTransactions }
  ];
  const maxFunnel = Math.max(1, funnel[0]?.value ?? 1);

  const userRows = users.slice(0, 40).map((user) => {
    const activeTokens = user.ingestTokens.filter((token) => !token.revokedAt);
    const lastTokenUsedAt = maxDate(...user.ingestTokens.map((token) => token.lastUsedAt));
    const lastTransactionAt = user.transactions[0]?.createdAt ?? null;
    const lastActivityAt = maxDate(user.createdAt, lastTokenUsedAt, lastTransactionAt);
    const hasTelegram = user.notificationSettings?.telegramEnabled || Boolean(user.notificationSettings?.telegramChatId);

    let status = "활성";
    if (!user.emailVerifiedAt) status = "이메일 인증 전";
    else if (user._count.cards === 0) status = "예산 미설정";
    else if (activeTokens.length === 0) status = "연동키 없음";
    else if (!lastTokenUsedAt && user._count.transactions === 0) status = "단축어/앱 미실행";
    else if (user._count.transactions === 0) status = "문자 반영 없음";

    return {
      ...user,
      status,
      activeTokenCount: activeTokens.length,
      lastTokenUsedAt,
      lastTransactionAt,
      lastActivityAt,
      hasTelegram
    };
  });

  return (
    <div className="admin-page">
      <section className="admin-hero">
        <div>
          <p className="admin-kicker">씀씀이 운영 대시보드</p>
          <h1>가입부터 실제 문자 반영까지 한눈에 봅니다.</h1>
          <p>
            접속 통계는 이 기능이 배포된 이후부터 쌓입니다. 기존 사용 상태는 사용자, 예산 항목, 전송 키,
            거래 데이터를 기준으로 집계했습니다.
          </p>
        </div>
        <div className="admin-hero-actions">
          <span>{admin.email}</span>
          <AdminLogoutButton />
        </div>
      </section>

      <section className="admin-metric-grid">
        <div className="admin-metric-card">
          <span>전체 가입</span>
          <strong>{formatNumber(totalUsers)}</strong>
          <p>인증 완료 {formatNumber(verifiedUsers)}명</p>
        </div>
        <div className="admin-metric-card">
          <span>최근 7일 접속</span>
          <strong>{formatNumber(views7d)}</strong>
          <p>고유 방문자 {formatNumber(visitors7d)}명</p>
        </div>
        <div className="admin-metric-card">
          <span>예산 항목</span>
          <strong>{formatNumber(totalCards)}</strong>
          <p>예산 설정률 {formatPercent(ratio(usersWithCards, verifiedUsers))}</p>
        </div>
        <div className="admin-metric-card">
          <span>실제 반영</span>
          <strong>{formatNumber(totalTransactions)}</strong>
          <p>최근 14일 활성 {formatNumber(recentActiveUsers)}명</p>
        </div>
        <div className="admin-metric-card">
          <span>전송 키</span>
          <strong>{formatNumber(totalTokens)}</strong>
          <p>실행 경험 {formatNumber(usersWithUsedToken)}명</p>
        </div>
        <div className="admin-metric-card">
          <span>알림 설정</span>
          <strong>{formatNumber(telegramUsers)}</strong>
          <p>키워드 설정 {formatNumber(usersWithKeywords)}명</p>
        </div>
        <div className="admin-metric-card">
          <span>문의</span>
          <strong>{formatNumber(openInquiryCount)}</strong>
          <p>최근 표시 {formatNumber(supportInquiries.length)}건</p>
        </div>
      </section>

      <section className="admin-grid two">
        <article className="admin-panel">
          <div className="admin-panel-head">
            <p className="admin-kicker">사용자 퍼널</p>
            <h2>어디서 멈추는지</h2>
          </div>
          <div className="admin-funnel">
            {funnel.map((item) => (
              <div className="admin-funnel-row" key={item.label}>
                <div>
                  <span>{item.label}</span>
                  <strong>{formatNumber(item.value)}</strong>
                </div>
                <div className="admin-bar-track">
                  <span style={{ width: `${ratio(item.value, maxFunnel)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="admin-panel admin-risk-panel">
          <div className="admin-panel-head">
            <p className="admin-kicker">운영 체크</p>
            <h2>바로 봐야 할 정체 구간</h2>
          </div>
          <div className="admin-risk-list">
            <div>
              <strong>{formatNumber(signupButNoBudget)}</strong>
              <span>가입했지만 예산 미설정</span>
            </div>
            <div>
              <strong>{formatNumber(budgetButNoLink)}</strong>
              <span>예산은 있으나 연동 없음</span>
            </div>
            <div>
              <strong>{formatNumber(linkedButNoUsage)}</strong>
              <span>전송 키는 있으나 실행 없음</span>
            </div>
            <div>
              <strong>{formatNumber(authenticatedViews7d)}</strong>
              <span>최근 7일 로그인 사용자 페이지뷰</span>
            </div>
            <div>
              <strong>{formatNumber(dormantSignupCount)}</strong>
              <span>삭제 가능한 가입만 한 계정</span>
            </div>
          </div>
        </article>
      </section>

      <section className="admin-panel admin-cleanup-panel">
        <div className="admin-panel-head">
          <p className="admin-kicker">개인 베타 전환</p>
          <h2>가입만 한 계정 정리</h2>
          <p>
            먼저 개인 베타 전환 안내 메일을 보낸 뒤, 유예 기간 후 예산 항목, 거래 내역, 카드 실적, 문의가 없는
            계정만 삭제하세요. 운영자와 테스트 제외 계정은 통계와 동일하게 제외했습니다.
          </p>
        </div>
        <div className="admin-cleanup-layout">
          <div className="admin-cleanup-list">
            {dormantSignupUsers.length === 0 ? (
              <p className="admin-empty">정리할 미사용 가입 계정이 없습니다.</p>
            ) : (
              dormantSignupUsers.map((user) => (
                <div key={user.id}>
                  <strong>{user.email ?? user.name ?? "이름 없음"}</strong>
                  <span>{formatDateTime(user.createdAt)}</span>
                </div>
              ))
            )}
          </div>
          <AdminDormantCleanupButton count={dormantSignupCount} />
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <p className="admin-kicker">최근 14일</p>
          <h2>접속, 가입, 문자 반영 추이</h2>
        </div>
        <div className="admin-daily-chart">
          {dailyRows.map((row) => (
            <div className="admin-daily-row" key={row.key}>
              <span>{row.label}</span>
              <div className="admin-daily-bars">
                <i className="views" style={{ width: `${row.pageViewWidth}%` }} title={`접속 ${row.pageViews}`} />
                <i className="signups" style={{ width: `${row.signupWidth}%` }} title={`가입 ${row.signups}`} />
                <i className="transactions" style={{ width: `${row.transactionWidth}%` }} title={`반영 ${row.transactions}`} />
              </div>
              <strong>
                접속 {formatNumber(row.pageViews)} · 가입 {formatNumber(row.signups)} · 반영{" "}
                {formatNumber(row.transactions)}
              </strong>
            </div>
          ))}
        </div>
        <div className="admin-chart-legend">
          <span className="views">접속</span>
          <span className="signups">가입</span>
          <span className="transactions">문자 반영</span>
        </div>
      </section>

      <section className="admin-grid two">
        <article className="admin-panel">
          <div className="admin-panel-head">
            <p className="admin-kicker">최근 24시간</p>
            <h2>시간대별 접속 (어드민 제외)</h2>
          </div>
          <div className="admin-vertical-chart" aria-label="최근 24시간 접속">
            {hourlyRows.map((row) => (
              <div className="admin-vertical-col" key={row.key} title={`${row.label} ${formatNumber(row.value)}회`}>
                <div className="admin-vertical-track">
                  <i className="views" style={{ height: `${Math.max(4, row.height)}%` }} />
                </div>
                <strong>{formatNumber(row.value)}</strong>
                <span>{row.label}</span>
              </div>
            ))}
          </div>
        </article>
        <article className="admin-panel">
          <div className="admin-panel-head">
            <p className="admin-kicker">최근 7일</p>
            <h2>일자별 접속 (어드민 제외)</h2>
          </div>
          <div className="admin-vertical-chart week" aria-label="최근 7일 접속">
            {weeklyRows.map((row) => (
              <div className="admin-vertical-col" key={row.key} title={`${row.label} ${formatNumber(row.value)}회`}>
                <div className="admin-vertical-track">
                  <i className="views" style={{ height: `${Math.max(4, row.height)}%` }} />
                </div>
                <strong>{formatNumber(row.value)}</strong>
                <span>{row.label}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="admin-grid two">
        <article className="admin-panel">
          <div className="admin-panel-head">
            <p className="admin-kicker">유입·페이지</p>
            <h2>많이 본 화면</h2>
          </div>
          <div className="admin-ranking-list">
            {sortEntries(pathCounts, 8).map(([path, count]) => (
              <div key={path}>
                <span>{path}</span>
                <strong>{formatNumber(count)}</strong>
              </div>
            ))}
            {pathCounts.size === 0 ? <p className="admin-empty">아직 접속 기록이 없습니다.</p> : null}
          </div>
        </article>

        <article className="admin-panel">
          <div className="admin-panel-head">
            <p className="admin-kicker">외부 유입</p>
            <h2>리퍼러</h2>
          </div>
          <div className="admin-ranking-list">
            {sortEntries(referrerCounts, 8).map(([referrer, count]) => (
              <div key={referrer}>
                <span>{referrer}</span>
                <strong>{formatNumber(count)}</strong>
              </div>
            ))}
            {referrerCounts.size === 0 ? <p className="admin-empty">아직 외부 유입 기록이 없습니다.</p> : null}
          </div>
        </article>
      </section>


      <section className="admin-panel">
        <div className="admin-panel-head">
          <p className="admin-kicker">고객 문의</p>
          <h2>문의 확인과 답변</h2>
        </div>
        {supportInquiries.length === 0 ? (
          <p className="admin-empty">아직 문의가 없습니다.</p>
        ) : (
          <div className="admin-inquiry-list">
            {supportInquiries.map((inquiry) => (
              <article className="admin-inquiry-card" key={inquiry.id}>
                <div className="admin-inquiry-head">
                  <div>
                    <strong>{inquiry.subject}</strong>
                    <span>
                      {inquiry.user.email ?? inquiry.user.name ?? "알 수 없는 사용자"} · {formatDateTime(inquiry.createdAt)}
                    </span>
                  </div>
                  <mark className={`admin-status ${inquiry.status === "ANSWERED" ? "active" : ""}`}>
                    {statusLabel(inquiry.status)}
                  </mark>
                </div>
                <p className="admin-inquiry-message">{inquiry.message}</p>
                {inquiry.repliedAt ? <p className="admin-inquiry-replied">마지막 답변 {formatDateTime(inquiry.repliedAt)}</p> : null}
                <AdminInquiryReplyForm
                  inquiryId={inquiry.id}
                  initialReply={inquiry.adminReply ?? ""}
                  initialStatus={inquiry.status}
                />
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <p className="admin-kicker">최근 가입자</p>
          <h2>사용자별 진행 상태</h2>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>계정</th>
                <th>상태</th>
                <th>가입일</th>
                <th>예산</th>
                <th>전송 키</th>
                <th>반영</th>
                <th>최근 활동</th>
                <th>알림</th>
              </tr>
            </thead>
            <tbody>
              {userRows.map((user) => (
                <tr key={user.id}>
                  <td>
                    <strong>{user.email ?? user.name ?? "이름 없음"}</strong>
                    {user.name ? <span>{user.name}</span> : null}
                  </td>
                  <td>
                    <mark className={`admin-status ${user.status === "활성" ? "active" : ""}`}>{user.status}</mark>
                  </td>
                  <td>{formatDateTime(user.createdAt)}</td>
                  <td>{formatNumber(user._count.cards)}</td>
                  <td>{formatNumber(user.activeTokenCount)}</td>
                  <td>{formatNumber(user._count.transactions)}</td>
                  <td>{formatDateTime(user.lastActivityAt)}</td>
                  <td>{user.hasTelegram ? "설정" : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-footnote">
        <strong>최근 14일 반영 금액</strong>
        <span>{formatNumber(activeTransactionAmount)}원</span>
        <strong>최근 24시간 접속</strong>
        <span>{formatNumber(views24h)}</span>
        <strong>전체 접속 기록</strong>
        <span>{formatNumber(totalPageViews)}</span>
        <strong>미답변 문의</strong>
        <span>{formatNumber(openInquiryCount)}</span>
      </section>
    </div>
  );
}
