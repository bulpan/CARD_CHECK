import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "iOS 단축어 자동화 설정 방법 | 씀씀이",
  description: "씀씀이 AutoSmsAlim 단축어를 설치하고 메시지 자동화에 연결하는 단계별 안내"
};

const keywordExamples = ["승인", "이용", "일시불", "체크", "신한", "국민", "삼성", "현대", "롯데", "우리"];
const screenshotSteps = [
  { number: 7205, description: '단축어 다운로드 및 "다음에서 열기" 터치' },
  { number: 7206, description: '"다운로드에서 열기" 터치' },
  { number: 7207, description: "다운로드된 단축어 확인 및 터치" },
  { number: 7208, description: '"AutoSmsAlim" 아래 "단축어 추가" 터치' },
  { number: 7209, description: '설치된 화면이며 확인하고 "뒤로가기" 터치' },
  { number: 7210, description: '단축어 메인화면에 좌상단에 설치된 "AutoSmsAlim" 확인후 맨아래 "자동화" 터치' },
  { number: 7211, description: '"새로운 자동화" 터치' },
  { number: 7212, description: '아래 "메시지" 버튼 터치' },
  {
    number: 7213,
    description:
      "메시지 포함 입력을 눌러서 연결하려는 카드 이름(sms 내용을 보고) 입력해야함. sms의 내용에서 추출해서 비교하는 방식임"
  },
  { number: 7214, description: '맨아래 "즉시 실행" 선택하고 "다음" 터치' },
  { number: 7215, description: "추가된 내용 확인" },
  { number: 7216, description: "sms 자동화 세팅 완료" },
  { number: 7217, description: '첫 sms가 수신되었을때 여기서 "허용"을 터치해야 앞으로 자동으로 정보가 연동됨' }
];

