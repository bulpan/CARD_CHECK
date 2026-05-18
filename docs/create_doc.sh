#!/usr/bin/env bash
set -euo pipefail

mkdir -p docs

cat > docs/design-refresh-plan.md <<'EOF'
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
EOF

cat > docs/codex-implementation-prompts.md <<'EOF'
# 씀씀이 Codex 구현 프롬프트 모음

> 이 문서는 `docs/design-refresh-plan.md`를 실제 코드에 반영하기 위해 Codex에게 단계별로 전달할 프롬프트 모음입니다.  
> 운영 중인 서비스이므로 한 번에 전체를 바꾸지 말고 Phase 단위로 진행합니다.

---

## 0. Codex 마스터 프롬프트

아래 프롬프트를 Codex에게 처음 전달합니다.

```text
이 프로젝트는 현재 운영 중인 개인 예산관리/카드 승인문자 자동분류 웹서비스 “씀씀이”입니다.

목표:
현재 기능 구조는 유지하면서 UI를 더 세련되고 신뢰감 있는 상용 서비스처럼 개선하려고 합니다.
완전히 다른 서비스처럼 바꾸지 말고, 기존 기능을 더 정돈된 모바일 우선 UI로 다듬어주세요.

중요한 원칙:
- 기능 로직, API, DB 구조는 임의로 변경하지 마세요.
- 모바일 사용성을 최우선으로 봐주세요.
- 라이트/다크모드를 모두 고려해주세요.
- 과한 보라색, 과한 그라데이션, 복잡한 카드 중첩은 피해주세요.
- 절약/가계부 느낌은 살리되 저렴해 보이면 안 됩니다.
- 버튼, 카드, 탭, 입력폼, 모달은 공통 디자인 토큰을 사용해주세요.
- 한 번에 모든 화면을 바꾸지 말고 작은 단위로 안전하게 수정해주세요.

디자인 기준 문서:
- /docs/design-refresh-plan.md

우선 1단계로 디자인 토큰과 공통 컴포넌트 스타일만 정리해주세요.
```

---

## 1. Phase 1: 디자인 토큰 / 공통 스타일 적용

```text
현재 프로젝트에 디자인 시스템 토큰을 추가해줘.

목표:
- 라이트/다크모드 컬러 토큰 정리
- spacing, radius, shadow, typography 토큰 추가
- 기존 기능과 컴포넌트 구조는 최대한 건드리지 않기
- 기존 화면이 깨지지 않도록 점진 적용 가능한 CSS 구조로 만들기

참고 문서:
- /docs/design-refresh-plan.md

작업 범위:
1. 전역 CSS 또는 theme 파일에 CSS variables 추가
2. light/dark theme 토큰 분리
3. 기존 색상 하드코딩 중 주요 색상만 토큰으로 치환
4. 금액 표시에는 tabular-nums 적용
5. 모바일 기준 기본 폰트 크기와 line-height 정리
6. 버튼, 카드, 입력폼, 모달, 태그, 진행바의 기본 공통 클래스를 추가

주의:
- 기능 로직 수정 금지
- API 수정 금지
- DB 구조 수정 금지
- 기존 클래스명을 대규모로 삭제하지 말고 점진적으로 개선
- 작업 후 변경 파일과 영향 범위를 요약해줘
```

### Phase 1 완료 기준

- 전역 토큰이 추가되어 있다.
- 라이트/다크모드 모두 깨지지 않는다.
- 기존 화면이 기능적으로 동일하게 동작한다.
- 금액 텍스트에 tabular-nums가 적용되어 있다.
- 버튼/카드/입력폼의 기본 스타일 재사용 기반이 생겼다.

---

## 2. Phase 2: 예산관리 대시보드 개선

```text
/docs/design-refresh-plan.md 기준으로 예산관리 대시보드 UI를 개선해줘.

목표:
- 모바일 우선 화면으로 정리
- 예산 카드의 시각적 위계 개선
- 진행률 바를 더 단순하고 세련되게 수정
- 버튼 크기와 위치 정리
- PC에서는 2열 그리드로 자연스럽게 보이도록 개선

작업 범위:
1. 상단 영역 정리
   - 대시보드 기본 화면에서는 불필요한 이전 버튼을 줄이기
   - 새로고침, 테마 토글, 최신 상태 표시를 더 작고 명확하게 정리
2. 예산관리/설정 segmented tab 개선
3. 예산 항목 카드 컴포넌트 개선
   - 항목명
   - 남은 금액
   - 사용액 / 한도 / 사용률
   - 진행률 바
   - 기간 경과 상태
   - 인식 키워드
   - 내역/수정 액션
4. + 새 항목 추가 / 누락 문자 반영 버튼 정리
5. PC breakpoint에서 예산 카드 2열 그리드 적용
6. 가능하면 전체 예산 요약 카드 추가

주의:
- 예산 계산 로직 수정 금지
- 기존 항목 추가, 수정, 내역 보기 기능 유지
- 카드 안에 표시되는 정보는 제거하지 말고 위계만 정리
- 모바일에서 터치 영역 최소 44px 확보
- 작업 후 변경 파일과 영향 범위를 요약해줘
```

