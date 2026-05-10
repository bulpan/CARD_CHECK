"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  inquiryId: string;
  initialReply: string;
  initialStatus: string;
};

async function readApiMessage(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => null);
  return typeof data?.error === "string" || typeof data?.message === "string"
    ? data.error ?? data.message
    : fallback;
}

export default function AdminInquiryReplyForm({ inquiryId, initialReply, initialStatus }: Props) {
  const router = useRouter();
  const [reply, setReply] = useState(initialReply);
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMessage(null);
    setError(null);

    const response = await fetch(`/api/admin/inquiries/${inquiryId}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reply, status })
    });

    if (!response.ok) {
      setSaving(false);
      setError(await readApiMessage(response, "답변 저장에 실패했어요."));
      return;
    }

    setSaving(false);
    setMessage("답변을 저장했어요.");
    router.refresh();
  }

  return (
    <div className="admin-inquiry-reply-form">
      <textarea
        value={reply}
        onChange={(event) => setReply(event.target.value)}
        placeholder="사용자에게 보여줄 답변을 입력하세요."
        maxLength={2000}
      />
      <div>
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="OPEN">접수</option>
          <option value="ANSWERED">답변 완료</option>
          <option value="CLOSED">종료</option>
        </select>
        <button className="btn primary settings-small-btn" type="button" onClick={() => void save()} disabled={saving}>
          {saving ? "저장 중…" : "답변 저장"}
        </button>
      </div>
      {message ? <p className="admin-form-message success">{message}</p> : null}
      {error ? <p className="admin-form-message error">{error}</p> : null}
    </div>
  );
}
