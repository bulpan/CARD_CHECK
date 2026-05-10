"use client";

import { useEffect, useState } from "react";

type SupportInquiry = {
  id: string;
  subject: string;
  message: string;
  status: string;
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
};

function statusLabel(status: string): string {
  if (status === "ANSWERED") return "답변 완료";
  if (status === "CLOSED") return "종료";
  return "접수";
}

function formatDateTime(value: string | null): string {
  if (!value) return "-";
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

export default function SupportPanel() {
  const [inquiries, setInquiries] = useState<SupportInquiry[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    const response = await fetch("/api/me/inquiries", { cache: "no-store" });
    if (!response.ok) {
      setLoading(false);
      setError(await readApiMessage(response, "문의 내역을 불러오지 못했어요."));
      return;
    }

    const data = await response.json();
    setInquiries(data.inquiries ?? []);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit() {
    setSaving(true);
    setNotice(null);
    setError(null);

    const response = await fetch("/api/me/inquiries", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subject, message })
    });

    if (!response.ok) {
      setSaving(false);
      setError(await readApiMessage(response, "문의 접수에 실패했어요."));
      return;
    }

    setSubject("");
    setMessage("");
    setNotice("문의가 접수됐어요. 답변이 등록되면 이 화면에서 확인할 수 있습니다.");
    setSaving(false);
    await load();
  }

  return (
    <section className="settings-section support-panel">
      <div className="settings-section-head">
        <div>
          <div className="integration-eyebrow">문의</div>
          <h2>문의하기</h2>
          <p>막히는 지점이나 오류 상황을 남기면 운영자가 확인하고, 답변은 이 화면에서 이어서 확인할 수 있습니다.</p>
        </div>
      </div>

      <div className="support-form">
        <label>
          <span>제목</span>
          <input
            className="input"
            maxLength={80}
            placeholder="예: 단축어 다운로드가 안돼요"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          />
        </label>
        <label>
          <span>문의 내용</span>
          <textarea
            className="input support-textarea"
            maxLength={2000}
            placeholder="상황을 최대한 편하게 적어주세요. 카드번호 전체, 비밀번호 같은 민감한 정보는 적지 마세요."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </label>
        <div className="settings-inline-actions support-actions">
          <button className="btn primary settings-small-btn" type="button" onClick={() => void submit()} disabled={saving}>
            {saving ? "접수 중…" : "문의 접수"}
          </button>
          <button className="btn settings-small-btn" type="button" onClick={() => void load()} disabled={loading}>
            답변 새로고침
          </button>
        </div>
        {notice ? <div className="hint success-text">{notice}</div> : null}
        {error ? <div className="hint error-text">{error}</div> : null}
      </div>

      <div className="support-history">
        <div className="settings-subsection-title">
          <span>최근 문의</span>
          <p>최근 10개 문의와 답변을 확인할 수 있습니다.</p>
        </div>
        {loading ? (
          <div className="token-empty">문의 내역을 확인하는 중...</div>
        ) : inquiries.length === 0 ? (
          <div className="token-empty">아직 문의가 없습니다.</div>
        ) : (
          <div className="support-list">
            {inquiries.map((inquiry) => (
              <article className="support-item" key={inquiry.id}>
                <div className="support-item-head">
                  <div>
                    <strong>{inquiry.subject}</strong>
                    <span>{formatDateTime(inquiry.created_at)}</span>
                  </div>
                  <mark className={`support-status ${inquiry.status.toLowerCase()}`}>{statusLabel(inquiry.status)}</mark>
                </div>
                <p>{inquiry.message}</p>
                {inquiry.admin_reply ? (
                  <div className="support-reply">
                    <span>답변 · {formatDateTime(inquiry.replied_at)}</span>
                    <p>{inquiry.admin_reply}</p>
                  </div>
                ) : (
                  <div className="support-reply pending">아직 답변을 기다리는 중입니다.</div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
