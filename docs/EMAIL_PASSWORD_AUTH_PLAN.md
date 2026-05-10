# Email/Password Auth Migration Plan

작성일: 2026-04-27

## 목표

현재 Google/Kakao/Naver OAuth 기반 가입을 제거하고, 이메일과 비밀번호만으로 가입하되 `이메일 인증 링크를 클릭해야 계정이 활성화되는 구조`로 전환한다.

## 권장 구조

NextAuth OAuth를 계속 끼워 맞추기보다, 이 서비스에는 자체 이메일/비밀번호 인증을 두는 편이 단순하다.

- `User.email`: 로그인 ID
- `User.passwordHash`: 비밀번호 해시
- `User.emailVerifiedAt`: 이메일 인증 완료 시각
- `EmailVerificationToken`: 가입 인증 링크용 토큰 해시와 만료 시각
- `PasswordResetToken`: 비밀번호 재설정용 토큰 해시와 만료 시각
- `Session`: 기존 세션 테이블을 재사용하되 자체 `HttpOnly` 쿠키로 전환

비밀번호 해시는 Node 내장 `scrypt`를 사용하고, 인증 토큰은 원문을 DB에 저장하지 않고 해시만 저장한다.

## 화면

- `/signup`: 이메일, 비밀번호, 비밀번호 확인 입력
- `/api/auth/verify-email?token=...`: 이메일 인증 링크 처리 후 자동 로그인
- `/login`: 이메일/비밀번호 로그인
- `/forgot-password`: 재설정 이메일 요청
- `/reset-password?token=...`: 새 비밀번호 설정
- `/app`: 인증된 사용자만 접근

## API

- `POST /api/auth/signup`
  - 이메일 중복 확인
  - 비밀번호 정책 검사
  - `User` 생성 또는 미인증 계정 재전송 처리
  - 인증 토큰 생성 후 이메일 발송
- `POST /api/auth/verify-email`
  - 토큰 해시 조회
  - 만료/사용 여부 확인
  - `emailVerifiedAt` 저장
- `POST /api/auth/login`
  - 이메일/비밀번호 확인
  - 이메일 미인증이면 로그인 차단
  - 세션 쿠키 발급
- `POST /api/auth/logout`
  - 세션 폐기
- `POST /api/auth/password-reset/request`
  - 재설정 토큰 이메일 발송
- `POST /api/auth/password-reset/confirm`
  - 비밀번호 변경

## 이메일 발송

운영에는 SMTP 또는 Resend 같은 메일 발송 서비스를 붙인다.

필요 환경변수 예시:

```bash
APP_URL=https://card.carrera74.com
MAIL_FROM="Card Service <no-reply@carrera74.com>"
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
```

개발 환경에서는 실제 발송 대신 콘솔 로그 또는 로컬 메일 캡처 도구로 인증 링크를 확인할 수 있게 둔다.

## 보안 기준

- 비밀번호 최소 8자 이상, 대소문자/숫자/특수문자 중 2종 이상 권장
- 로그인 실패 rate limit
- 가입/이메일 재전송 rate limit
- 인증 토큰 유효기간 24시간
- 비밀번호 재설정 토큰 유효기간 30분~1시간
- 세션 쿠키는 `HttpOnly`, `Secure`, `SameSite=Lax`
- 회원가입/로그인 API는 동일한 오류 문구를 사용해 이메일 존재 여부 노출 최소화

## 구현 순서

1. Prisma 스키마에 `passwordHash`, `emailVerifiedAt`, 인증/재설정 토큰 모델 추가
2. 메일 발송 유틸과 인증 링크 템플릿 추가
3. 회원가입/이메일 인증 API 구현
4. 이메일/비밀번호 로그인 API와 세션 쿠키 처리 구현
5. 기존 `getServerSession` 의존부를 새 `getCurrentUser` 헬퍼로 교체
6. 로그인/가입/비밀번호 재설정 화면 재작성
7. OAuth provider 코드와 환경변수 안내 제거
8. 도메인 `card.carrera74.com` 기준 `APP_URL`과 메일 링크 검증

## 마이그레이션 메모

현재 프로젝트가 공개 전 단계라면 OAuth 계정 마이그레이션보다 `OAuth 관련 테이블을 남겨두고 새 인증만 사용`하는 방식이 안전하다.
기존 테스트 사용자는 필요하면 이메일/비밀번호 계정을 새로 만들면 된다.
