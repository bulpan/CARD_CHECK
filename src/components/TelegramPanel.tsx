"use client";

import { useEffect, useState } from "react";

export default function TelegramPanel() {
  const telegramBotUrl = process.env.NEXT_PUBLIC_TELEGRAM_BOT_URL?.trim() || "";
  const [enabled, setEnabled] = useState(false);
  const [chatId, setChatId] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/me/notifications");
    if (!res.ok) {
      setLoading(false);
      setError("알림 설정을 불러오지 못했어요.");
      return;
    }
    const data = await res.json();
    setEnabled(Boolean(data.telegram_enabled));
    setChatId(data.telegram_chat_id ?? "");
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function save() {
    setSaving(true);
    setOk(null);
    setError(null);
    const res = await fetch("/api/me/notifications", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ telegram_enabled: enabled, telegram_chat_id: chatId })
    });
    if (!res.ok) {
      setSaving(false);
      setError("저장에 실패했어요.");
      return;
    }
    setSaving(false);
    setOk("저장했어요.");
  }

  return (
    <section className="settings-section notification-panel">
      <div className="settings-section-head">
        <div>
          <div className="integration-eyebrow">알림</div>
          <h2>기본 알림 대상</h2>
          <p>
            웹에서만 확인해도 충분하다면 꺼두고, 승인 직후 잔여 예산을 바로 받고 싶다면 Telegram Chat ID를
            연결해 주세요.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="hint">불러오는 중…</div>
      ) : (
        <div className="telegram-settings-form">
          <label className="telegram-toggle-row">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            <span>텔레그램 알림 사용</span>
          </label>

          <label className="telegram-input-group">
            <span className="telegram-input-title">
              전체 기본 Chat ID
              <button className="secondary-btn compact-btn" type="button" onClick={() => setHelpOpen(true)}>
                chat_id 도움말
              </button>
            </span>
            <input
              className="input"
              placeholder="예: 123456789"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
            />
            <em>
              모든 항목 알림을 받을 기본 대상입니다. 항목별 설정의 “추가 알림 대상”은 여기에 더해 함께 전송됩니다.
            </em>
          </label>

          <div className="settings-inline-actions">
            <button className="btn primary settings-small-btn" onClick={() => void save()} disabled={saving}>
              {saving ? "저장 중…" : "저장"}
            </button>
          </div>

          {ok ? <div className="hint success-text">{ok}</div> : null}
          {error ? <div className="hint error-text">{error}</div> : null}

          <div className="hint">
            chat_id를 아직 모르면 위의 “chat_id 도움말”을 눌러 단계별로 확인하세요.
          </div>
        </div>
      )}

      <div className={`modal-overlay ${helpOpen ? "active" : ""}`} aria-hidden={!helpOpen}>
        <div className="modal-content telegram-help-modal" role="dialog" aria-modal="true" aria-labelledby="telegram-help-title">
          <div className="modal-header">
            <h2 id="telegram-help-title">Telegram Chat ID 찾는 방법</h2>
            <button className="close-btn" type="button" onClick={() => setHelpOpen(false)} aria-label="닫기">
              ×
            </button>
          </div>
          <div className="telegram-help-steps">
            <p>
              <strong>먼저 꼭 해주세요:</strong> 씀씀이 알림봇을 열어 <code>/start</code>를 눌러야 알림을 받을 수 있어요.
            </p>
            {telegramBotUrl ? (
              <p className="telegram-help-bot-link">
                알림봇 바로가기:{" "}
                <a href={telegramBotUrl} target="_blank" rel="noopener noreferrer">
                  {telegramBotUrl}
                </a>
              </p>
            ) : (
              <p className="telegram-help-note">
                운영자가 알림봇 링크를 아직 등록하지 않았어요. 등록 후 이곳에 바로가기 링크가 표시됩니다.
              </p>
            )}
            <ol>
              <li>Telegram에서 <code>@userinfobot</code> 검색 후 대화를 시작합니다.</li>
              <li>
                <code>/start</code>를 입력하면 답장에 <code>Id</code> 숫자가 나옵니다.
              </li>
              <li>그 숫자를 아래 Chat ID 입력란에 그대로 붙여 넣고 저장하면 됩니다.</li>
            </ol>
            <p className="telegram-help-note">
              그룹으로 받고 싶다면 그룹에 <code>@RawDataBot</code>을 초대하고 메시지 1개를 보낸 뒤, 표시된
              <code> chat_id</code>(보통 <code>-100...</code>)를 입력하세요.
            </p>
          </div>
          <div className="modal-actions">
            <button className="primary-btn" type="button" onClick={() => setHelpOpen(false)}>
              확인했어요
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
