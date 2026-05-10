"use client";

import { useEffect, useMemo, useState } from "react";

type TokenSummary = {
  id: string;
  name: string | null;
  createdAt: string;
  lastUsedAt: string | null;
};

export default function TokenPanel() {
  const [tokens, setTokens] = useState<TokenSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [newToken, setNewToken] = useState<string | null>(null);
  const [tokenName, setTokenName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const exampleCurl = useMemo(() => {
    if (!newToken) return null;
    return [
      "curl -X POST http://localhost:3020/api/ingest \\",
      `  -H 'Authorization: Bearer ${newToken}' \\`,
      "  -H 'Content-Type: application/json' \\",
      "  -d '{\"raw_text\":\"[Web발신] 신한카드(560) 승인 12,500원(일시불)04/22 11:09 ...\"}'"
    ].join("\n");
  }, [newToken]);

  async function refresh() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/me/ingest-tokens");
    if (!res.ok) {
      setLoading(false);
      setError("연동키 목록을 불러오지 못했어요.");
      return;
    }
    const data = await res.json();
    setTokens(data.tokens ?? []);
    setLoading(false);
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function createToken() {
    setError(null);
    setNewToken(null);
    const res = await fetch("/api/me/ingest-tokens", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: tokenName || null })
    });
    if (!res.ok) {
      setError("연동키 생성에 실패했어요.");
      return;
    }
    const data = await res.json();
    setNewToken(data.token);
    setTokenName("");
    await refresh();
  }

  async function revokeToken(tokenId: string) {
    setError(null);
    const res = await fetch(`/api/me/ingest-tokens/${tokenId}`, {
      method: "DELETE"
    });
    if (!res.ok) {
      setError("연동키 폐기에 실패했어요.");
      return;
    }
    await refresh();
  }

  async function downloadShortcut() {
    const deviceName = encodeURIComponent(tokenName || "AutoSmsAlim");
    window.location.href = `/ios-shortcut-download?name=${deviceName}`;
    setTimeout(() => {
      void refresh();
    }, 1200);
  }

  async function downloadAndroidConfig() {
    const deviceName = encodeURIComponent(tokenName || "Android");
    window.location.href = `/api/me/download/android-config?name=${deviceName}`;
    setTimeout(() => {
      void refresh();
    }, 1200);
  }

  return (
    <section className="panel">
      <h2 className="section-title">내 연동키(전송 키)</h2>
      <p className="lead" style={{ marginTop: 0 }}>
        자동화 앱(iOS/Android)에서 승인 문자를 보내면 예산 항목별 지출과 카드 실적 보조 정보를 정리합니다.
        서버에는 전송 키 해시와 최소 거래 정보만 저장됩니다.
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
        <button className="btn primary" type="button" onClick={() => void downloadShortcut()}>
          iOS 단축어 다운로드
        </button>
        <button className="btn" type="button" onClick={() => void downloadAndroidConfig()}>
          Android 설정 JSON
        </button>
        <a className="btn" href="/api/me/download/ios-config?name=AutoSmsAlim">
          iOS 설정 JSON
        </a>
        <div className="hint" style={{ marginTop: 0 }}>
          다운로드 시 새 키가 1개 생성됩니다.
        </div>
      </div>

      <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
        <input
          className="input"
          placeholder="이 키의 이름(예: AutoSmsAlim, Android)"
          value={tokenName}
          onChange={(e) => setTokenName(e.target.value)}
        />
        <button className="btn primary" onClick={() => void createToken()}>
          연동키 생성
        </button>
      </div>

      {error ? <div className="hint" style={{ color: "var(--danger)" }}>{error}</div> : null}

      {newToken ? (
        <div style={{ marginTop: 14 }}>
          <div className="meta" style={{ color: "var(--muted)", fontSize: 12 }}>
            새 연동키(한 번만 표시)
          </div>
          <div className="row" style={{ marginTop: 8, alignItems: "flex-start" }}>
            <div className="mono">{newToken}</div>
            <button
              className="btn"
              onClick={() => {
                void navigator.clipboard.writeText(newToken);
              }}
            >
              복사
            </button>
          </div>
          {exampleCurl ? (
            <>
              <div className="hint">테스트용 요청 예시</div>
              <pre className="panel mono" style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                {exampleCurl}
              </pre>
            </>
          ) : null}
        </div>
      ) : null}

      <div style={{ marginTop: 14 }}>
        <div className="section-title">활성 키</div>
        {loading ? (
          <div className="hint">불러오는 중…</div>
        ) : tokens.length === 0 ? (
          <div className="hint">아직 연동키가 없어요. 위에서 생성해 주세요.</div>
        ) : (
          <div className="list">
            {tokens.map((t) => (
              <div className="row" key={t.id}>
                <div>
                  <div style={{ fontWeight: 700 }}>{t.name ?? "이름 없음"}</div>
                  <div className="meta">
                    생성: {new Date(t.createdAt).toLocaleString()}{" "}
                    {t.lastUsedAt ? `· 마지막 사용: ${new Date(t.lastUsedAt).toLocaleString()}` : ""}
                  </div>
                </div>
                <button className="btn danger" onClick={() => void revokeToken(t.id)}>
                  폐기
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