### Phase 2 완료 기준

- 모바일에서 예산 카드가 더 읽기 쉬워졌다.
- 진행바 색상과 상태 표현이 정리되었다.
- 버튼들이 덜 투박하고 역할별로 구분된다.
- PC에서 카드가 너무 넓게 퍼지지 않는다.
- 기존 예산관리 기능이 모두 정상 동작한다.

---

## 3. Phase 3: 카드 실적 영역 개선

```text
/docs/design-refresh-plan.md 기준으로 카드 실적 영역 UI를 개선해줘.

목표:
- 예산 카드와 같은 디자인 시스템 안에서 보이도록 정리
- 과한 보라색과 그라데이션 느낌 줄이기
- 실적 달성/남은 금액 상태를 명확하게 표현
- 모바일에서 카드가 읽기 쉽게 보이도록 개선

작업 범위:
1. 카드 실적 컴포넌트 스타일 개선
2. 목표 대비 사용액 progress bar 개선
3. 실적 달성 상태 badge 추가 또는 정리
4. 설정 버튼 크기와 위치 정리
5. 예산 카드와 radius, padding, border, shadow 규칙 맞추기
6. PC에서는 카드 실적도 자연스러운 그리드로 배치

주의:
- 카드 실적 계산 로직 수정 금지
- 기존 카드별 설정 기능 유지
- 기존 표시 정보 제거 금지
- 라이트/다크모드 모두 확인
- 작업 후 변경 파일과 영향 범위를 요약해줘
```

### Phase 3 완료 기준

- 카드 실적 영역이 예산 카드와 같은 제품군처럼 보인다.
- 보라색이 과하게 튀지 않는다.
- 실적 달성/미달성 상태가 명확하다.
- 기존 카드 실적 계산과 설정 기능이 정상 동작한다.

---

## 4. Phase 4: 내역 목록 / 선택 합산 / 메모 / 이동 UI 개선

```text
/docs/design-refresh-plan.md 기준으로 내역 목록 화면의 사용성을 개선해줘.

목표:
- 모바일에서 내역을 날짜별로 읽기 쉽게 정리
- 선택 모드에서 선택 합계가 명확히 보이게 하기
- 메모, 이동, 선택 합산 액션을 하단 고정 바 형태로 정리
- 금액은 오른쪽 정렬, 보조정보는 작고 차분하게 표시

작업 범위:
1. 내역 리스트 행 스타일 개선
2. 날짜 그룹 헤더 스타일 정리
3. 선택 모드 UI 개선
4. 선택된 항목 합계 표시
5. 하단 selection action bar 추가 또는 개선
6. 메모 입력/수정 UI를 공통 입력폼 스타일로 정리
7. 항목 이동 UI를 공통 모달 또는 바텀시트 스타일로 정리

주의:
- 내역 데이터 구조 수정 금지
- 선택/이동/메모 기능 동작 유지
- 모바일 터치 영역 최소 44px 이상 확보
- 선택 모드가 아닐 때 화면이 복잡해지지 않도록 하기
- 작업 후 변경 파일과 영향 범위를 요약해줘
```

### Phase 4 완료 기준

- 내역이 날짜별로 읽기 쉽다.
- 선택한 내역 수와 합계가 명확히 보인다.
- 이동/메모/삭제 액션이 모바일에서 사용하기 쉽다.
- 기존 내역 관련 기능이 정상 동작한다.

---

## 5. Phase 5: 랜딩 / 로그인 / 설정 / iOS 단축어 안내 개선

