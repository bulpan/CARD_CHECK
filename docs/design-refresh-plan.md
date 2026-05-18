# 씀씀이 디자인 리프레시 기획서

> 개인 예산관리 / 카드 승인문자 자동분류 웹서비스 **씀씀이**의 운영 중 UI를 더 세련되고 신뢰감 있는 상용 서비스처럼 개선하기 위한 디자인 기준 문서입니다.  
> 이 문서는 Codex 작업 기준 문서로 사용합니다.

---

## 1. 프로젝트 개요

씀씀이는 사용자가 직접 만든 예산 항목에 카드 승인 SMS를 자동 반영하고, 카드별 실적까지 추적하는 개인 예산관리 웹서비스입니다.

주요 기능은 다음과 같습니다.

- 식비, 생활비, 경조사비, 의류잡화비 등 사용자 정의 예산 항목 생성
- 항목별 예산 한도 설정
- iOS 단축어 자동화 기반 카드 승인 SMS 자동 반영
- 카드별 실적 추적
- 내역 목록, 메모, 항목 이동, 선택 합산
- 라이트모드 / 다크모드

디자인 목표는 다음과 같습니다.

- 모바일에서 가장 자연스럽고 편한 예산관리 화면
- 절약 서비스 느낌은 유지하되 저렴하거나 촌스럽지 않은 인상
- 너무 금융앱처럼 딱딱하지 않고, 너무 귀엽거나 장난스럽지 않은 톤
- 계속 관리되고 있는 상용 서비스처럼 보이는 신뢰감
- 현재 기능 구조는 유지하고 UI 완성도만 높이는 방향

---

## 2. 현재 UI 진단

현재 UI는 핵심 기능이 명확하고, 예산 항목별 한도/사용액/남은 금액/카드 실적이 잘 드러납니다. 다만 상용 서비스처럼 보이기에는 다음 문제가 있습니다.

### 2.1 색상 사용이 많고 역할이 불명확함

현재 화면에는 민트, 초록, 베이지, 보라, 빨강, 회색이 동시에 사용됩니다. 이로 인해 화면이 다소 복잡하고, 브랜드 인상이 한 방향으로 정리되지 않습니다.

개선 방향:

- 브랜드 중심색은 초록/민트 계열로 통일
- 경고/초과 상태에만 주황 또는 붉은 계열 사용
- 카드 실적의 보라색은 보조 색상으로만 제한
- 베이지는 배경 전체가 아니라 보조 버튼/안내 영역에 제한적으로 사용

### 2.2 카드, 버튼, 탭의 형태가 제각각임

버튼 크기, 라운드, 테두리 두께, 배경색이 화면마다 다르게 느껴집니다. 동일한 기능군은 동일한 컴포넌트 스타일로 정리해야 합니다.

개선 방향:

- 버튼 체계: primary / secondary / muted / danger로 정리
- 카드 라운드와 padding 통일
- 탭은 segmented control 형태로 정리
- 모달, 입력폼, 태그, 진행바를 공통 토큰 기반으로 통일

### 2.3 예산 카드의 정보 밀도가 높음

예산 카드 안에 제목, 금액, 진행바 2줄, 키워드, 카드 실적 설정 버튼, 내역/수정 버튼이 한꺼번에 들어가 모바일에서 답답하게 보일 수 있습니다.

개선 방향:

- 정보 위계를 명확히 정리
- 남은 금액을 가장 크게 표시
- 사용액/한도/사용률은 보조 정보로 표시
- 기간 진행률은 작은 상태 텍스트로 정리
- 진행바는 단순화
- 액션은 `⋯` 메뉴 또는 작은 보조 버튼으로 정리

### 2.4 랜딩 화면과 실제 앱 화면의 톤 차이

랜딩 화면은 비교적 세련된 SaaS 느낌이지만, 대시보드는 생활형 가계부 앱처럼 보입니다. 두 화면의 디자인 언어를 통합해야 합니다.

