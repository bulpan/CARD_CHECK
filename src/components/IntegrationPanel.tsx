"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type TokenSummary = {
  id: string;
  name: string | null;
  createdAt: string;
  lastUsedAt: string | null;
};

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

declare global {
  interface Window {
    SseumSseumAndroid?: {
      connect: (payload: string) => void;
      getStatus?: () => string;
    };
  }
}

function formatDateTime(value: string | null): string {
  if (!value) return "아직 없음";
  return new Date(value).toLocaleString("ko-KR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

async function readApiMessage(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => null);
  return typeof data?.error === "string" || typeof data?.message === "string"
    ? data.error ?? data.message
    : fallback;
}

function isStandaloneDisplay(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

function isInAppBrowser(): boolean {
  return /KAKAOTALK|NAVER|FBAN|FBAV|Instagram|Line\//i.test(window.navigator.userAgent);
}

export default function IntegrationPanel() {
  const [tokens, setTokens] = useState<TokenSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showHomeGuide, setShowHomeGuide] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [androidAppAvailable, setAndroidAppAvailable] = useState(false);
  const [inAppBrowser, setInAppBrowser] = useState(false);
  const androidAutomationComingSoon = true;

  async function refreshTokens() {
    setLoading(true);
    setError(null);
    const response = await fetch("/api/me/ingest-tokens");
    if (!response.ok) {
      setLoading(false);
      setError(await readApiMessage(response, "전송 키 목록을 불러오지 못했어요."));
      return;
    }

    const data = await response.json();
    setTokens(data.tokens ?? []);
    setLoading(false);
  }

  useEffect(() => {
    void refreshTokens();
  }, []);

  useEffect(() => {
    setStandalone(isStandaloneDisplay());
    setAndroidAppAvailable(Boolean(window.SseumSseumAndroid?.connect));
    setInAppBrowser(isInAppBrowser());

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setShowHomeGuide(false);
    };
    const handleInstalled = () => {
      setStandalone(true);
      setInstallPrompt(null);
      setNotice("홈 화면 앱으로 추가됐어요. 이제 아이콘으로 바로 열 수 있습니다.");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  function downloadIntegration(path: string, deviceName: string, label: string) {
    const name = encodeURIComponent(deviceName);
    if (path.includes("/ios-shortcut") && inAppBrowser) {
      setNotice("카카오톡 웹뷰(인앱 브라우저)에서는 단축어 다운로드가 불가합니다. 우측 상단 메뉴에서 Safari로 열고 다시 다운로드해 주세요.");
      return;
    }

    if (path.includes("/ios-shortcut")) {
      setNotice("개인 전송 키가 들어간 단축어를 준비하는 화면으로 이동합니다.");
      window.location.href = `/ios-shortcut-download?name=${name}`;
      return;
    }

    setNotice(`${label} 파일을 내려받는 중이에요. 새 전송 키가 함께 발급됩니다.`);
    window.location.href = `${path}?name=${name}`;
    window.setTimeout(() => {
      void refreshTokens();
    }, 1400);
  }

  async function connectAndroidApp() {
    setError(null);
    setNotice(null);

    if (!window.SseumSseumAndroid?.connect) {
      setNotice("Android 앱 안에서 이 화면을 열면 이 기기를 바로 연결할 수 있어요.");
      return;
    }

    const response = await fetch("/api/me/android-app-link", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ device_name: "Android" })
    });

    if (!response.ok) {
      setError(await readApiMessage(response, "Android 앱 연결 정보를 만들지 못했어요."));
      return;
    }

    const payload = await response.json();
    window.SseumSseumAndroid.connect(JSON.stringify(payload));
    setNotice("Android 앱에 이 계정 전용 전송 키를 저장했어요. 문자 권한을 허용하면 자동 반영됩니다.");
    await refreshTokens();
  }

  async function revokeToken(tokenId: string) {
    setError(null);
    setNotice(null);
    const response = await fetch(`/api/me/ingest-tokens/${tokenId}`, { method: "DELETE" });
    if (!response.ok) {
      setError(await readApiMessage(response, "전송 키를 폐기하지 못했어요."));
      return;
    }
    setNotice("전송 키를 폐기했어요. 해당 기기의 자동화 파일은 다시 내려받아야 합니다.");
    await refreshTokens();
  }

  async function addToHomeScreen() {
    setError(null);
    if (standalone) {
      setNotice("이미 홈 화면 앱 모드로 실행 중이에요.");
      return;
    }

    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === "accepted") {
        setNotice("홈 화면 추가가 시작됐어요. 설치가 끝나면 앱 아이콘으로 바로 열 수 있습니다.");
      } else {
        setShowHomeGuide(true);
        setNotice("설치를 취소했어요. 필요하면 브라우저 메뉴에서 다시 홈 화면에 추가할 수 있습니다.");
      }
      return;
    }

    setShowHomeGuide((current) => !current);
  }

  return (
    <section className="settings-section integration-panel" aria-labelledby="integration-title">
      <div className="settings-section-head">
        <div>
          <div className="integration-eyebrow">기기 연결</div>
          <h2 id="integration-title">카드 승인 문자 자동 수집</h2>
          <p>OS에 맞게 한 번만 연결하면 승인 문자가 내 예산 항목과 카드 실적에 자동 반영됩니다.</p>
        </div>
      </div>

      <div className="settings-action-grid">
        <article className="integration-card primary-setting-card">
          <div className="integration-card-top">
            <div className="integration-icon apple">iOS</div>
            <div>
              <h3>iOS 단축어 (AutoSmsAlim)</h3>
              <p>문자 자동화에서 승인 문자 본문을 새 서비스로 전송합니다.</p>
            </div>
          </div>
          <button
            className="primary-btn integration-main-action"
            type="button"
            onClick={() => downloadIntegration("/api/me/download/ios-shortcut", "AutoSmsAlim", "iOS 단축어")}
          >
            단축어 다운로드
          </button>
          <Link className="secondary-btn integration-sub-action" href="/ios-shortcut-guide">
            iOS 자동화 연결 방법 보기
          </Link>
          {inAppBrowser ? (
            <div className="integration-mini-guide warning">
              카카오톡 웹뷰(인앱 브라우저)에서는 단축어 다운로드가 불가합니다. Safari에서 열어 다운로드해 주세요.
            </div>
          ) : (
            <div className="integration-mini-guide">
              Safari에서 다운로드하면 파일 앱 또는 단축어 앱으로 이어서 열 수 있습니다.
            </div>
          )}
          <button
            className="secondary-btn integration-sub-action"
            type="button"
            onClick={() => downloadIntegration("/api/me/download/ios-config", "AutoSmsAlim", "iOS 설정 JSON")}
          >
            설정 JSON 받기
          </button>
        </article>

        <article className={`integration-card ${androidAutomationComingSoon ? "coming-soon" : ""}`}>
          <div className="integration-card-top">
            <div className="integration-icon android">AOS</div>
            <div>
              <h3>Android 자동화</h3>
              <p>Android 앱에서 카드 승인 문자를 수집하고, 반영 결과는 앱 알림으로 받습니다.</p>
            </div>
          </div>
          <button
            className="primary-btn integration-main-action"
            type="button"
            onClick={() => (androidAutomationComingSoon ? undefined : androidAppAvailable ? void connectAndroidApp() : downloadIntegration("/api/me/download/android-config", "Android", "Android 설정 JSON"))}
            disabled={androidAutomationComingSoon}
          >
            {androidAutomationComingSoon ? "준비중" : androidAppAvailable ? "이 Android 앱 연결" : "Android 설정 JSON"}
          </button>
          {androidAutomationComingSoon ? (
            <div className="integration-mini-guide warning">Android 자동화는 현재 비활성화 상태이며, 안정화 후 오픈 예정입니다.</div>
          ) : androidAppAvailable ? (
            <div className="integration-mini-guide">연결 후 문자/알림 권한을 허용하면 승인 문자만 씀씀이로 전송됩니다.</div>
          ) : (
            <div className="integration-mini-guide">앱 출시 전 고급 사용자는 JSON으로 자동화 앱을 직접 설정할 수 있습니다.</div>
          )}
        </article>
      </div>

      <div className="settings-subsection">
        <div className="settings-subsection-title">
          <span>앱 접근</span>
          <p>홈 화면에 추가하면 브라우저 메뉴를 거치지 않고 바로 대시보드로 들어옵니다.</p>
        </div>
        <article className="integration-card home-install-card compact">
          <div className="integration-card-top">
            <div className="integration-icon home">APP</div>
            <div>
              <h3>홈 화면 앱</h3>
              <p>브라우저를 열지 않고 아이콘으로 바로 대시보드에 들어갑니다.</p>
            </div>
          </div>
          <button
            className={`${installPrompt ? "primary-btn" : "secondary-btn"} integration-main-action`}
            type="button"
            onClick={() => void addToHomeScreen()}
            disabled={standalone}
          >
            {standalone ? "홈 화면 앱으로 실행 중" : installPrompt ? "홈 화면에 추가" : "추가 방법 보기"}
          </button>
          <div className={`home-guide ${showHomeGuide || !installPrompt ? "visible" : ""}`}>
            <div>
              <strong>iPhone</strong>
              <span>Safari → 공유 버튼 → 홈 화면에 추가</span>
            </div>
            <div>
              <strong>Android</strong>
              <span>Chrome → 메뉴 → 앱 설치 또는 홈 화면에 추가</span>
            </div>
          </div>
        </article>
      </div>

      <div className="integration-alert">
        <span>주의</span>
        <p>
          다운로드 파일에는 전송 키가 포함됩니다. 유출되면 아래 활성 키에서 폐기해 주세요. 카드사 SMS 알림은
          카드사별로 월 몇백 원 수준의 비용이 발생할 수 있습니다.
        </p>
      </div>

      <div className="integration-alert subtle">
        <span>진단</span>
        <p>
          문자를 받았는데 대시보드가 바뀌지 않으면 먼저 아래 전송 키의 마지막 사용 시간이 갱신됐는지 확인해 주세요.
          시간이 그대로면 AutoSmsAlim 단축어 또는 Android 앱이 실행되지 않았거나 네트워크 문제로 서버에 도착하지 않은 상태입니다.
        </p>
      </div>

      {notice ? <div className="dashboard-message success">{notice}</div> : null}
      {error ? <div className="dashboard-message error">{error}</div> : null}

      <div className="token-strip settings-subsection">
        <div className="token-strip-head">
          <div className="settings-subsection-title">
            <span>전송 키 관리</span>
            <p>연결된 기기의 키 사용 시간을 확인하고, 유출되었거나 안 쓰는 키는 폐기하세요.</p>
          </div>
          <button className="secondary-btn compact-btn" type="button" onClick={() => void refreshTokens()}>
            새로고침
          </button>
        </div>
        {loading ? (
          <div className="token-empty">전송 키를 확인하는 중...</div>
        ) : tokens.length === 0 ? (
          <div className="token-empty">아직 활성 전송 키가 없습니다. 위에서 OS별 파일을 내려받아 주세요.</div>
        ) : (
          <div className="token-list">
            {tokens.slice(0, 5).map((token) => (
              <div className="token-item" key={token.id}>
                <div>
                  <strong>{token.name ?? "이름 없는 전송 키"}</strong>
                  <span>
                    생성 {formatDateTime(token.createdAt)} · 마지막 사용 {formatDateTime(token.lastUsedAt)}
                  </span>
                </div>
                <button className="danger-btn compact-btn" type="button" onClick={() => void revokeToken(token.id)}>
                  폐기
                </button>
              </div>
            ))}
            {tokens.length > 5 ? <div className="token-empty">외 {tokens.length - 5}개 전송 키가 더 있습니다.</div> : null}
          </div>
        )}
      </div>
    </section>
  );
}