```text
/docs/design-refresh-plan.md 기준으로 랜딩, 로그인, 설정, iOS 단축어 안내 화면을 정리해줘.

목표:
- 랜딩과 실제 앱 화면의 톤을 통일
- 로그인/회원가입 화면을 더 신뢰감 있게 개선
- 설정 탭을 섹션형 리스트로 정리
- iOS 단축어 안내를 단계형 온보딩 화면처럼 개선

작업 범위:
1. 랜딩 히어로 카피와 레이아웃 정리
   - 메인 메시지는 카드 승인문자 기반 자동 예산관리로 명확히 표현
   - CTA는 무료로 시작하기 / 작동 방식 보기 중심으로 정리
2. 로그인/회원가입 폼 스타일 개선
   - label 명확히 표시
   - 입력창 높이 48px 전후
   - 버튼 full width, 최대 너비 제한
3. 설정 화면 섹션 구조 정리
   - 예산 항목
   - 카드 실적
   - 자동 반영
   - 계정
4. iOS 단축어 안내 화면 단계형 카드 적용
   - 준비물
   - 설정 단계
   - 테스트 반영
   - 알아두세요 안내 박스
5. 라이트/다크모드 모두 확인

주의:
- 인증 로직 수정 금지
- 단축어 연결 방식 수정 금지
- 설정 기능 동작 수정 금지
- 문구는 더 명확하게 바꿔도 되지만 기능 설명은 왜곡하지 않기
- 작업 후 변경 파일과 영향 범위를 요약해줘
```

### Phase 5 완료 기준

- 랜딩과 앱 내부 화면의 톤이 통일된다.
- 로그인/회원가입 화면이 단정하고 신뢰감 있게 보인다.
- 설정 화면이 기능별로 찾기 쉬워진다.
- iOS 단축어 안내가 단계적으로 이해된다.

---

## 6. Phase 6: 라이트모드 / 다크모드 QA

```text
라이트모드와 다크모드 전체 UI를 점검하고 수정해줘.

목표:
- 단순 색상 반전이 아니라 각 모드에서 자연스럽게 보이도록 정리
- 텍스트 대비, border, 카드 배경, progress bar, 버튼 상태를 점검
- 모바일과 PC에서 모두 어색한 영역 수정

점검 범위:
1. 랜딩
2. 로그인/회원가입
3. 예산관리 대시보드
4. 예산 카드
5. 내역 목록
6. 선택 합산 바
7. 메모/이동 모달
8. 카드 실적
9. 설정 탭
10. iOS 단축어 안내

주의:
- 기능 로직 수정 금지
- 색상 토큰을 우선 사용
- 하드코딩 색상이 남아 있으면 가능한 범위에서 토큰으로 교체
- 작업 후 라이트/다크모드별 수정 내용을 요약해줘
```

### Phase 6 완료 기준

- 라이트모드와 다크모드 모두 가독성이 좋다.
- 다크모드에서 카드와 배경이 구분된다.
- 진행바와 버튼 상태가 명확하다.
- 하드코딩 색상이 줄어든다.

---

## 7. Phase 7: 최종 정리 / 리팩터링 / 배포 전 점검

```text
디자인 리프레시 작업의 최종 정리와 배포 전 점검을 해줘.

목표:
- 중복 스타일 제거
- 사용하지 않는 클래스 정리
- 공통 컴포넌트 스타일 재사용성 확인
- 모바일/PC 반응형 점검
- 운영 배포 전 리스크 확인

점검 항목:
1. 기능 회귀 여부
2. 예산 계산 정상 여부
3. 카드 실적 계산 정상 여부
4. 항목 추가/수정/삭제 정상 여부
5. 내역 선택/이동/메모 정상 여부
6. 누락 문자 반영 정상 여부
7. 로그인/회원가입 정상 여부
8. iOS 단축어 안내 링크 정상 여부
9. 라이트/다크모드 정상 여부
10. 모바일/태블릿/PC 레이아웃 정상 여부

주의:
- 불필요한 대규모 리팩터링 금지
- 배포 리스크가 있는 변경은 별도로 표시
- 최종 변경 요약과 QA 체크리스트를 작성해줘
```

### Phase 7 완료 기준

- 중복 스타일이 줄었다.
- 공통 토큰 사용이 늘었다.
- 주요 기능이 정상 동작한다.
- 배포 전 확인해야 할 리스크가 문서화되었다.

---

## 8. 운영 중 서비스 기준 안전한 진행 순서

```text
1. /docs/design-refresh-plan.md 추가
2. /docs/codex-implementation-prompts.md 추가
3. Phase 1: 디자인 토큰만 추가
4. Phase 2: 예산관리 대시보드 개선
5. 모바일 실기기 또는 브라우저 테스트
6. PC 화면 확인
7. Phase 3: 카드 실적 개선
8. Phase 4: 내역 목록/선택 합산 개선
9. Phase 5: 랜딩/로그인/설정/단축어 안내 개선
10. Phase 6: 라이트/다크모드 QA
11. Phase 7: 최종 정리
12. 배포
```

---

## 9. Codex에게 매번 같이 전달하면 좋은 공통 주의사항

