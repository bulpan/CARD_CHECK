"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

async function readJsonMessage(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => null);
  return typeof data?.message === "string" || typeof data?.error === "string"
    ? data.message ?? data.error
    : fallback;
}

export default function AdminDormantCleanupButton({ count }: { count: number }) {
  const router = useRouter();
  const [cleanupLoading, setCleanupLoading] = useState(false);
  const [noticeLoading, setNoticeLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function sendNotice() {
    if (count <= 0) return;
    const ok = window.confirm(`가입만 한 계정 ${count}개에 개인 베타 전환 안내 메일을 보낼까요?`);
    if (!ok) return;

    setNoticeLoading(true);
    setMessage(null);
    setError(null);
    const response = await fetch("/api/admin/users/notify-dormant", { method: "POST" });

    if (!response.ok) {
      setError(await readJsonMessage(response, "안내 메일 발송에 실패했어요."));
      setNoticeLoading(false);
      return;
    }

    const data = await response.json().catch(() => null);
    const sentCount = Number(data?.sent_count ?? 0).toLocaleString("ko-KR");
    const errorCount = Number(data?.error_count ?? 0);
    setMessage(errorCount > 0 ? `${sentCount}개 발송, ${errorCount}개 실패했습니다.` : `${sentCount}개 안내 메일을 보냈습니다.`);
    setNoticeLoading(false);
  }

  async function cleanup() {
    if (count <= 0) return;
    const ok = window.confirm(
      `예산/거래/문의가 없는 가입 계정 ${count}개를 삭제할까요? 삭제된 계정은 복구할 수 없습니다.`
    );
    if (!ok) return;

    setCleanupLoading(true);
    setMessage(null);
    setError(null);
    const response = await fetch("/api/admin/users/cleanup-dormant", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirm: true })
    });

    if (!response.ok) {
      setError(await readJsonMessage(response, "미사용 계정 정리에 실패했어요."));
      setCleanupLoading(false);
      return;
    }

    const data = await response.json().catch(() => null);
    setMessage(`${Number(data?.deleted_count ?? 0).toLocaleString("ko-KR")}개 계정을 삭제했습니다.`);
    setCleanupLoading(false);
    router.refresh();
  }

  return (
    <div className="admin-cleanup-action">
      <button className="btn" type="button" onClick={() => void sendNotice()} disabled={noticeLoading || cleanupLoading || count <= 0}>
        {noticeLoading ? "발송 중…" : "안내 메일 발송"}
      </button>
      <button className="btn danger" type="button" onClick={() => void cleanup()} disabled={cleanupLoading || noticeLoading || count <= 0}>
        {cleanupLoading ? "정리 중…" : "미사용 가입 계정 삭제"}
      </button>
      {message ? <p className="admin-form-message success">{message}</p> : null}
      {error ? <p className="admin-form-message error">{error}</p> : null}
    </div>
  );
}