개선 방향:

- 랜딩과 앱 모두 같은 색상 토큰 사용
- 실제 모바일 화면 목업을 랜딩에 적극 활용
- 과한 일러스트보다 실제 기능 중심의 신뢰감 강조

---

## 3. 추천 디자인 콘셉트

## 차분한 생활 예산 컨트롤러

씀씀이는 단순 가계부보다 “내가 정한 예산을 차분하게 지키게 해주는 도구”에 가깝습니다.

디자인 키워드:

- 차분함
- 신뢰감
- 생활 밀착
- 알뜰하지만 촌스럽지 않음
- 매일 확인하기 쉬운 화면
- 모바일 우선

디자인 원칙:

- 금액은 크게, 설명은 작고 차분하게 표시
- 화면에 보이는 색상 수를 줄임
- 카드의 정보 위계를 명확히 함
- 버튼은 크지만 투박하지 않게 설계
- 모바일에서 손가락 조작이 쉬운 터치 영역 확보
- PC에서는 최대 너비와 그리드로 빈 공간을 줄임

---

## 4. 디자인 시스템

## 4.1 CSS 토큰

### 라이트모드

```css
:root {
  --color-bg: #F7FAF8;
  --color-surface: #FFFFFF;
  --color-surface-muted: #F1F5F2;

  --color-primary: #1F7A63;
  --color-primary-hover: #17644F;
  --color-primary-soft: #E4F3EE;

  --color-accent: #2CA6A4;
  --color-accent-soft: #E6F7F6;

  --color-warning: #B7791F;
  --color-warning-soft: #FFF4DC;

  --color-danger: #C05621;
  --color-danger-soft: #FDEDE7;

  --color-success: #20805F;
  --color-success-soft: #E4F3EA;

  --color-purple: #6254C8;
  --color-purple-soft: #F0EEFF;

  --color-text: #16202A;
  --color-text-secondary: #51606A;
  --color-text-tertiary: #7B878E;

  --color-border: #DDE5DF;
  --color-border-strong: #C9D6CE;

  --shadow-card: 0 8px 24px rgba(22, 32, 42, 0.06);
  --shadow-floating: 0 16px 40px rgba(22, 32, 42, 0.10);
}
```

### 다크모드

```css
[data-theme="dark"] {
  --color-bg: #0F1715;
  --color-surface: #17211E;
  --color-surface-muted: #1E2A26;

  --color-primary: #55C3A4;
  --color-primary-hover: #73D4BA;
  --color-primary-soft: rgba(85, 195, 164, 0.14);

  --color-accent: #64D5D0;
  --color-accent-soft: rgba(100, 213, 208, 0.14);

  --color-warning: #E6B75A;
  --color-warning-soft: rgba(230, 183, 90, 0.14);

  --color-danger: #F28B68;
  --color-danger-soft: rgba(242, 139, 104, 0.14);

  --color-success: #6CD0A9;
  --color-success-soft: rgba(108, 208, 169, 0.14);

  --color-purple: #A89CFF;
  --color-purple-soft: rgba(168, 156, 255, 0.14);

  --color-text: #EEF6F3;
  --color-text-secondary: #B7C5C0;
  --color-text-tertiary: #84938E;

  --color-border: #2B3A35;
  --color-border-strong: #3A4C45;

  --shadow-card: 0 8px 24px rgba(0, 0, 0, 0.24);
  --shadow-floating: 0 16px 40px rgba(0, 0, 0, 0.36);
}
```

### 공통 토큰

```css
:root {
  --font-sans: "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;

  --text-xs: 12px;
  --text-sm: 13px;
  --text-md: 15px;
  --text-lg: 17px;
  --text-xl: 22px;
  --text-2xl: 28px;
  --text-3xl: 36px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;

  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --radius-pill: 999px;
}
```

금액 표시는 반드시 다음 속성을 권장합니다.

```css
.amount,
.money,
.stat-number {
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
}
```

---

## 5. 공통 컴포넌트 가이드

