import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/server/auth";
import AdSenseSlot from "@/components/AdSenseSlot";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect("/app");

  const ctaHref = user ? "/app" : "/signup";
  const ctaLabel = user ? "내 예산 보러가기" : "초대코드로 시작하기";

  return (
    <div className="landing">
      <section className="landing-hero">
        <div className="landing-hero-shade" />
        <div className="landing-hero-inner">
          <div className="landing-hero-copy">
            <div className="landing-eyebrow">개인 운영 베타 · 생활 예산 컨트롤러</div>
            <div className="landing-title-row">
              <h1 className="landing-title">
                정한 예산 안에서,
                <br />
                생활비를 차분하게 지켜요.
              </h1>
              <span className="landing-platform-note">아이폰만 가능 · 안드로이드 준비중</span>
            </div>
            <p className="landing-subtitle">
              씀씀이는 가계부를 예쁘게 꾸미는 서비스보다, 내가 정한 한도를 넘기지 않게 돕는 생활 예산 도구에
              가깝습니다. 카드 승인 문자가 들어오면 항목별 사용액과 남은 예산을 바로 계산합니다.
            </p>
            <div className="landing-beta-note">
              현재는 적극 공개 서비스가 아니라 초대받은 사용자만 이용하는 개인 운영 베타입니다. 카드사·금융기관
              공식 서비스가 아니며, 이용 전 약관과 개인정보처리방침을 확인해 주세요.
            </div>
            <div className="landing-hero-points" aria-label="씀씀이 핵심 기능">
              <span>항목별 한도 직접 설정</span>
              <span>승인 즉시 잔여 예산 반영</span>
              <span>카드 실적은 따로 추적</span>
            </div>
            <div className="landing-actions landing-actions-desktop">
              <Link className="btn landing-primary" href={ctaHref}>
                {ctaLabel}
              </Link>
              <a className="btn landing-secondary" href="#how">
                동작 방식 보기
              </a>
            </div>
          </div>

          <div className="landing-hero-visual" aria-label="씀씀이 서비스 화면 예시">
            <div className="landing-visual-card">
              <div className="landing-visual-image">
                <Image
                  src="/landing/card-service-hero.png"
                  alt="승인 문자가 식비와 의류·잡화 등 예산 항목별 대시보드와 실시간 알림으로 정리되는 모습"
                  fill
                  priority
                  sizes="(max-width: 760px) 88vw, 520px"
                />
              </div>
              <div className="landing-alert-chip">
                <span>실시간 반영</span>
                <strong>생활비 12,000원 반영 완료</strong>
              </div>
              <div className="landing-visual-summary">
                <div>
                  <span>연결 방식</span>
                  <strong>AutoSmsAlim 단축어 · 안드로이드 준비중</strong>
                </div>
                <div>
                  <span>사용 목적</span>
                  <strong>예산 통제 · 실적 보조 추적</strong>
                </div>
              </div>
              <div className="landing-real-shot" aria-label="실제 모바일 화면 예시">
                <div className="landing-real-shot-copy">
                  <span>실제 화면 예시</span>
                  <strong>모바일에서 가장 편하게 보이도록 정리했습니다</strong>
                  <p>예산관리 탭에서 항목별 잔여 금액, 사용률, 카드 실적을 한눈에 확인할 수 있습니다.</p>
                </div>
                <div className="landing-real-shot-device">
                  <Image
                    src="/landing/IMG_7219.jpg"
                    alt="씀씀이 모바일 예산관리 화면 실제 캡처"
                    fill
                    sizes="(max-width: 560px) 68vw, 170px"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="landing-hero-bottom">
            <div className="landing-budget-strip" aria-label="예산 항목 예시">
              <div>
                <span>식비</span>
                <strong>잔여 128,000원</strong>
              </div>
              <div>
                <span>의류·잡화</span>
                <strong>잔여 84,000원</strong>
              </div>
              <div>
                <span>생활비</span>
                <strong>사용 62% · 안정적</strong>
              </div>
            </div>
            <div className="landing-cost-note">
              ※ 카드 승인 문자 수신을 위해 카드사 SMS 알림 서비스를 켜야 하며, 카드사별로 월 몇백 원 수준의
              문자 알림 비용이 발생할 수 있습니다.
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-section-head">
          <p className="landing-kicker">이런 소비 관리가 필요하다면</p>
          <h2>카드 실적보다 먼저, 내 생활 예산을 지키는 일.</h2>
        </div>
        <div className="landing-card-grid">
          <div className="landing-card">
            <span className="landing-card-icon">01</span>
            <h3>식비 예산이 자꾸 넘어간다면</h3>
            <p>외식, 카페, 마트처럼 자주 쓰는 지출을 식비 항목으로 묶고 남은 금액을 바로 봅니다.</p>
          </div>
          <div className="landing-card">
            <span className="landing-card-icon">02</span>
            <h3>의류·잡화 소비를 따로 보고 싶다면</h3>
            <p>쇼핑, 편의, 구독 등 원하는 항목을 직접 만들고 예산 리셋일도 항목별로 정합니다.</p>
          </div>
          <div className="landing-card">
            <span className="landing-card-icon">03</span>
            <h3>승인 직후 잔여 예산을 알고 싶다면</h3>
            <p>웹에서 바로 확인하고, 필요하면 텔레그램 알림으로도 받아볼 수 있습니다.</p>
          </div>
        </div>
      </section>

      <section className="landing-section landing-flow" id="how">
        <div className="landing-section-head">
          <p className="landing-kicker">동작 방식</p>
          <h2>승인 문자가 오면 예산 항목별로 정리됩니다.</h2>
        </div>
        <div className="flow-steps">
          <div className="flow-step">
            <div className="flow-number">1</div>
            <h3>예산 항목 만들기</h3>
            <p>식비, 의류·잡화, 생활비, 카드 실적용 항목처럼 원하는 한도와 리셋일을 설정합니다.</p>
          </div>
          <div className="flow-step">
            <div className="flow-number">2</div>
            <h3>문자 자동 분류</h3>
            <p>iOS 단축어를 연결하면 승인 문자에서 금액과 항목을 찾습니다. Android 앱은 오픈 준비중입니다.</p>
          </div>
          <div className="flow-step">
            <div className="flow-number">3</div>
            <h3>잔여 예산과 실적 확인</h3>
            <p>항목별 누적/잔여 금액을 웹에서 보고, 필요하면 텔레그램 알림과 카드 실적을 함께 확인합니다.</p>
          </div>
        </div>
      </section>

      <section className="landing-section landing-os" id="setup">
        <div className="landing-section-head">
          <p className="landing-kicker">설정</p>
          <h2>iPhone부터 바로 쓰고, Android 앱은 준비중입니다.</h2>
        </div>
        <div className="os-grid">
          <div className="os-panel">
            <div className="os-label">iOS</div>
            <h3>단축어 다운로드</h3>
            <p>로그인 후 내 전송 키가 포함된 단축어 파일을 내려받아 승인 문자 자동 분류를 설정합니다.</p>
            <Link className="os-guide-link" href="/ios-shortcut-guide">
              iOS 자동화 설정 방법 보기
            </Link>
          </div>
          <div className="os-panel">
            <div className="os-label">Android</div>
            <h3>Android 앱 오픈 준비중</h3>
            <p>앱에서 카드 승인 문자만 감지해 웹 대시보드와 앱 알림에 반영하는 방식을 준비하고 있습니다.</p>
          </div>
          <div className="os-panel">
            <div className="os-label">Alert</div>
            <h3>텔레그램 알림 선택</h3>
            <p>iPhone 사용자나 공동 알림이 필요하면 chat_id를 입력해 결제 직후 잔여 예산 알림을 받을 수 있습니다.</p>
          </div>
          <div className="os-panel os-panel-wide">
            <div className="os-label">SMS</div>
            <h3>카드 승인 문자 비용</h3>
            <p>
              자동 분류는 카드 승인 문자 내용을 기준으로 동작합니다. 카드사 SMS 알림은 카드사마다 월 몇백 원
              수준의 유료 옵션일 수 있습니다.
            </p>
          </div>
        </div>
      </section>

      <section className="landing-section landing-faq">
        <div className="landing-section-head">
          <p className="landing-kicker">FAQ</p>
          <h2>처음 쓰기 전에 궁금한 것들</h2>
        </div>
        <div className="faq-list">
          <details>
            <summary>카드사 계정 연동이 필요한가요?</summary>
            <p>아니요. 카드사 로그인 없이, 사용자가 받은 승인 문자를 자동화로 전송하는 방식입니다.</p>
          </details>
          <details>
            <summary>텔레그램을 꼭 써야 하나요?</summary>
            <p>아니요. 알림은 선택이고, 기본은 웹 대시보드에서 항목별 누적/잔여 예산을 확인하는 방식입니다.</p>
          </details>
          <details>
            <summary>카드 실적 관리는 안 하나요?</summary>
            <p>할 수 있습니다. 항목명이나 실적 기준에 맞춘 예산 항목을 만들면 카드 실적 확인도 함께 볼 수 있습니다.</p>
          </details>
          <details>
            <summary>문자 원문을 저장하나요?</summary>
            <p>아니요. 기본은 원문 미저장이고, 가맹점 없이 금액·시간·카드 라벨 중심의 최소 정보만 저장합니다.</p>
          </details>
          <details>
            <summary>무료로 쓸 수 있나요?</summary>
            <p>현재는 무료 개인 베타로 운영하며, 초대받은 사용자만 가입할 수 있습니다.</p>
          </details>
          <details>
            <summary>문자 알림 비용이 따로 있나요?</summary>
            <p>
              서비스 이용료는 무료를 전제로 하지만, 카드 승인 문자를 받으려면 카드사 SMS 알림 서비스를 켜야 할 수
              있습니다. 이 비용은 카드사마다 다르며 보통 월 몇백 원 수준으로 발생할 수 있습니다.
            </p>
          </details>
        </div>
      </section>

      <div>
        <AdSenseSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME} />
      </div>
    </div>
  );
}
