"use client";

import { useEffect, useMemo, useState } from "react";

type CardOption = {
  id: string;
  name: string;
  isActive: boolean;
};

type Transaction = {
  id: string;
  amount: number;
  rawText: string;
  smsMatchedKeyword: string | null;
  approvedAt: string | null;
  isCancel: boolean;
  isExcluded: boolean;
  createdAt: string;
  card: {
    id: string;
    name: string;
  } | null;
};

function formatCurrency(value: number): string {
  return `${value.toLocaleString("ko-KR")}원`;
}

export default function TransactionPanel() {
  const [cards, setCards] = useState<CardOption[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cardId, setCardId] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [isCancel, setIsCancel] = useState(false);

  const activeCards = useMemo(() => cards.filter((c) => c.isActive), [cards]);

  async function refresh() {
    setLoading(true);
    setError(null);
    const [cardsRes, txRes] = await Promise.all([
      fetch("/api/me/cards"),
      fetch("/api/me/transactions?limit=30")
    ]);

    if (!cardsRes.ok || !txRes.ok) {
      setLoading(false);
      setError("소비 정보를 불러오지 못했어요.");
      return;
    }

    const cardsData = await cardsRes.json();
    const txData = await txRes.json();
    const nextCards = cardsData.cards ?? [];
    setCards(nextCards);
    setTransactions(txData.transactions ?? []);
    setCardId((current) => current || nextCards.find((c: CardOption) => c.isActive)?.id || "");
    setLoading(false);
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function addManualTransaction() {
    setError(null);
    const res = await fetch("/api/me/transactions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        card_id: cardId,
        amount: Number(amount),
        memo,
        is_cancel: isCancel
      })
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      setError(text || "소비 내역 추가에 실패했어요.");
      return;
    }

    setAmount("");
    setMemo("");
    setIsCancel(false);
    await refresh();
  }

  async function setExcluded(transactionId: string, excluded: boolean) {
    setError(null);
    const res = await fetch(`/api/me/transactions/${transactionId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ is_excluded: excluded })
    });

    if (!res.ok) {
      setError("예산 합산 제외 상태를 바꾸지 못했어요.");
      return;
    }

    await refresh();
  }

  return (
    <section className="panel">
      <h2 className="section-title">소비 내역</h2>
      <p className="lead" style={{ marginTop: 0 }}>
        자동 수집된 승인 문자와 수동 보정 내역을 예산 항목별로 함께 관리합니다.
      </p>

      <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
        <select className="input" value={cardId} onChange={(e) => setCardId(e.target.value)}>
          <option value="">예산 항목 선택</option>
          {activeCards.map((card) => (
            <option key={card.id} value={card.id}>
              {card.name}
            </option>
          ))}
        </select>
        <input
          className="input"
          inputMode="numeric"
          placeholder="금액"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <input
          className="input"
          placeholder="메모 (예: 수동 보정, 누락 결제)"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
        />
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" checked={isCancel} onChange={(e) => setIsCancel(e.target.checked)} />
          <span style={{ fontWeight: 700 }}>취소/환불 내역</span>
        </label>
        <button
          className="btn primary"
          type="button"
          onClick={() => void addManualTransaction()}
          disabled={!cardId || !amount}
        >
          수동 소비 추가
        </button>
        {error ? <div className="hint" style={{ color: "var(--danger)" }}>{error}</div> : null}
      </div>

      <div style={{ marginTop: 14 }}>
        <div className="section-title">최근 소비</div>
        {loading ? (
          <div className="hint">불러오는 중…</div>
        ) : transactions.length === 0 ? (
          <div className="hint">아직 소비 내역이 없어요.</div>
        ) : (
          <div className="list">
            {transactions.map((tx) => (
              <div className="row" key={tx.id}>
                <div>
                  <div style={{ fontWeight: 800 }}>
                    {tx.card?.name ?? "미분류"} · {tx.isCancel ? "-" : ""}
                    {formatCurrency(tx.amount)}
                    {tx.isExcluded ? " (제외)" : ""}
                  </div>
                  <div className="meta">
                    {(tx.approvedAt ? new Date(tx.approvedAt) : new Date(tx.createdAt)).toLocaleString()} ·{" "}
                    {tx.smsMatchedKeyword ? `SMS ${tx.smsMatchedKeyword} · ` : ""}
                    {tx.rawText}
                  </div>
                </div>
                <button
                  className={tx.isExcluded ? "btn" : "btn danger"}
                  type="button"
                  onClick={() => void setExcluded(tx.id, !tx.isExcluded)}
                >
                  {tx.isExcluded ? "복구" : "제외"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