## 5.1 App Shell

```css
.app-shell {
  min-height: 100dvh;
  background:
    radial-gradient(circle at top right, rgba(44, 166, 164, 0.10), transparent 32rem),
    var(--color-bg);
  color: var(--color-text);
  font-family: var(--font-sans);
}

.app-container {
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  padding: 20px 16px 40px;
}

@media (min-width: 768px) {
  .app-container {
    padding: 32px 24px 56px;
  }
}
```

## 5.2 Top Bar

```css
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

.logo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--text-lg);
  font-weight: 800;
  letter-spacing: -0.04em;
}

.logo-mark {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: linear-gradient(135deg, #34C7B5, #3B82F6);
  box-shadow: 0 0 0 6px rgba(44, 166, 164, 0.12);
}
```

상단에서 `이전` 버튼은 상세 화면에서만 노출합니다. 대시보드 기본 화면에서는 로고, 새로고침, 테마 토글 정도만 노출하는 것을 권장합니다.

## 5.3 Segmented Tab

```css
.segmented {
  display: flex;
  padding: 4px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-muted);
  border: 1px solid var(--color-border);
}

.segmented button {
  height: 36px;
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--color-text-secondary);
  background: transparent;
  border: 0;
}

.segmented button[aria-selected="true"] {
  background: var(--color-surface);
  color: var(--color-primary);
  box-shadow: 0 2px 8px rgba(22, 32, 42, 0.06);
}
```

## 5.4 Button

```css
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 0 16px;
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  font-weight: 700;
  border: 1px solid transparent;
  cursor: pointer;
}

.btn-primary {
  color: #fff;
  background: var(--color-primary);
}

.btn-primary:hover {
  background: var(--color-primary-hover);
}

.btn-secondary {
  color: var(--color-text);
  background: var(--color-surface);
  border-color: var(--color-border);
}

.btn-muted {
  color: var(--color-text-secondary);
  background: var(--color-surface-muted);
}

.btn-danger {
  color: var(--color-danger);
  background: var(--color-danger-soft);
}
```

버튼 역할:

- `+ 새 항목 추가`: primary
- `누락 문자 반영`: secondary
- `내역`, `수정`, `설정`: 작은 secondary 또는 ghost
- `삭제`: danger

## 5.5 Card

```css
.card {
  padding: var(--space-5);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
}
```

## 5.6 Progress Bar

```css
.progress {
  position: relative;
  overflow: hidden;
  width: 100%;
  height: 12px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-muted);
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--color-primary);
  transition: width 240ms ease;
}

.progress-fill.warning {
  background: var(--color-warning);
}

.progress-fill.danger {
  background: var(--color-danger);
}

.progress-meta {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
}
```

## 5.7 Tag

```css
.tag {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 10px;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 700;
  color: var(--color-primary);
  background: var(--color-primary-soft);
  border: 1px solid rgba(31, 122, 99, 0.14);
}
```

## 5.8 Input

```css
.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field label {
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--color-text);
}

.input {
  width: 100%;
  min-height: 48px;
  padding: 0 14px;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--text-md);
}

.input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 4px var(--color-primary-soft);
}
```

## 5.9 Modal

```css
.modal-panel {
  width: min(100% - 32px, 440px);
  border-radius: 24px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-floating);
  padding: 24px;
}

.modal-title {
  font-size: var(--text-xl);
  font-weight: 850;
  letter-spacing: -0.04em;
}

.modal-actions {
  display: flex;
  gap: 8px;
  margin-top: 24px;
}

.modal-actions .btn {
  flex: 1;
}
```

---

## 6. 화면별 개선안

## 6.1 랜딩 화면

현재 랜딩은 방향성이 좋지만 실제 앱 화면과 톤을 더 맞춰야 합니다.

권장 메인 카피:

```text
카드 승인문자만으로
예산이 자동 정리됩니다.
```

권장 보조 문구:

