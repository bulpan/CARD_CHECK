# CARD SQLite Migration

작성일: 2026-04-29

개인용 `CARD` 서비스의 SQLite 데이터를 다수 사용자용 `CARD_SERVICE`로 옮기는 절차다.

## 기본 매핑

- 원본 DB: `/Users/user/Desktop/github/CARD/data/card_alert.db`
- 기본 원본 사용자: `yosep`
- 기본 대상 계정: `bulpan@gmail.com`

`wife` 데이터는 기본으로 건너뛴다. 같은 계정으로 합치거나 별도 계정으로 분리하려면 `USER_MAP_JSON`을 지정한다.

## 사전 조건

1. `bulpan@gmail.com`으로 `CARD_SERVICE` 가입을 완료한다.
2. Prisma migration을 적용한다.
3. 실제 실행 전 dry-run 결과의 카드/거래 건수를 확인한다.

## Dry-run

```bash
cd /Users/user/Desktop/github/CARD_SERVICE
npm run migrate:card-sqlite
```

## 실제 실행

```bash
cd /Users/user/Desktop/github/CARD_SERVICE
DATABASE_URL='postgresql://card_user:card_password@localhost:5434/card_service?schema=public' \
RUN_MIGRATION=true \
npm run migrate:card-sqlite
```

## 사용자 매핑 예시

`yosep`와 `wife`를 모두 `bulpan@gmail.com` 계정으로 합칠 때:

```bash
USER_MAP_JSON='{"yosep":"bulpan@gmail.com","wife":"bulpan@gmail.com"}' \
DATABASE_URL='postgresql://card_user:card_password@localhost:5434/card_service?schema=public' \
RUN_MIGRATION=true \
npm run migrate:card-sqlite
```

`wife`를 별도 계정으로 분리할 때:

```bash
USER_MAP_JSON='{"yosep":"bulpan@gmail.com","wife":"wife@example.com"}' \
DATABASE_URL='postgresql://card_user:card_password@localhost:5434/card_service?schema=public' \
RUN_MIGRATION=true \
npm run migrate:card-sqlite
```

## 이전되는 필드

- 카드: 이름, 한도, 활성 상태, 리셋 주기, 리셋 월, 리셋 일, 매칭 키워드, 공유 Telegram chat ID, 혜택 실적 목표
- 거래: 금액, 원문, 승인일, 취소 여부, 합산 제외 여부

## 중복 방지

카드는 대상 계정의 같은 이름 카드가 있으면 업데이트한다. 거래는 `userId/cardId/amount/rawText/approvedAt/isCancel` 조합이 같으면 건너뛴다.
