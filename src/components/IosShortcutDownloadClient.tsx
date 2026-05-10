"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type DownloadStatus = "preparing" | "ready" | "error" | "blocked";

function isInAppBrowser(): boolean {
  return /KAKAOTALK|NAVER|FBAN|FBAV|Instagram|Line\//i.test(window.navigator.userAgent);
}

function parseDownloadFilename(disposition: string | null): string {
  if (!disposition) return "AutoSmsAlim.shortcut";

  const encodedMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (encodedMatch?.[1]) {
    return decodeURIComponent(encodedMatch[1].replaceAll("\"", ""));
  }

  const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1] || "AutoSmsAlim.shortcut";
}

function progressForElapsed(elapsedSeconds: number): number {
  if (elapsedSeconds < 2) return 12;
  if (elapsedSeconds < 10) return 25 + elapsedSeconds * 3.4;
  if (elapsedSeconds < 35) return 55 + (elapsedSeconds - 10) * 0.9;
  if (elapsedSeconds < 90) return 78 + (elapsedSeconds - 35) * 0.24;
  return 94;
}

function statusMessage(elapsedSeconds: number): string {
  if (elapsedSeconds < 7) return "내 계정 전용 전송 키를 만들고 있어요.";
  if (elapsedSeconds < 20) return "AutoSmsAlim 단축어에 전송 키를 넣고 있어요.";
  if (elapsedSeconds < 55) return "Apple 단축어 공개 서명을 요청하고 있어요. 이 단계가 조금 오래 걸릴 수 있습니다.";
  return "아직 진행 중이에요. Apple 검증 서버가 느릴 때는 1분 이상 걸릴 수 있습니다.";
}

export default function IosShortcutDownloadClient({ name }: { name: string }) {
  const [status, setStatus] = useState<DownloadStatus>("preparing");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [filename, setFilename] = useState("AutoSmsAlim.shortcut");
  const objectUrlRef = useRef<string | null>(null);
  const startedRef = useRef(false);

  const apiUrl = useMemo(
    () => `/api/me/download/ios-shortcut?name=${encodeURIComponent(name || "AutoSmsAlim")}`,
    [name]
  );
  const progress = status === "ready" ? 100 : status === "error" || status === "blocked" ? 100 : progressForElapsed(elapsedSeconds);

  const cleanupObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const triggerDownload = useCallback((url: string, nextFilename: string) => {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = nextFilename;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }, []);

  const startDownload = useCallback(async () => {
    cleanupObjectUrl();
    setStatus("preparing");
    setError(null);
    setDownloadUrl(null);
    setElapsedSeconds(0);

    if (isInAppBrowser()) {
      setStatus("blocked");
      setError("카카오톡 웹뷰(인앱 브라우저)에서는 단축어 다운로드가 불가합니다. Safari에서 열고 다시 다운로드해 주세요.");
      return;
    }

    try {
      const response = await fetch(apiUrl, {
        credentials: "include",
        cache: "no-store"
      });

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        const message =
          response.status === 401
            ? "로그인이 만료됐어요. 다시 로그인한 뒤 다운로드해 주세요."
            : text.includes("단축어 서명")
              ? "Apple 단축어 서명이 지연되고 있어요. 잠시 후 다시 시도해 주세요."
              : "단축어 파일을 준비하지 못했어요. 잠시 후 다시 시도해 주세요.";
        throw new Error(message);
      }

      const blob = await response.blob();
      if (blob.size < 1024 || blob.type.includes("text/html")) {
        throw new Error("단축어 파일 대신 오류 응답을 받았어요. 잠시 후 다시 시도해 주세요.");
      }

      const nextFilename = parseDownloadFilename(response.headers.get("content-disposition"));
      const objectUrl = URL.createObjectURL(blob);
      objectUrlRef.current = objectUrl;
      setFilename(nextFilename);
      setDownloadUrl(objectUrl);
      setStatus("ready");
      triggerDownload(objectUrl, nextFilename);
    } catch (downloadError) {
      setStatus("error");
      setError(downloadError instanceof Error ? downloadError.message : "단축어 다운로드에 실패했어요.");
    }
  }, [apiUrl, cleanupObjectUrl, triggerDownload]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void startDownload();
  }, [startDownload]);

  useEffect(() => {
    if (status !== "preparing") return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((current) => current + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  useEffect(() => cleanupObjectUrl, [cleanupObjectUrl]);

  return (
    <article className="shortcut-download-page">
      <section className="shortcut-download-card">
        <div className="shortcut-download-orb" aria-hidden>
          <span />
        </div>
        <p className="shortcut-download-kicker">iOS 단축어 다운로드</p>
        <h1>{status === "ready" ? "다운로드가 준비됐어요" : "AutoSmsAlim을 준비하고 있어요"}</h1>
        <p className="shortcut-download-lead">
          {status === "preparing"
            ? statusMessage(elapsedSeconds)
            : status === "ready"
              ? "파일 저장창이 보이지 않았다면 아래 버튼을 한 번 더 눌러주세요."
              : error}
        </p>

        <div className={`shortcut-download-progress ${status}`}>
          <div style={{ width: `${progress}%` }} />
        </div>

        <div className="shortcut-download-status">
          <span>{status === "preparing" ? `${elapsedSeconds}초 경과` : status === "ready" ? "완료" : "확인 필요"}</span>
          <strong>{Math.round(progress)}%</strong>
        </div>

        {status === "preparing" ? (
          <div className="shortcut-download-steps">
            <span className={elapsedSeconds >= 0 ? "active" : ""}>전송 키 생성</span>
            <span className={elapsedSeconds >= 7 ? "active" : ""}>단축어 구성</span>
            <span className={elapsedSeconds >= 20 ? "active" : ""}>Apple 서명</span>
            <span className={elapsedSeconds >= 55 ? "active" : ""}>다운로드 준비</span>
          </div>
        ) : null}

        <div className="shortcut-download-actions">
          {downloadUrl ? (
            <button className="primary-btn" type="button" onClick={() => triggerDownload(downloadUrl, filename)}>
              다시 다운로드 열기
            </button>
          ) : (
            <button className="primary-btn" type="button" onClick={() => void startDownload()} disabled={status === "preparing"}>
              {status === "preparing" ? "준비 중..." : "다시 시도"}
            </button>
          )}
          <Link className="secondary-btn" href="/app">
            설정으로 돌아가기
          </Link>
        </div>

        <p className="shortcut-download-note">
          개인 전송 키가 포함된 파일이라 사용자마다 파일이 다릅니다. 다운로드가 끝나면 iOS 가이드에 따라 자동화에 연결해 주세요.
        </p>
      </section>
    </article>
  );
}