```text
식비, 생활비, 경조사비처럼 내가 정한 한도에 맞춰
사용액과 남은 금액을 실시간으로 확인하세요.
```

권장 CTA:

```text
무료로 시작하기
작동 방식 보기
```

권장 구조:

```text
[상단 네비게이션]

[히어로]
왼쪽:
- 메인 카피
- 설명
- CTA 2개
- 신뢰 배지: iOS 단축어 · 카드별 실적 · 항목별 예산

오른쪽:
- 실제 모바일 화면 목업
- 작은 알림 카드 1개
- 자동 분류 예시 2개

[작동 방식]
1. 예산 항목 만들기
2. 카드 승인문자 자동 반영
3. 남은 금액과 카드 실적 확인

[왜 씀씀이인가]
- 내가 정한 항목 기준
- 카드별 실적 추적
- 문자 기반 자동화
- 불필요한 소비 분석 없음

[하단 CTA]
```

## 6.2 로그인 / 회원가입 화면

권장 구조:

```text
┌────────────────────────┐
│ 씀씀이                 │
│ 다시 오신 걸 환영해요   │
│                        │
│ [이메일]               │
│ [비밀번호]             │
│ [로그인]               │
│                        │
│ 비밀번호를 잊으셨나요?  │
│ 아직 계정이 없나요? 가입하기 │
└────────────────────────┘
```

가이드:

- 입력창 높이 48px
- placeholder만 사용하지 말고 label 제공
- 로그인 버튼은 full width, 최대 너비 420px
- 회원가입 화면에는 안심 문구 추가 가능

예시 문구:

```text
가입 후 바로 예산 항목을 만들고 카드 승인문자를 연결할 수 있어요.
```

## 6.3 예산관리 대시보드

모바일 권장 구조:

```text
상단
씀씀이                         [새로고침] [테마]

요약 카드
이번 달 남은 예산
2,716,270원
사용 5,983,730원 · 전체 한도 8,700,000원
[전체 진행률 바]

탭
[예산관리] [설정]

예산 항목
[생활비 카드]
[경조사 카드]

액션
[+ 새 항목 추가]
[누락 문자 반영]

카드 실적
[신한카드]
[삼성카드]

문의/도움말
```

예산 카드 권장 구조:

```text
┌────────────────────────────┐
│ 생활비              [⋯]     │
│ 186,451원 남음              │
│ 사용 1,513,549원 / 한도 1,700,000원 │
│ ███████████░ 89%            │
│ 기간 66% 경과 · 지출 빠름    │
│ 신한카드(017)  삼성6453      │
└────────────────────────────┘
```

상태 표현:

- 정상: primary
- 주의: warning
- 초과: danger
- 여유/달성: success

## 6.4 내역 목록 / 메모 / 이동 / 선택 합산

권장 구조:

```text
[생활비 내역]
2026.05

[검색/필터]
[전체] [식비] [교통] [카드별]

5월 10일 토요일
□ 스타벅스           -6,800원
  신한카드(017) · 메모 없음

□ 이마트             -43,200원
  삼성6453 · 장보기

하단 선택바
2건 선택됨     합계 50,000원
[이동] [메모] [삭제]
```

선택 합산 바:

```css
.selection-bar {
  position: sticky;
  bottom: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: 12px 14px;
  border-radius: var(--radius-lg);
  background: var(--color-text);
  color: var(--color-surface);
  box-shadow: var(--shadow-floating);
}
```

가이드:

- 날짜별 그룹핑
- 금액 오른쪽 정렬
- 카드명/키워드/메모는 13px 보조 텍스트
- 선택 모드에서만 하단 선택바 표시
- 모바일 터치 영역 최소 44px 이상

## 6.5 카드 실적 영역

현재 카드 실적은 보라색이 강하므로 예산 카드와 같은 시스템 안으로 정리합니다.

권장 구조:

