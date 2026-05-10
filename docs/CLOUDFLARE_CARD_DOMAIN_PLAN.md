# Cloudflare `card.carrera74.com` 연결 메모

작성일: 2026-04-27

## 결론

가능하다. 현재 `photo.carrera74.com`을 Cloudflare Tunnel의 Public Hostname으로 연결한 상태라면, 같은 Tunnel에 `card.carrera74.com` Public Hostname을 하나 더 추가하면 된다.

## Cloudflare 설정

Cloudflare Zero Trust 대시보드에서:

1. `Networks` → `Tunnels` 이동
2. 현재 Mac/NAS에서 돌고 있는 Tunnel 선택
3. `Public Hostnames` → `Add a public hostname`
4. `Subdomain`: `card`
5. `Domain`: `carrera74.com`
6. `Service Type`: `HTTP`
7. `URL`: 실행 방식에 따라 선택
   - cloudflared가 Docker compose의 같은 network 안에서 실행되면 `card_service_web:3020`
   - cloudflared가 Mac 호스트에서 직접 실행되면 `localhost:3020`
   - Docker 호스트 접근이 필요하면 `host.docker.internal:3020`
8. 저장 후 `https://card.carrera74.com` 접속 확인

## 서비스 환경변수

도메인을 붙이면 앱의 공개 URL도 맞춘다.

```bash
APP_URL=https://card.carrera74.com
```

이메일 인증/비밀번호 재설정 링크는 `APP_URL`을 기준으로 생성된다.

## 체크포인트

- `card_service_web` 컨테이너가 `3020` 포트로 계속 떠 있어야 한다.
- Cloudflare Tunnel 컨테이너와 `card_service_web`이 같은 Docker network에 있으면 서비스명 접근이 가장 깔끔하다.
- Google AdSense를 사용할 경우 사이트 목록에 `card.carrera74.com`도 추가해야 한다.