```text
공통 주의사항:
- 이 서비스는 현재 운영 중입니다.
- 기능 로직, API, DB 구조는 임의로 변경하지 마세요.
- 사용자의 기존 데이터 표시 방식이 깨지면 안 됩니다.
- 디자인 개선 범위 밖의 리팩터링은 하지 마세요.
- 모바일 우선으로 작업하고 PC를 보정하세요.
- 라이트모드와 다크모드를 모두 확인하세요.
- 작업 후 변경 파일, 주요 수정 내용, 확인해야 할 리스크를 요약해주세요.
```

---

## 10. 작은 단위로 요청할 때 쓰는 짧은 프롬프트

### 디자인 토큰만 적용

```text
/docs/design-refresh-plan.md 기준으로 디자인 토큰만 추가해줘.
기능 로직은 건드리지 말고 전역 CSS/theme 파일 중심으로 작업해.
```

### 예산 카드 하나만 개선

```text
예산 카드 컴포넌트만 /docs/design-refresh-plan.md 기준으로 개선해줘.
계산 로직과 표시 데이터는 유지하고, 레이아웃/스타일/반응형만 정리해.
```

### 카드 실적만 개선

```text
카드 실적 영역만 개선해줘.
예산 카드와 같은 디자인 시스템을 쓰고, 보라색은 과하지 않게 보조 강조색으로만 사용해.
```

### 내역 선택바만 개선

```text
내역 목록의 선택 모드 UI만 개선해줘.
선택된 항목 수와 합계를 하단 sticky action bar로 명확히 보여줘.
기존 선택/이동/메모 기능은 유지해.
```

### 설정 화면만 개선

```text
설정 화면만 섹션형 리스트 구조로 개선해줘.
예산 항목, 카드 실적, 자동 반영, 계정 섹션으로 나누고 기존 설정 기능은 유지해.
```

### 다크모드만 점검

```text
다크모드 UI만 점검하고 개선해줘.
배경, 카드, border, 텍스트 대비, progress bar, 버튼 상태를 확인하고 색상 토큰 기반으로 수정해.
```

---

## 11. Codex 작업 결과 리뷰 질문

Codex가 작업을 완료한 뒤 다음 질문으로 리뷰하면 좋습니다.

```text
이번 변경에서 기능 로직을 수정한 부분이 있나요?
```

```text
라이트모드와 다크모드에서 확인이 필요한 화면을 알려주세요.
```

```text
모바일 375px 폭에서 레이아웃이 깨질 가능성이 있는 부분이 있나요?
```

```text
이번 변경으로 인해 회귀 테스트가 필요한 기능을 정리해주세요.
```

```text
하드코딩된 색상이 아직 남아 있다면 위치를 알려주세요.
```

---

## 12. 배포 전 QA 체크리스트

```text
[공통]
- 모바일 375px, 390px, 430px 확인
- 태블릿 폭 확인
- PC 1024px 이상 확인
- 라이트모드 확인
- 다크모드 확인
- 텍스트 줄바꿈 확인
- 긴 금액 표시 확인
- 긴 예산 항목명 확인

[예산관리]
- 예산 항목 추가
- 예산 항목 수정
- 예산 항목 삭제
- 내역 보기
- 진행률 표시
- 기간 경과 표시
- 인식 키워드 표시

[내역]
- 내역 목록 표시
- 날짜 그룹 표시
- 선택 모드 진입
- 선택 합계 표시
- 메모 추가/수정
- 항목 이동
- 선택 해제

[카드 실적]
- 카드별 실적 표시
- 실적 달성 상태 표시
- 목표 미달성 상태 표시
- 카드 설정 진입

[설정]
- 예산 항목 관련 설정
- 카드 실적 설정
- 자동 반영 설정
- 계정 관련 기능

[인증]
- 로그인
- 회원가입
- 로그아웃

[iOS 단축어]
- 안내 화면 표시
- 단축어 링크 또는 버튼 정상 동작
- 테스트 반영 관련 UI 정상 표시
```

---

## 13. 최종 목표 문장

Codex가 방향을 잃는 것 같으면 아래 문장을 다시 전달합니다.

```text
씀씀이는 가계부를 예쁘게 꾸미는 서비스가 아니라, 사용자가 직접 정한 예산을 차분하게 지키게 도와주는 생활 예산 컨트롤러입니다.
UI는 모바일에서 가장 편해야 하고, 절약 서비스답지만 저렴해 보이면 안 됩니다.
현재 기능 구조는 유지하고, 색상/여백/카드/버튼/탭/모달/입력폼을 상용 서비스 수준으로 정돈해주세요.
```
EOF

echo "Created:"
echo "- docs/design-refresh-plan.md"
echo "- docs/codex-implementation-prompts.md"

