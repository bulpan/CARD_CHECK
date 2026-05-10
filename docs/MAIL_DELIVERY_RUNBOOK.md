# Mail Delivery Runbook

작성일: 2026-04-27

## 목적

`CARD_SERVICE`의 가입 인증/비밀번호 재설정 메일을 안전하게 운영하기 위한 설정 기준과 사고 대응 절차를 정리한다.

## 발송 우선순위

앱은 아래 순서로 메일 발송 방식을 선택한다.

1. `RESEND_API_KEY`가 있으면 Resend API 사용
2. 없고 `SMTP_HOST`가 있으면 SMTP 사용
3. 둘 다 없으면 개발 로그에 메일 내용 출력

관련 코드:

- `/Users/user/Desktop/github/CARD_SERVICE/src/server/mail.ts`

## 권장 설정 (Resend)

```bash
APP_URL=https://card.carrera74.com
MAIL_FROM="Card Service <card@yeop3.com>"
RESEND_API_KEY=re_xxx
RESEND_FROM_EMAIL=card@yeop3.com
```

## 도메인 조건

- Resend에서 발신 도메인 인증이 완료되어야 한다.
- `RESEND_FROM_EMAIL`은 인증된 도메인 계정이어야 한다.
- 링크 클릭 도메인(`APP_URL`)과 발신 도메인은 달라도 된다.

예:

- 앱 링크: `https://card.carrera74.com`
- 발신 주소: `card@yeop3.com`

## 보안 정책

- API 키는 절대 코드/문서에 하드코딩하지 않는다.
- API 키는 `.env` 또는 배포 시크릿으로만 주입한다.
- 키가 채팅, 로그, 캡처 화면에 노출되면 즉시 재발급하고 이전 키를 폐기한다.
- DNS에 SPF/DKIM/DMARC를 설정한다.

## 키 노출 대응 절차

1. Resend 대시보드에서 기존 키 즉시 폐기
2. 새 키 발급
3. 배포 환경/`.env`의 `RESEND_API_KEY` 교체
4. `card_service_web` 재시작
5. 테스트 메일 1건 발송 확인

## 운영 점검

1. `/signup`에서 테스트 계정 가입 요청
2. 인증 메일 수신 확인
3. 인증 링크 클릭 후 `/app` 로그인 확인
4. `/forgot-password`로 재설정 메일 수신 확인

## 메일 템플릿 가이드

- 인증/재설정 메일은 공통 HTML 템플릿(`renderActionEmailTemplate`)을 사용한다.
- 공통 UI 요소:
  - 브랜드 헤더(그라데이션)
  - 액션 버튼(인증/재설정)
  - 링크 유효시간 + 1회 사용 안내
  - 버튼 실패 시 복사용 원문 링크
  - 요청하지 않았을 때 무시 안내
- 카피 톤:
  - `안녕하세요, Card Service 팀입니다.`로 시작
  - 사용자 액션(인증/재설정) 목적을 첫 문단에서 명확히 안내
  - 만료 시간(인증 24시간 / 재설정 30분) 명시
- 관련 코드:
  - `/Users/user/Desktop/github/CARD_SERVICE/src/server/email-auth.ts`

## 장애 점검 포인트

- Resend API 응답 코드(4xx/5xx)
- 발신 주소가 인증 도메인인지
- 도메인 DNS(SPF/DKIM/DMARC) 전파 여부
- 수신측 스팸함/격리함
