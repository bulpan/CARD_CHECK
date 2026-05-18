# 씀씀이 (Multi-user)

개인용으로 운영 중인 `/Users/user/Desktop/github/CARD` MVP의 “컨셉”은 유지하되,
다수 사용자 기준으로 아키텍처/DB/보안을 재설계한 새 프로젝트입니다.

## What’s in this repo (scaffold)

- Next.js App Router 기반 웹/대시보드
- 이메일/비밀번호 가입(현재 테스트 모드는 인증 생략, 운영 전 이메일 인증 재활성화 예정)
- 세션 쿠키 + Postgres 세션 저장
- Postgres + Prisma (다수 사용자/동시성 고려)
- 개인별 연동키(ingest token): 서버에는 해시만 저장
- `POST /api/ingest`: 승인 문자(`raw_text`)를 즉시 파싱하고, 서버에는 원문 대신 최소 요약(금액/시간/카드라벨)과 중복 방지 해시만 저장
- 텔레그램 알림 설정 화면(옵션)
- 식비/의류·잡화/생활비 등 항목별 예산 설정(한도/리셋일/매칭 키워드) 기본 UI
- 현재 주기 항목별 누적/잔여 예산, 최근 소비, 수동 소비 추가, 합산 제외/복구
- 카드 실적 확인은 예산 항목을 카드 기준으로 구성해 함께 관리
- 로그인 사용자별 iOS `.shortcut` 다운로드
- Android Kotlin 앱(WebView + SMS 커넥터 + 앱 알림) 초안
- Android 자동화 앱용 설정 JSON 다운로드(고급 사용자/임시 대안)
- 홈 화면 추가용 PWA manifest, iOS touch icon, Android install prompt
- Adsense 스크립트/홈 광고 슬롯 환경변수
- `/terms`, `/privacy` 기본 정책 페이지
- `/robots.txt`, `/sitemap.xml` 기본 SEO 파일
- `/api/ingest` 토큰별 rate limit 및 payload 크기 제한

## Environments

운영 서비스가 이미 노출 중이므로 개발/검증/운영을 분리합니다.

- 개발: `docker-compose.dev.yml`, `http://localhost:3021`, 별도 개발 DB
- 스테이징: `docker-compose.staging.yml`, `http://localhost:3022`, 운영과 같은 이미지 빌드 방식
- 운영: `docker-compose.prod.yml`, `https://card.carrera74.com`, 기존 운영 DB 볼륨 유지
- 기존 `docker-compose.yml`은 현재 운영 중인 소스 마운트 방식 보존용입니다.

자세한 절차는 `docs/DEPLOYMENT_WORKFLOW.md`를 참고하세요.

## Local run (Docker)

```bash
cd /Users/user/Desktop/github/CARD_SERVICE
cp .env.example .env
docker compose up -d
```

마이그레이션(첫 1회):

```bash
docker exec -it card_service_web sh
npm run prisma:migrate
```

웹 접속: `http://localhost:3020`

분리된 개발 환경은 아래 명령을 사용합니다.

```bash
./scripts/dev-up.sh
```

개발 웹 접속: `http://localhost:3021`

개발 중 `React Client Manifest` 관련 500 오류가 나면 웹 컨테이너를 재생성하세요.

```bash
docker compose up -d --force-recreate web
```

## iOS shortcut download

로그인 후 `/app`의 `iOS 단축어 다운로드` 버튼을 누르면 새 연동키가 발급되고,
그 키가 들어간 서명된 `.shortcut` 파일이 내려갑니다.

단축어 파일은 `POST /api/ingest`로 승인 문자를 전송합니다. 서버는 가맹점명을 포함한 원문 전체를 기본 저장하지 않습니다.

Docker 컨테이너는 macOS의 `shortcuts sign` 명령을 직접 실행할 수 없으므로,
Mac mini 호스트에서 `scripts/shortcut_signer_server.py`를 LaunchAgent로 실행해 서명합니다.
Apple의 공개 배포 서명(`--mode anyone`)은 검증 서버가 일시적으로 `500/502/503`을 반환할 수 있어,
호스트 서명 서버는 기본 8회 재시도합니다.
그래도 실패하면 다운로드 자체가 막히지 않도록 임시로 `people-who-know-me` 로컬 서명을 fallback으로 사용합니다.
다만 이 fallback은 공개 커뮤니티 배포용으로는 제한이 있을 수 있어, 오픈 전에는 Apple 공개 서명이 정상 동작하는지 재확인해야 합니다.