```text
카드 실적

┌────────────────────────────┐
│ 신한카드(017)        [설정] │
│ 실적 달성                  │
│ 사용 1,290,409원 / 목표 1,200,000원 │
│ █████████████ 108%          │
└────────────────────────────┘

┌────────────────────────────┐
│ 삼성6453             [설정] │
│ 519,462원 남음              │
│ 사용 280,538원 / 목표 800,000원 │
│ ████░░░░░░ 35%              │
└────────────────────────────┘
```

가이드:

- 보라색은 보조 강조색으로만 사용
- 배경은 `surface`
- 실적 달성은 큰 보라 텍스트보다 작은 상태 배지로 표현
- 예산 카드와 동일한 radius, padding, border 사용

## 6.6 설정 탭

권장 구조:

```text
설정

예산 항목
- 항목 관리
- 키워드 관리
- 한도 초기화 기준

카드 실적
- 카드별 목표 설정
- 실적 제외 항목

자동 반영
- iOS 단축어 연결 상태
- 문자 인식 규칙
- 누락 문자 반영

계정
- 개인정보
- 로그아웃
```

설정 행:

```css
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 56px;
  padding: 14px 0;
  border-bottom: 1px solid var(--color-border);
}
```

## 6.7 iOS 단축어 안내 화면

권장 구조:

```text
iOS 단축어로 승인문자를 자동 반영해요

준비물
- iPhone
- 카드 승인 SMS
- 씀씀이 계정

설정 단계
1. 단축어 추가하기
2. 자동화에서 메시지 조건 설정
3. 승인문자 도착 시 씀씀이로 전송
4. 테스트 문자 반영 확인

[단축어 추가하기]
[설정 예시 보기]
```

주의사항은 빨간 경고 박스보다 부드러운 안내 박스로 처리합니다.

예시 문구:

```text
알아두세요
카드사 문자 형식에 따라 처음 1~2건은 직접 확인이 필요할 수 있어요.
```

---

## 7. PC 레이아웃 개선안

현재 PC 화면은 모바일 카드를 그대로 넓게 펼친 느낌이므로 빈 공간이 어색하게 보일 수 있습니다.

권장 구조:

```text
최대 너비 1180px

상단 네비게이션

요약 영역
┌────────────────────────────┐
│ 전체 예산 요약              │
└────────────────────────────┘

본문 2열
왼쪽 2/3: 예산 항목 카드 그리드
오른쪽 1/3: 카드 실적 / 자동화 상태 / 도움말

하단: 문의, 공지
```

또는 현재 구조 유지 시:

```css
.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 1024px) {
  .dashboard-shell {
    max-width: 1180px;
    margin: 0 auto;
    padding: 32px 24px;
  }

  .budget-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(360px, 1fr));
    gap: 16px;
  }

  .card-performance-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(360px, 1fr));
    gap: 16px;
  }
}
```

PC에서 `누락 문자 반영`, `+ 새 항목 추가` 버튼은 오른쪽에 따로 크게 띄우지 말고 예산 항목 섹션 헤더의 툴바로 배치합니다.

```text
예산 항목                      [누락 문자 반영] [+ 새 항목 추가]
```

---

## 8. 핵심 와이어프레임

## 8.1 모바일 대시보드

```text
┌─────────────────────────────┐
│ 씀씀이              ↻   🌙   │
├─────────────────────────────┤
│ 이번 달 남은 예산            │
│ 2,716,270원                  │
│ 사용 5,983,730원 / 한도 8,700,000원 │
│ ███████░░░ 69%               │
│ 최신 상태 · 방금 업데이트됨   │
├─────────────────────────────┤
│ [예산관리] [설정]             │
├─────────────────────────────┤
│ 생활비                   ⋯   │
│ 186,451원 남음               │
│ 사용 1,513,549원 / 한도 1,700,000원 │
│ █████████░ 89%               │
│ 기간 66% 경과 · 지출 빠름     │
│ 신한카드(017) 삼성6453        │
├─────────────────────────────┤
│ 경조사                   ⋯   │
│ 2,529,819원 남음             │
│ 사용 4,470,181원 / 한도 7,000,000원 │
│ ██████░░░░ 64%               │
│ 기간 36% 경과 · 지출 빠름     │
├─────────────────────────────┤
│ [+ 새 항목 추가]              │
│ [누락 문자 반영]              │
├─────────────────────────────┤
│ 카드 실적                    │
│ 신한카드(017)                │
│ 달성 완료                    │
│ ███████████ 108%             │
└─────────────────────────────┘
```

