# 씀씀이 Android 앱 기획서

## 방향

씀씀이 Android 앱은 전체 예산 앱을 새로 만드는 프로젝트가 아니다. 기존 웹/PWA를 앱의 주 화면으로 사용하고,
Android 네이티브는 카드 승인 SMS 연결에 꼭 필요한 기능만 담당한다.

- 화면/예산 관리: `https://card.carrera74.com/app` WebView
- 문자 수집: Android `RECEIVE_SMS` 기반 신규 SMS 수신
- 전송: 기존 `POST /api/ingest`
- 알림: Android 로컬 알림 우선
- 실패 복구: 로컬 큐 저장 후 네트워크 가능 시 재전송

## 사용자 흐름

1. 사용자가 Android 앱을 설치하고 실행한다.
2. 앱 안 WebView에서 씀씀이 로그인 화면이 열린다.
3. 사용자가 설정 탭에서 `이 Android 앱 연결`을 누른다.
4. 웹 API가 사용자 전용 전송 키를 1회 발급하고, WebView JavaScript bridge가 앱에 저장한다.
5. 앱이 SMS/알림 권한을 요청한다.
6. 카드 승인 문자가 오면 앱이 기기 안에서 1차 필터링한다.
7. 결제 문자로 판단되면 서버에 전송하고, 서버 응답의 예산 결과로 앱 알림을 띄운다.
8. 네트워크 실패 시 앱에 보관했다가 재전송한다.

## MVP 범위

- Kotlin 네이티브 Android 프로젝트
- WebView 기반 로그인/대시보드
- `SseumSseumAndroid.connect(payload)` JavaScript bridge
- `/api/me/android-app-link` 연결 API
- `RECEIVE_SMS` 권한 요청
- 발신자/포함 문구/제외 문구를 사용자가 직접 관리하는 네이티브 필터 설정
- OTP/인증번호 제외, 금액/카드 키워드 기반 로컬 SMS 필터
- 예시 문자 테스트와 최근 전송/제외/실패 로그
- `JobScheduler` 기반 재전송 큐
- 서버 반영 성공 시 로컬 알림
- APK 직접 설치 테스트

## 서버 API

### `POST /api/me/android-app-link`

로그인 세션이 있는 WebView에서 호출한다. 새 전송 키를 발급하고 앱 저장용 payload를 반환한다.

응답 핵심 필드:

- `token`: 앱이 `Authorization: Bearer`에 사용할 전송 키
- `ingest_url`: `POST /api/ingest`
- `web_url`: WebView 기본 URL
- `sms_filter.financial_keywords`: 기본 카드/결제 문자 키워드
- `sms_filter.user_keywords`: 사용자가 만든 예산 항목명과 매칭 키워드
- `sms_filter.sender_filters`: 허용 발신자 기본값. 초기는 비워두고 앱에서 사용자가 직접 보강한다.
- `notification_mode`: `android_local_after_sms_sync`

## 개인정보/정책 원칙

Google Play는 SMS/Call Log 권한을 고위험 권한으로 보며, SMS 권한은 핵심 기능에 필요하고 허용된 사용 사례에 해당해야 한다. 현재 정책 문서에는 `SMS-based money management`, 예를 들어 예산 관리 앱이 예외 사용 사례로 명시되어 있다.

정책 대응 원칙:

- `READ_SMS` 없이 `RECEIVE_SMS`만 사용한다.
- 과거 문자함을 읽지 않고 새로 수신되는 문자만 처리한다.
- 인증번호/로그인/OTP 문자는 로컬에서 차단한다.
- 카드/결제/금액 키워드가 있는 문자만 서버로 전송한다.
- 사용자가 앱 안에서 허용 발신자, 포함 문구, 제외 문구를 확인하고 수정할 수 있게 한다.
- 필터 테스트와 최근 전송 로그를 제공해 앱이 어떤 문자를 전송/제외하는지 투명하게 보여준다.
- 앱 설명과 권한 안내에 “항목별 예산 관리를 위한 카드 승인 문자 자동 반영”을 명확히 쓴다.
- 개인정보처리방침에는 SMS 원문 전송/저장 목적, 보관 항목, 삭제/키 폐기 방법을 명시한다.

공식 참고:

- Google Play SMS/Call Log policy: https://support.google.com/googleplay/android-developer/answer/10208820
- Sensitive permissions policy: https://support.google.com/googleplay/android-developer/answer/9888170

## 단계별 개발

### 1단계: 내부 APK 검증

- Debug APK 설치
- WebView 로그인
- Android 앱 연결
- SMS/알림 권한 허용
- 실제 카드 승인 문자 수신 테스트
- 네트워크 차단 후 재전송 테스트

### 2단계: 앱 UX 보강

- 연결 상태/마지막 전송 성공 시간 표시
- 실패 큐 개수 표시
- 수동 재전송 버튼
- 연결 해제/전송 키 폐기 버튼
- 배터리 최적화 예외 안내

### 3단계: 정책/출시 준비

- Play Console SMS 권한 선언 문구 작성
- 권한 사용 데모 영상 준비
- 개인정보처리방침 업데이트
- 내부 테스트 트랙 배포
- 승인 반려 시 `RECEIVE_SMS` 권한 사유와 앱 핵심 기능 설명 보강

## 남은 결정

- Android 앱 알림을 로컬 알림만 유지할지, 추후 FCM 푸시까지 확장할지
- SMS 원문 저장 기간과 사용자 삭제 UI
- 매칭 키워드 변경 시 Android 앱 필터를 자동 갱신할 방법
- Play Store 출시 전 APK 직접 설치를 어느 범위까지 허용할지
