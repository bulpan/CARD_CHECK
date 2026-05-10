# 씀씀이 개발/스테이징/운영 배포 흐름

운영 서비스가 이미 `card.carrera74.com`에서 제공되고 있으므로, 기능 개발은 운영 컨테이너와 DB를 직접 건드리지 않는 흐름으로 진행합니다.

## 환경 구분

| 환경 | Compose 파일 | 웹 포트 | DB 포트 | DB 볼륨 | 용도 |
| --- | --- | ---: | ---: | --- | --- |
| 기존 운영 | `docker-compose.yml` | `3020` | `5434` | `card_service_pg` | 현재 실행 중인 레거시 소스 마운트 운영 |
| 개발 | `docker-compose.dev.yml` | `3021` | `5435` | `card_service_dev_pg` | 로컬 개발/기능 검증 |
| 스테이징 | `docker-compose.staging.yml` | `3022` | `5436` | `card_service_stage_pg` | 운영 반영 전 최종 검증 |
| 운영 이미지 | `docker-compose.prod.yml` | `3020` | `5434` | `card_service_pg` | 최종 운영 전환 대상 |

기존 운영은 당장 끊기지 않도록 유지합니다. 운영 이미지 방식으로 전환할 때만 `scripts/deploy-prod.sh`를 실행합니다.

## 개발 시작

```bash
cd /Users/user/Desktop/github/CARD_SERVICE
./scripts/dev-up.sh
```

- 최초 실행 시 `.env.development.example`을 복사해 `.env.development`를 만듭니다.
- 개발 접속 주소는 `http://localhost:3021`입니다.
- 개발 DB는 운영 DB와 다른 Docker 볼륨을 사용합니다.

## 스테이징 검증

```bash
cd /Users/user/Desktop/github/CARD_SERVICE
./scripts/deploy-staging.sh
```

- 최초 실행 시 `.env.staging.example`을 복사해 `.env.staging`을 만듭니다.
- 스테이징 접속 주소는 기본 `http://localhost:3022`입니다.
- 스테이징은 운영처럼 Docker 이미지를 빌드해서 실행하므로, 소스 마운트 개발 환경보다 운영에 가깝습니다.

## 운영 배포

```bash
cd /Users/user/Desktop/github/CARD_SERVICE
./scripts/deploy-prod.sh
```

배포 스크립트는 아래 순서로 동작합니다.

1. 운영 DB 백업 생성
2. 운영 Docker 이미지 빌드
3. DB 컨테이너 유지
4. 웹 컨테이너만 새 이미지로 재생성
5. 컨테이너 상태 출력

기본 운영 env 파일은 현재 운영에 쓰는 `.env`입니다. 별도 운영 env 파일을 쓰려면 아래처럼 실행합니다.

```bash
CARD_SERVICE_ENV_FILE=.env.production ./scripts/deploy-prod.sh
```

## DB 백업

```bash
./scripts/backup-prod-db.sh
```

백업 파일은 `backups/prod-db/card_service_YYYYMMDD_HHMMSS.sql.gz` 형식으로 생성됩니다.

## DB 롤백

```bash
./scripts/rollback-prod-db.sh backups/prod-db/card_service_YYYYMMDD_HHMMSS.sql.gz
```

롤백은 DB를 직접 되돌리는 작업이므로, 운영 웹 컨테이너를 잠시 멈추거나 트래픽이 적은 시간에 실행하는 것이 안전합니다.

## 권장 작업 순서

큰 기능을 개발할 때는 아래 순서를 지킵니다.

1. 개발 환경에서 기능 구현
2. 개발 DB로 문자 수집/대시보드/로그인 테스트
3. `npm run build` 통과 확인
4. 스테이징 배포
5. 스테이징 브라우저 확인
6. 운영 DB 백업
7. 운영 배포
8. `/api/health`와 주요 화면 확인

## 운영 전환 주의점

- `docker-compose.yml`은 현재 운영 방식을 보존하기 위한 레거시 파일입니다.
- 새 운영 방식은 `docker-compose.prod.yml`입니다.
- 운영 전환 후에는 소스 파일 변경만으로 운영 화면이 바뀌지 않고, 반드시 이미지 빌드/재배포가 필요합니다.
- Prisma 마이그레이션은 컨테이너 시작 시 `prisma migrate deploy`로 적용됩니다.
