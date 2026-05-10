# Transaction Privacy Rollback

`20260505180500_transaction_privacy_minimization` 적용 이후 문제가 생기면 아래 순서로 복구합니다.

## 1) 배포 전 백업(권장)

```bash
docker compose exec -T db pg_dump -U card_user -d card_service > backups/card_service_$(date +%Y%m%d_%H%M%S).sql
```

## 2) 즉시 완화(서비스 유지)

- `POST /api/ingest`, `POST /api/me/recover-sms`를 임시로 차단하거나 rate limit을 축소해 추가 데이터 변경을 멈춥니다.
- 웹 컨테이너는 유지하고 DB 복구부터 진행합니다.

## 3) DB 롤백(백업 복원)

```bash
cat backups/<backup_file>.sql | docker compose exec -T db psql -U card_user -d card_service
```

## 4) 앱 롤백

- 코드 기준점을 이전 커밋으로 되돌린 뒤:

```bash
docker compose up -d --force-recreate web
```

## 5) 확인 체크

- `/app` 접속, 내역 조회, 수동 반영, 자동 반영 API를 순서대로 확인합니다.
- `/privacy`, `/terms` 문구가 롤백된 저장 정책과 일치하는지 확인합니다.