## Android app connector

`android/`에는 씀씀이 Android 앱 초안이 있습니다. 앱의 대부분 화면은 `https://card.carrera74.com/app` WebView를 사용하고,
네이티브 영역은 아래 기능만 담당합니다.

- 웹 설정 탭의 `이 Android 앱 연결` 버튼으로 개인별 전송 키 저장
- 네이티브 설정 화면에서 허용 발신자, 포함 문구, 제외 문구 관리
- `RECEIVE_SMS` 권한으로 새 카드 승인 문자만 로컬 필터링
- 예시 문자 테스트와 최근 전송/제외/실패 로그 확인
- 네트워크 실패 시 로컬 큐에 보관 후 `JobScheduler`로 재전송
- 서버 반영 성공 시 Android 로컬 알림 표시

빌드:

```bash
cd /Users/user/Desktop/github/CARD_SERVICE/android
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ./gradlew :app:assembleDebug
```

Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`

기존 자동화 앱을 직접 쓰고 싶은 고급 사용자를 위해 `/app`의 `Android 설정 JSON` 다운로드는 유지합니다.

## Adsense

`.env`에 아래 값을 넣으면 홈 화면에 Adsense 스크립트와 광고 슬롯이 활성화됩니다.

```bash
NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-xxxxxxxxxxxxxxxx
NEXT_PUBLIC_ADSENSE_SLOT_HOME=1234567890
```

## Public domain checklist

도메인을 붙일 때는 아래 값을 실제 도메인으로 바꿉니다.

```bash
APP_URL=https://card.carrera74.com
```

이메일 인증/비밀번호 재설정 링크는 `APP_URL`을 기준으로 생성됩니다.

Cloudflare Tunnel 또는 reverse proxy는 `card_service_web:3020`으로 연결하면 됩니다.

트랜잭션 최소수집 마이그레이션 롤백 절차는 `docs/TRANSACTION_PRIVACY_ROLLBACK.md`를 참고합니다.

운영 배포 전환 절차는 `docs/DEPLOYMENT_WORKFLOW.md`를 참고합니다.

## Signup Gate

현재 공개 가입은 닫혀 있고, `SIGNUP_INVITE_CODE`를 아는 사용자만 가입할 수 있습니다.
`ALLOW_PUBLIC_SIGNUP=true`를 설정하면 공개 가입을 다시 열 수 있지만, 개인정보/약관 검토 전에는 권장하지 않습니다.
회원가입 시에는 개인정보 최소 수집 안내와 개정 약관/개인정보처리방침 동의가 필요합니다.

## Email

메일 발송 우선순위는 `Resend API -> SMTP -> 개발 로그 출력`입니다.
가입 인증/비밀번호 재설정 메일은 버튼형 CTA, 유효시간 안내, 보안 안내(요청하지 않았으면 무시) 문구를 포함한 브랜디드 HTML 템플릿으로 발송합니다.

Resend 사용(권장):

```bash
MAIL_FROM="씀씀이 <card@yeop3.com>"
RESEND_API_KEY=re_xxx
RESEND_FROM_EMAIL=card@yeop3.com
```

SMTP 사용(대체):

```bash
MAIL_FROM="씀씀이 <no-reply@carrera74.com>"
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
```

보안 주의:

- API 키는 `.env` 또는 배포 시크릿에만 저장합니다.
- 키가 채팅/로그/스크린샷에 노출되면 즉시 폐기 후 재발급합니다.
- 발신 도메인 SPF/DKIM/DMARC를 설정해야 수신 성공률이 올라갑니다.

## Notes

- 현재 테스트 모드는 이메일 인증을 생략하고, 운영 전에는 인증 링크 기반 가입을 다시 활성화합니다.
- iOS가 서명되지 않은 `.shortcut` 가져오기를 막는 경우를 대비해, 같은 화면에 설정 JSON도 함께 제공합니다.
- `/api/ingest`는 전송 키 기준 1분 60회로 제한합니다.
- 개인용 `CARD` SQLite 데이터 이전 절차는 `/Users/user/Desktop/github/CARD_SERVICE/docs/CARD_SQLITE_MIGRATION.md`를 참고합니다.