export default function IosShortcutGuidePage() {
  return (
    <article className="shortcut-guide-page">
      <section className="shortcut-guide-hero">
        <div>
          <p className="shortcut-guide-kicker">iPhone 설정 가이드</p>
          <h1>단축어 설치 후, 자동화까지 연결해야 합니다.</h1>
          <p>
            씀씀이에서 내려받는 파일은 “승인 문자를 씀씀이로 전송하는 단축어”입니다. 실제 자동 실행은
            iPhone의 <strong>단축어 앱 → 자동화</strong>에서 메시지 조건을 직접 만들어 연결해야 합니다.
          </p>
        </div>
        <div className="shortcut-guide-note">
          <span>핵심</span>
          <strong>단축어 다운로드만으로는 자동 실행되지 않아요.</strong>
          <p>메시지를 받을 때 실행되는 자동화에 설치한 단축어를 연결해야 카드 승인 문자가 반영됩니다.</p>
          <p>카카오톡 웹뷰(인앱 브라우저)에서는 단축어 다운로드가 불가하니 Safari에서 열어 진행해 주세요.</p>
        </div>
      </section>

      <section className="shortcut-guide-section shortcut-prepare-section">
        <div className="shortcut-guide-section-head">
          <p className="shortcut-guide-kicker">준비물</p>
          <h2>시작 전에 이것만 확인해 주세요.</h2>
        </div>
        <div className="shortcut-prepare-grid">
          <div className="shortcut-prepare-card">
            <strong>Safari로 열기</strong>
            <p>카카오톡 웹뷰(인앱 브라우저)에서는 다운로드가 되지 않으니 Safari에서 열어 진행합니다.</p>
          </div>
          <div className="shortcut-prepare-card">
            <strong>단축어 앱 설치</strong>
            <p>iPhone 기본 앱인 단축어 앱이 있어야 합니다. 삭제했다면 App Store에서 다시 설치해 주세요.</p>
          </div>
          <div className="shortcut-prepare-card">
            <strong>카드 승인 문자 예시</strong>
            <p>자동화의 포함 문구는 실제 승인 문자에 반복해서 들어가는 카드명 또는 끝번호 기준으로 잡는 것이 가장 안전합니다.</p>
          </div>
          <div className="shortcut-prepare-card">
            <strong>첫 승인 1회 허용</strong>
            <p>처음 자동화가 실행되면 전송 허용 확인이 뜹니다. 이 1회 허용을 해야 이후부터 자동 반영됩니다.</p>
          </div>
        </div>
      </section>

      <section className="shortcut-guide-section">
        <div className="shortcut-guide-section-head">
          <p className="shortcut-guide-kicker">전체 순서</p>
          <h2>처음 한 번만 천천히 설정하면 됩니다.</h2>
        </div>
        <div className="shortcut-step-list">
          <div className="shortcut-step">
            <span>1</span>
            <div>
              <h3>씀씀이에서 AutoSmsAlim 다운로드</h3>
              <p>로그인 후 설정 탭에서 AutoSmsAlim 단축어 파일을 내려받고, 단축어 앱에 추가합니다.</p>
            </div>
          </div>
          <div className="shortcut-step">
            <span>2</span>
            <div>
              <h3>단축어 앱에서 자동화 탭 열기</h3>
              <p>iPhone 기본 앱인 단축어를 열고 하단의 자동화 탭을 누른 뒤 새 자동화를 추가합니다.</p>
            </div>
          </div>
          <div className="shortcut-step">
            <span>3</span>
            <div>
              <h3>메시지 받기 조건 만들기</h3>
              <p>자동화 항목에서 메시지를 선택하고, 카드 승인 문자에 들어있는 포함 문구를 입력합니다.</p>
            </div>
          </div>
          <div className="shortcut-step">
            <span>4</span>
            <div>
              <h3>설치한 AutoSmsAlim 연결</h3>
              <p>다음 단계에서 “단축어 실행” 동작을 선택하고, 방금 설치한 AutoSmsAlim을 지정합니다.</p>
            </div>
          </div>
          <div className="shortcut-step">
            <span>5</span>
            <div>
              <h3>첫 실행 때 도메인 전송 동의</h3>
              <p>
                실제 카드 문자가 와서 자동화가 처음 실행되면 iPhone이 <strong>card.carrera74.com</strong>으로
                데이터 전송을 허용할지 묻습니다. 이때 허용해야 이후부터 자동 반영됩니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="shortcut-guide-section">
        <div className="shortcut-guide-section-head">
          <p className="shortcut-guide-kicker">상세 캡처</p>
          <h2>이미지 순서대로 따라 설정하세요.</h2>
          <p>아래 번호와 설명 순서대로 따라 설정하면 됩니다.</p>
        </div>
        <div className="shortcut-shot-grid" aria-label="iOS 자동화 설정 상세 캡처">
          {screenshotSteps.map((step, index) => (
            <figure className="shortcut-shot-card" key={step.number}>
              <figcaption>
                <strong>
                  {index + 1}. {step.description}
                </strong>
              </figcaption>
              <div className="shortcut-shot-media">
                <Image
                  src={`/ios-shortcut-guide/screenshots/IMG_${step.number}.png`}
                  alt={`iOS 자동화 설정 캡처 ${index + 1}`}
                  fill
                  sizes="(max-width: 820px) 100vw, 50vw"
                />
              </div>
            </figure>
          ))}
        </div>
      </section>

      <section className="shortcut-guide-section shortcut-keyword-section">
        <div>
          <p className="shortcut-guide-kicker">포함 문구 예시</p>
          <h2>카드 문자에 실제로 들어있는 단어를 쓰세요.</h2>
          <p>
            가장 안전한 방법은 내 카드 승인 문자에 반복해서 등장하는 카드명, 카드 끝번호, 승인 문구를 함께 쓰는
            것입니다.
          </p>
        </div>
        <div className="shortcut-keyword-list" aria-label="메시지 포함 문구 예시">
          {keywordExamples.map((keyword) => (
            <span key={keyword}>{keyword}</span>
          ))}
        </div>
      </section>

      <section className="shortcut-guide-section">
        <div className="shortcut-guide-section-head">
          <p className="shortcut-guide-kicker">문제 해결</p>
          <h2>반영이 안 될 때는 여기부터 확인하세요.</h2>
        </div>
        <div className="shortcut-check-list">
          <div>
            <strong>단축어만 설치하고 자동화를 만들지 않은 경우</strong>
            <p>단축어 앱의 자동화 탭에서 메시지 받기 조건과 AutoSmsAlim 연결을 추가해야 합니다.</p>
          </div>
          <div>
            <strong>포함 문구가 실제 문자와 다른 경우</strong>
            <p>카드사 문자 원문에 들어있는 단어로 다시 지정합니다. 카드명이나 카드 끝번호를 함께 쓰면 좋습니다.</p>
          </div>
          <div>
            <strong>첫 실행 동의를 누르지 않은 경우</strong>
            <p>처음 전송 때 나타나는 card.carrera74.com 전송 허용 확인창에서 허용을 눌러야 합니다.</p>
          </div>
          <div>
            <strong>문자가 왔는데 네트워크가 불안정했던 경우</strong>
            <p>대시보드의 누락 문자 반영 기능에 카드 승인 문자 원문을 붙여넣어 복구할 수 있습니다.</p>
          </div>
        </div>
      </section>

      <div className="shortcut-guide-actions">
        <Link className="btn landing-primary" href="/app">
          설정 화면으로 이동
        </Link>
        <Link className="btn landing-secondary" href="/">
          소개 페이지로 돌아가기
        </Link>
      </div>
    </article>
  );
}