## 8.2 내역 선택 합산 화면

```text
┌─────────────────────────────┐
│ 생활비 내역            완료  │
├─────────────────────────────┤
│ [검색]                       │
│ [전체] [신한] [삼성] [메모 있음] │
├─────────────────────────────┤
│ 5월 10일 토요일              │
│ □ 마트              43,200원 │
│   삼성6453 · 장보기          │
│ □ 카페               6,800원 │
│   신한카드(017)              │
│ □ 편의점             3,200원 │
│   신한카드(017)              │
├─────────────────────────────┤
│ 선택 2건 · 합계 50,000원      │
│ [이동] [메모] [삭제]          │
└─────────────────────────────┘
```

## 8.3 iOS 단축어 안내 화면

```text
┌─────────────────────────────┐
│ iOS 단축어 연결              │
│ 승인문자를 자동으로 반영해요   │
├─────────────────────────────┤
│ 연결 상태                    │
│ 아직 테스트 전이에요          │
│ [테스트 문자 반영하기]         │
├─────────────────────────────┤
│ 1. 단축어 추가하기            │
│ 씀씀이 전송 단축어를 추가합니다.│
│ [단축어 추가]                 │
├─────────────────────────────┤
│ 2. 메시지 자동화 만들기       │
│ 카드 승인문자가 오면 실행되게 설정합니다. │
├─────────────────────────────┤
│ 3. 반영 확인하기              │
│ 예산 항목과 카드 실적에 반영되는지 확인합니다. │
└─────────────────────────────┘
```

---

## 9. 적용 우선순위

1. 디자인 토큰 및 공통 스타일 추가
2. 예산관리 대시보드 개선
3. 예산 카드 컴포넌트 개선
4. 카드 실적 영역 개선
5. 내역 목록 / 선택 합산 / 메모 / 이동 UI 개선
6. 설정 탭 개선
7. 로그인 / 회원가입 개선
8. iOS 단축어 안내 개선
9. 랜딩 화면 톤 통일
10. 라이트/다크모드 QA

---

## 10. Codex 작업 시 주의사항

Codex는 다음 원칙을 반드시 지켜야 합니다.

- 기능 로직, API, DB 구조는 임의로 변경하지 않습니다.
- 운영 중인 서비스이므로 한 번에 대규모 변경하지 않습니다.
- 화면 단위로 작게 수정합니다.
- 기존 클래스명을 무리하게 삭제하지 말고 점진 적용합니다.
- 라이트모드와 다크모드를 모두 확인합니다.
- 모바일 화면을 먼저 확인하고 PC를 보정합니다.
- 금액 계산, 예산 계산, 카드 실적 계산 로직은 건드리지 않습니다.
- 기존 기능을 제거하지 않습니다.
- 디자인 개선 중 문구는 더 명확하게 바꿀 수 있지만 기능 설명을 왜곡하지 않습니다.

---

## 11. 최종 목표

씀씀이는 “가계부를 예쁘게 꾸미는 서비스”보다 “내가 정한 예산을 차분하게 지키게 해주는 도구”로 보여야 합니다.

최종 UI는 다음 인상을 줘야 합니다.

- 내 돈을 맡겨도 될 만큼 신뢰감 있음
- 매일 들어와도 피로하지 않음
- 모바일에서 자연스럽고 빠르게 확인 가능
- 절약 서비스답지만 저렴해 보이지 않음
- 운영자가 계속 관리하고 있는 상용 서비스처럼 보임
