"use client";

import { type FormEvent, useEffect, useState } from "react";

type Card = {
  id: string;
  name: string;
  monthlyLimit: number;
  additionalLimit: number;
  additionalLimitCycleStart: string | null;
  limitResetDay: number;
  resetCycle: string;
  resetMonth: number;
  matchKeywords: string | null;
  sharedChatIds: string | null;
  benefitThreshold: number;
  isActive: boolean;
  createdAt: string;
  summary?: {
    monthlyTotal: number;
    effectiveMonthlyLimit: number;
    remainingLimit: number;
    cycleStart: string;
    cycleEnd: string;
  };
};

type Transaction = {
  id: string;
  amount: number;
  memo: string | null;
  rawText: string;
  smsMatchedKeyword: string | null;
  approvedAt: string | null;
  isCancel: boolean;
  isExcluded: boolean;
  createdAt: string;
};

type PeriodSnapshot = {
  id: string;
  cardName: string;
  cycleStart: string;
  cycleEnd: string;
  baseLimit: number;
  additionalLimit: number;
  totalLimit: number;
  usedAmount: number;
  transactionCount: number;
};

type CardPerformance = {
  id: string;
  name: string;
  matchKeyword: string;
  resetDay: number;
  targetAmount: number;
  note: string | null;
  isActive: boolean;
  createdAt: string;
  summary?: {
    currentAmount: number;
    remainingAmount: number;
    progress: number;
    cycleStart: string;
    cycleEnd: string;
  };
};

type CardFormState = {
  name: string;
  monthlyLimit: string;
  additionalLimit: string;
  resetCycle: string;
  resetMonth: string;
  limitResetDay: string;
  matchKeywords: string;
  sharedChatIds: string;
};

type PerformanceFormState = {
  id: string | null;
  name: string;
  matchKeyword: string;
  resetDay: string;
  targetAmount: string;
  note: string;
  isActive: boolean;
};

type AdjustmentDraft = {
  amount: string;
  memo: string;
};

type MoveDraft = {
  transactionIds: string[];
  currentCardName: string;
};

type MemoDraft = {
  transactionId: string;
  rawText: string;
  value: string;
};

const emptyForm: CardFormState = {
  name: "",
  monthlyLimit: "",
  additionalLimit: "0",
  resetCycle: "monthly",
  resetMonth: "1",
  limitResetDay: "1",
  matchKeywords: "",
  sharedChatIds: ""
};

const KST_OFFSET_HOURS = 9;

function formatCurrency(value: number): string {
  return `${value.toLocaleString("ko-KR")}원`;
}

function formatDate(value: string | null): string {
  return new Date(value ?? Date.now()).toLocaleString("ko-KR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatDateOnly(value: string): string {
  return new Date(value).toLocaleDateString("ko-KR", {
    month: "short",
    day: "numeric"
  });
}

function formatTransactionGroupLabel(value: string): string {
  return new Date(value).toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short"
  });
}

function formatPeriodRange(start: string, end: string): string {
  const endDisplay = new Date(new Date(end).getTime() - 24 * 60 * 60 * 1000);
  return `${formatDateOnly(start)} - ${formatDateOnly(endDisplay.toISOString())}`;
}

function getTotalLimit(card: Card): number {
  return card.summary?.effectiveMonthlyLimit ?? card.monthlyLimit + Math.max(card.additionalLimit ?? 0, 0);
}

function getProgress(card: Card): number {
  const total = card.summary?.monthlyTotal ?? 0;
  const totalLimit = getTotalLimit(card);
  if (totalLimit <= 0) return 0;
  return Math.min(Math.max((total / totalLimit) * 100, 0), 100);
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function getNowInKst(): Date {
  return new Date(Date.now() + KST_OFFSET_HOURS * 60 * 60 * 1000);
}

function createKstDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day, -KST_OFFSET_HOURS, 0, 0));
}

function getKstDateParts(date: Date): { year: number; month: number; day: number } {
  const shifted = new Date(date.getTime() + KST_OFFSET_HOURS * 60 * 60 * 1000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate()
  };
}

function getCycleDetails(card: Card): {
  elapsedPercent: number;
  rangeLabel: string;
  scheduleLabel: string;
} {
  const nowKst = getNowInKst();
  const targetYear = nowKst.getUTCFullYear();
  const targetMonth = nowKst.getUTCMonth() + 1;
  const targetDay = nowKst.getUTCDate();
  const resetDay = Math.max(1, Math.min(Number(card.limitResetDay) || 1, 31));
  const resetCycle = card.resetCycle === "yearly" ? "yearly" : "monthly";
  const resetMonth = Math.max(1, Math.min(Number(card.resetMonth) || 1, 12));

  let startYear: number;
  let startMonth: number;
  let endYear: number;
  let endMonth: number;

  if (resetCycle === "yearly") {
    const currentResetDay = Math.min(resetDay, getDaysInMonth(targetYear, resetMonth));
    const currentReset = createKstDate(targetYear, resetMonth, currentResetDay);
    const nowDate = createKstDate(targetYear, targetMonth, targetDay);
    startYear = nowDate >= currentReset ? targetYear : targetYear - 1;
    startMonth = resetMonth;
    endYear = startYear + 1;
    endMonth = resetMonth;
  } else if (targetDay >= Math.min(resetDay, getDaysInMonth(targetYear, targetMonth))) {
    startYear = targetYear;
    startMonth = targetMonth;
    endYear = targetMonth === 12 ? targetYear + 1 : targetYear;
    endMonth = targetMonth === 12 ? 1 : targetMonth + 1;
  } else {
    endYear = targetYear;
    endMonth = targetMonth;
    startYear = targetMonth === 1 ? targetYear - 1 : targetYear;
    startMonth = targetMonth === 1 ? 12 : targetMonth - 1;
  }

  const startDay = Math.min(resetDay, getDaysInMonth(startYear, startMonth));
  const endDay = Math.min(resetDay, getDaysInMonth(endYear, endMonth));
  const start = createKstDate(startYear, startMonth, startDay);
  const end = createKstDate(endYear, endMonth, endDay);
  const endDisplay = new Date(end.getTime() - 24 * 60 * 60 * 1000);
  const totalMs = Math.max(end.getTime() - start.getTime(), 1);
  const elapsedMs = Math.min(Math.max(Date.now() - start.getTime(), 0), totalMs);
  const elapsedPercent = Math.min(Math.max((elapsedMs / totalMs) * 100, 0), 100);
  const startParts = getKstDateParts(start);
  const endParts = getKstDateParts(endDisplay);
  const crossesYear = startParts.year !== endParts.year;
  const rangeLabel = crossesYear
    ? `${startParts.year}.${startParts.month}.${startParts.day} - ${endParts.year}.${endParts.month}.${endParts.day}`
    : `${startParts.month}.${startParts.day} - ${endParts.month}.${endParts.day}`;

  return {
    elapsedPercent,
    rangeLabel,
    scheduleLabel: resetCycle === "yearly" ? `매년 ${resetMonth}/${resetDay}` : `매월 ${resetDay}일`
  };
}

function getSpendStatus(progress: number, periodProgress: number): string {
  if (progress > periodProgress + 12) return "지출 빠름";
  if (progress + 12 < periodProgress) return "여유 있음";
  return "안정적";
}

function splitKeywords(value: string | null): string[] {
  return (value ?? "")
    .split(",")
    .map((keyword) => keyword.trim())
    .filter(Boolean);
}

async function readApiMessage(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => null);
  return typeof data?.error === "string" || typeof data?.message === "string"
    ? data.error ?? data.message
    : fallback;
}

export default function CardPanel() {
  const [cards, setCards] = useState<Card[]>([]);
  const [performances, setPerformances] = useState<CardPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [form, setForm] = useState<CardFormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [txModalCard, setTxModalCard] = useState<Card | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [periodSnapshots, setPeriodSnapshots] = useState<PeriodSnapshot[]>([]);
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [manualMemo, setManualMemo] = useState("");
  const [manualAmount, setManualAmount] = useState("");
  const [manualIsCancel, setManualIsCancel] = useState(false);
  const [recoverModalOpen, setRecoverModalOpen] = useState(false);
  const [recoverRawText, setRecoverRawText] = useState("");
  const [recoverCardId, setRecoverCardId] = useState("");
  const [recoverSaving, setRecoverSaving] = useState(false);
  const [recoverMessage, setRecoverMessage] = useState<string | null>(null);
  const [recoverError, setRecoverError] = useState<string | null>(null);
  const [performanceModalOpen, setPerformanceModalOpen] = useState(false);
  const [performanceModalTitle, setPerformanceModalTitle] = useState("카드별 실적 설정");
  const [performanceForms, setPerformanceForms] = useState<PerformanceFormState[]>([]);
  const [performanceError, setPerformanceError] = useState<string | null>(null);
  const [performanceSavingKey, setPerformanceSavingKey] = useState<string | null>(null);
  const [adjustmentDrafts, setAdjustmentDrafts] = useState<Record<string, AdjustmentDraft>>({});
  const [moveDraft, setMoveDraft] = useState<MoveDraft | null>(null);
  const [moveTargetCardId, setMoveTargetCardId] = useState("");
  const [moveSaving, setMoveSaving] = useState(false);
  const [memoDraft, setMemoDraft] = useState<MemoDraft | null>(null);
  const [memoSaving, setMemoSaving] = useState(false);
  const [selectedTransactionIds, setSelectedTransactionIds] = useState<string[]>([]);

  async function refreshCards() {
    setLoading(true);
    setError(null);
    const [cardsRes, performancesRes] = await Promise.all([
      fetch("/api/me/cards"),
      fetch("/api/me/card-performances")
    ]);
    if (!cardsRes.ok) {
      setLoading(false);
      setError("항목 목록을 불러오지 못했어요.");
      return;
    }
    if (!performancesRes.ok) {
      setLoading(false);
      setError("카드 실적 설정을 불러오지 못했어요.");
      return;
    }
    const data = await cardsRes.json();
    const performanceData = await performancesRes.json();
    setCards((data.cards ?? []).map((card: any) => ({ ...card, createdAt: String(card.createdAt) })));
    setPerformances((performanceData.performances ?? []).map((performance: any) => ({ ...performance, createdAt: String(performance.createdAt) })));
    setLoading(false);
  }

  useEffect(() => {
    void refreshCards();
  }, []);

  useEffect(() => {
    document.body.classList.toggle(
      "modal-open",
      cardModalOpen || Boolean(txModalCard) || recoverModalOpen || performanceModalOpen || Boolean(moveDraft) || Boolean(memoDraft)
    );
    return () => document.body.classList.remove("modal-open");
  }, [cardModalOpen, txModalCard, recoverModalOpen, performanceModalOpen, moveDraft, memoDraft]);

  function updateForm(key: keyof CardFormState, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreateModal() {
    setEditingCard(null);
    setForm(emptyForm);
    setError(null);
    setCardModalOpen(true);
  }

  function openEditModal(card: Card) {
    setEditingCard(card);
    setForm({
      name: card.name,
      monthlyLimit: String(card.monthlyLimit),
      additionalLimit: String(card.additionalLimit ?? 0),
      resetCycle: card.resetCycle === "yearly" ? "yearly" : "monthly",
      resetMonth: String(card.resetMonth ?? 1),
      limitResetDay: String(card.limitResetDay),
      matchKeywords: card.matchKeywords ?? "",
      sharedChatIds: card.sharedChatIds ?? ""
    });
    setError(null);
    setCardModalOpen(true);
  }

  function closeCardModal() {
    setCardModalOpen(false);
    setEditingCard(null);
    setForm(emptyForm);
    setSaving(false);
  }

  async function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      name: form.name.trim(),
      monthly_limit: Number(form.monthlyLimit || 0),
      additional_limit: Number(form.additionalLimit || 0),
      reset_cycle: form.resetCycle,
      reset_month: Number(form.resetMonth || 1),
      limit_reset_day: Number(form.limitResetDay || 1),
      match_keywords: form.matchKeywords,
      shared_chat_ids: form.sharedChatIds
    };

    const res = await fetch(editingCard ? `/api/me/cards/${editingCard.id}` : "/api/me/cards", {
      method: editingCard ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      setError(await readApiMessage(res, "저장에 실패했어요."));
      setSaving(false);
      return;
    }

    closeCardModal();
    await refreshCards();
  }

  async function setCardActive(card: Card, active: boolean) {
    setError(null);
    const res = await fetch(`/api/me/cards/${card.id}`, {
      method: active ? "PATCH" : "DELETE",
      headers: active ? { "content-type": "application/json" } : undefined,
      body: active ? JSON.stringify({ is_active: true }) : undefined
    });

    if (!res.ok) {
      setError(active ? "항목을 다시 사용 상태로 바꾸지 못했어요." : "항목을 중지하지 못했어요.");
      return;
    }

    await refreshCards();
    if (editingCard?.id === card.id) {
      setEditingCard({ ...card, isActive: active });
    }
  }

  async function permanentlyDeleteCard(card: Card) {
    const confirmed = window.confirm("이 항목을 완전히 삭제할까요? 연결된 결제 내역도 함께 삭제됩니다.");
    if (!confirmed) return;

    setError(null);
    const res = await fetch(`/api/me/cards/${card.id}/permanent`, { method: "DELETE" });
    if (!res.ok) {
      setError("항목을 완전히 삭제하지 못했어요.");
      return;
    }

    closeCardModal();
    await refreshCards();
  }

  async function loadTransactions(card: Card) {
    setTxModalCard(card);
    setTransactions([]);
    setPeriodSnapshots([]);
    setTxError(null);
    setTxLoading(true);

    const res = await fetch(`/api/me/transactions?card_id=${card.id}&limit=100`);
    if (!res.ok) {
      setTxLoading(false);
      setTxError("결제 내역을 불러오지 못했어요.");
      return;
    }

    const data = await res.json();
    setTransactions(data.transactions ?? []);
    setPeriodSnapshots(data.snapshots ?? []);
    setSelectedTransactionIds([]);
    setTxLoading(false);
  }

  function closeTxModal() {
    setTxModalCard(null);
    setTransactions([]);
    setPeriodSnapshots([]);
    setManualMemo("");
    setManualAmount("");
    setManualIsCancel(false);
    setSelectedTransactionIds([]);
    setTxError(null);
  }

  function openRecoverModal() {
    setRecoverRawText("");
    setRecoverCardId("");
    setRecoverMessage(null);
    setRecoverError(null);
    setRecoverModalOpen(true);
  }

  function closeRecoverModal() {
    setRecoverModalOpen(false);
    setRecoverRawText("");
    setRecoverCardId("");
    setRecoverSaving(false);
    setRecoverMessage(null);
    setRecoverError(null);
  }

  function findPerformanceByKeyword(keyword: string): CardPerformance | null {
    return performances.find((performance) => performance.matchKeyword === keyword) ?? null;
  }

  function buildPerformanceForm(keyword: string): PerformanceFormState {
    const existing = findPerformanceByKeyword(keyword);
    return {
      id: existing?.id ?? null,
      name: existing?.name ?? keyword,
      matchKeyword: existing?.matchKeyword ?? keyword,
      resetDay: String(existing?.resetDay ?? 1),
      targetAmount: String(existing?.targetAmount ?? 0),
      note: existing?.note ?? "",
      isActive: existing?.isActive ?? true
    };
  }

  function openPerformanceModal(title: string, keywords: string[]) {
    const uniqueKeywords = Array.from(new Set(keywords.map((keyword) => keyword.trim()).filter(Boolean)));
    setPerformanceModalTitle(title);
    setPerformanceForms(uniqueKeywords.map(buildPerformanceForm));
    setPerformanceError(null);
    setPerformanceSavingKey(null);
    setAdjustmentDrafts({});
    setPerformanceModalOpen(true);
  }

  function openPerformanceModalFromCurrentForm() {
    openPerformanceModal(
      editingCard ? `${editingCard.name} 카드별 실적 설정` : "카드별 실적 설정",
      splitKeywords(form.matchKeywords)
    );
  }

  function openPerformanceModalForPerformance(performance: CardPerformance) {
    setPerformanceModalTitle(`${performance.name} 실적 설정`);
    setPerformanceForms([
      {
        id: performance.id,
        name: performance.name,
        matchKeyword: performance.matchKeyword,
        resetDay: String(performance.resetDay),
        targetAmount: String(performance.targetAmount),
        note: performance.note ?? "",
        isActive: performance.isActive
      }
    ]);
    setPerformanceError(null);
    setAdjustmentDrafts({});
    setPerformanceModalOpen(true);
  }

  function closePerformanceModal() {
    setPerformanceModalOpen(false);
    setPerformanceForms([]);
    setPerformanceError(null);
    setPerformanceSavingKey(null);
    setAdjustmentDrafts({});
  }

  function updatePerformanceForm(index: number, key: keyof PerformanceFormState, value: string | boolean) {
    setPerformanceForms((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item))
    );
  }

  function updateAdjustmentDraft(key: string, field: keyof AdjustmentDraft, value: string) {
    setAdjustmentDrafts((current) => ({
      ...current,
      [key]: {
        amount: current[key]?.amount ?? "",
        memo: current[key]?.memo ?? "",
        [field]: value
      }
    }));
  }

  async function savePerformance(index: number) {
    const item = performanceForms[index];
    if (!item) return;
    const savingKey = item.id ?? item.matchKeyword;
    setPerformanceSavingKey(savingKey);
    setPerformanceError(null);

    const payload = {
      name: item.name.trim(),
      match_keyword: item.matchKeyword.trim(),
      reset_day: Number(item.resetDay || 1),
      target_amount: Number(item.targetAmount || 0),
      note: item.note,
      is_active: item.isActive
    };
    const res = await fetch(item.id ? `/api/me/card-performances/${item.id}` : "/api/me/card-performances", {
      method: item.id ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      setPerformanceError(await readApiMessage(res, "카드 실적 설정 저장에 실패했어요."));
      setPerformanceSavingKey(null);
      return;
    }

    const data = await res.json();
    const saved = data.performance as CardPerformance;
    setPerformanceForms((current) =>
      current.map((formItem, formIndex) =>
        formIndex === index
          ? {
              id: saved.id,
              name: saved.name,
              matchKeyword: saved.matchKeyword,
              resetDay: String(saved.resetDay),
              targetAmount: String(saved.targetAmount),
              note: saved.note ?? "",
              isActive: saved.isActive
            }
          : formItem
      )
    );
    await refreshCards();
    setPerformanceSavingKey(null);
  }

  async function adjustPerformance(item: PerformanceFormState, mode: "add" | "subtract") {
    if (!item.id) {
      setPerformanceError("먼저 카드 실적 설정을 저장해 주세요.");
      return;
    }
    const draft = adjustmentDrafts[item.id] ?? { amount: "", memo: "" };
    setPerformanceSavingKey(`${item.id}-${mode}`);
    setPerformanceError(null);

    const res = await fetch(`/api/me/card-performances/${item.id}/entries`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        amount: Number(draft.amount || 0),
        memo: draft.memo,
        mode
      })
    });

    if (!res.ok) {
      setPerformanceError(await readApiMessage(res, "수기 조정에 실패했어요."));
      setPerformanceSavingKey(null);
      return;
    }

    setAdjustmentDrafts((current) => ({ ...current, [item.id!]: { amount: "", memo: "" } }));
    await refreshCards();
    setPerformanceSavingKey(null);
  }

  async function recoverSmsText(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRecoverSaving(true);
    setRecoverMessage(null);
    setRecoverError(null);

    try {
      const res = await fetch("/api/me/recover-sms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          raw_text: recoverRawText,
          card_id: recoverCardId || undefined
        })
      });

      if (!res.ok) {
        setRecoverError(await readApiMessage(res, "문자 반영에 실패했어요."));
        return;
      }

      const data = await res.json();
      setRecoverMessage(data.duplicate ? "이미 반영된 문자예요. 중복 저장하지 않았습니다." : `${data.card_name}에 반영했어요.`);
      setRecoverRawText("");
      await refreshCards();
    } catch {
      setRecoverError("네트워크 연결이 불안정해요. 연결을 확인한 뒤 다시 시도해 주세요.");
    } finally {
      setRecoverSaving(false);
    }
  }

  async function addManualTransaction() {
    if (!txModalCard) return;
    setTxError(null);

    const res = await fetch("/api/me/transactions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        card_id: txModalCard.id,
        amount: Number(manualAmount),
        memo: manualMemo,
        is_cancel: manualIsCancel
      })
    });

    if (!res.ok) {
      setTxError(await readApiMessage(res, "수동 내역 추가에 실패했어요."));
      return;
    }

    setManualMemo("");
    setManualAmount("");
    setManualIsCancel(false);
    await loadTransactions(txModalCard);
    await refreshCards();
  }

  async function setExcluded(transactionId: string, excluded: boolean) {
    if (!txModalCard) return;
    setTxError(null);

    const res = await fetch(`/api/me/transactions/${transactionId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ is_excluded: excluded })
    });

    if (!res.ok) {
      setTxError("합산 제외 상태를 바꾸지 못했어요.");
      return;
    }

    await loadTransactions(txModalCard);
    await refreshCards();
  }

  const moveTargetOptions = txModalCard
    ? cards.filter((card) => card.isActive && card.id !== txModalCard.id)
    : [];
  const selectedTransactions = transactions.filter((tx) => selectedTransactionIds.includes(tx.id));
  const selectedNetAmount = selectedTransactions.reduce((sum, tx) => sum + (tx.isCancel ? -tx.amount : tx.amount), 0);
  const transactionGroups = transactions.reduce<Array<{ label: string; items: Transaction[] }>>((groups, transaction) => {
    const sourceDate = transaction.approvedAt ?? transaction.createdAt;
    const label = formatTransactionGroupLabel(sourceDate);
    const lastGroup = groups[groups.length - 1];
    if (!lastGroup || lastGroup.label !== label) {
      groups.push({ label, items: [transaction] });
      return groups;
    }
    lastGroup.items.push(transaction);
    return groups;
  }, []);

  function openMoveModal(transactionId: string) {
    if (!txModalCard || moveTargetOptions.length === 0) return;
    setTxError(null);
    setMoveTargetCardId("");
    setMoveDraft({
      transactionIds: [transactionId],
      currentCardName: txModalCard.name
    });
  }

  function openBulkMoveModal() {
    if (!txModalCard || moveTargetOptions.length === 0 || selectedTransactionIds.length === 0) return;
    setTxError(null);
    setMoveTargetCardId("");
    setMoveDraft({
      transactionIds: selectedTransactionIds,
      currentCardName: txModalCard.name
    });
  }

  function closeMoveModal() {
    setMoveDraft(null);
    setMoveTargetCardId("");
    setMoveSaving(false);
  }

  function openMemoModal(transaction: Transaction) {
    setTxError(null);
    setMemoDraft({
      transactionId: transaction.id,
      rawText: transaction.rawText || "내역 없음",
      value: transaction.memo ?? ""
    });
  }

  function closeMemoModal() {
    setMemoDraft(null);
    setMemoSaving(false);
  }

  async function saveMemo() {
    if (!txModalCard || !memoDraft) return;
    setMemoSaving(true);
    setTxError(null);

    const res = await fetch(`/api/me/transactions/${memoDraft.transactionId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ memo: memoDraft.value })
    });

    if (!res.ok) {
      setMemoSaving(false);
      setTxError(await readApiMessage(res, "메모 저장에 실패했어요."));
      return;
    }

    closeMemoModal();
    await loadTransactions(txModalCard);
  }

  async function moveTransaction() {
    if (!txModalCard || !moveDraft || !moveTargetCardId || moveDraft.transactionIds.length === 0) return;
    setMoveSaving(true);
    setTxError(null);

    for (const transactionId of moveDraft.transactionIds) {
      const res = await fetch(`/api/me/transactions/${transactionId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ card_id: moveTargetCardId })
      });

      if (!res.ok) {
        setMoveSaving(false);
        setTxError(await readApiMessage(res, "예산 항목 이동에 실패했어요."));
        return;
      }
    }

    closeMoveModal();
    await loadTransactions(txModalCard);
    await refreshCards();
  }

  function toggleTransactionSelection(transactionId: string, checked: boolean) {
    setSelectedTransactionIds((current) => {
      if (checked) return Array.from(new Set([...current, transactionId]));
      return current.filter((id) => id !== transactionId);
    });
  }

  return (
    <>
      <section className="card-dashboard">
        {error ? <div className="dashboard-message error">{error}</div> : null}

        <div className="cards-grid">
          {loading ? (
            <div className="empty-state">불러오는 중...</div>
          ) : cards.length === 0 ? (
            <div className="empty-state">등록된 항목이 없습니다.</div>
          ) : (
            cards.map((card) => {
              const monthlyTotal = card.summary?.monthlyTotal ?? 0;
              const totalLimit = getTotalLimit(card);
              const remainingLimit = card.summary?.remainingLimit ?? totalLimit;
              const progress = getProgress(card);
              const progressText = `${Math.round(progress)}%`;
              const isExceeded = remainingLimit < 0;
              const keywords = splitKeywords(card.matchKeywords);
              const cycleDetails = getCycleDetails(card);
              const periodProgressText = `${Math.round(cycleDetails.elapsedPercent)}%`;
              const spendStatus = getSpendStatus(progress, cycleDetails.elapsedPercent);
              const remainingSuffix = isExceeded ? "초과" : "남았음";
              const usageBarLabel = `사용 ${formatCurrency(monthlyTotal)} / 한도 ${formatCurrency(totalLimit)} · ${progressText}`;
              const periodBarLabel = `${cycleDetails.rangeLabel} · ${periodProgressText} 경과 · ${spendStatus}`;

              return (
                <article className={`glass-card budget-card ${card.isActive ? "" : "inactive"}`} key={card.id}>
                  <div className="card-top">
                    <div className="budget-card-headline">
                      <div className="card-title">{card.name}</div>
                      {card.isActive ? null : <div className="card-subline inactive">중지됨</div>}
                    </div>
                    <div className="card-actions">
                      <button type="button" onClick={() => void loadTransactions(card)}>
                        내역
                      </button>
                      <button type="button" onClick={() => openEditModal(card)}>
                        수정
                      </button>
                    </div>
                  </div>

                  <div className="limit-info">
                    <div className={`limit-value ${isExceeded ? "exceeded" : ""}`}>
                      {formatCurrency(remainingLimit)}
                      <span className="limit-value-suffix">{remainingSuffix}</span>
                    </div>
                  </div>

                  <div className="status-stack">
                    <div className={`status-bar status-bar-usage ${progress > 85 ? "warning" : ""}`}>
                      <div
                        className={`status-bar-fill status-bar-fill-usage ${progress > 85 ? "warning" : ""}`}
                        style={{ width: `${progress}%` }}
                      />
                      <div className="status-bar-content">
                        <span>{usageBarLabel}</span>
                      </div>
                    </div>
                    <div className="status-bar status-bar-period">
                      <div className="status-bar-fill status-bar-fill-period" style={{ width: `${cycleDetails.elapsedPercent}%` }} />
                      <div className="status-bar-content">
                        <span>{periodBarLabel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="keyword-row">
                    <span>인식 키워드</span>
                    <div className="keyword-content">
                      <div className="budget-keyword-list">
                        {keywords.length > 0 ? (
                          keywords.map((keyword) => (
                            <span className="keyword-tag" key={keyword}>
                              {keyword}
                            </span>
                          ))
                        ) : (
                          <span className="keyword-empty">키워드 없음</span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="add-card-slot budget-toolbar">
          <button className="secondary-btn" type="button" onClick={openRecoverModal}>
            누락 문자 반영
          </button>
          <button className="primary-btn" type="button" onClick={openCreateModal}>
            + 새 항목 추가
          </button>
        </div>

        <section className="performance-section" aria-label="카드 실적">
          <div className="performance-section-head">
            <div>
              <h2>카드 실적</h2>
            </div>
          </div>

          {performances.filter((performance) => performance.isActive).length === 0 ? (
            <div className="performance-empty">
              설정 탭에서 카드 실적을 추가하면 카드 혜택 실적을 연결해 볼 수 있어요.
            </div>
          ) : (
            <div className="performance-grid">
              {performances
                .filter((performance) => performance.isActive)
                .map((performance) => {
                  const currentAmount = performance.summary?.currentAmount ?? 0;
                  const targetAmount = performance.targetAmount;
                  const progress = performance.summary?.progress ?? 0;
                  const remainingAmount = performance.summary?.remainingAmount ?? Math.max(targetAmount - currentAmount, 0);
                  const achieved = targetAmount > 0 && currentAmount >= targetAmount;
                  const shouldShowKeyword = performance.name.trim() !== performance.matchKeyword.trim();
                  const remainsLabel = achieved ? "실적 달성" : `${formatCurrency(remainingAmount)} 부족`;

                  return (
                    <article className="performance-card" key={performance.id}>
                      <div className="performance-card-top">
                        <div>
                          <strong>{performance.name}</strong>
                          {shouldShowKeyword ? <span>{performance.matchKeyword}</span> : null}
                        </div>
                        <button type="button" onClick={() => openPerformanceModalForPerformance(performance)}>
                          설정
                        </button>
                      </div>
                      <div className="performance-meta-line">
                        <span className="performance-remains">{remainsLabel}</span>
                        <span className="performance-progress">{targetAmount > 0 ? `${Math.round(progress)}% 달성` : "목표 없음"}</span>
                      </div>
                      <div className="performance-bar" aria-label={`${Math.round(progress)}% 달성`}>
                        <div className={`performance-bar-fill ${achieved ? "achieved" : ""}`} style={{ width: `${progress}%` }} />
                        <span>
                          사용 {formatCurrency(currentAmount)} / 목표 {formatCurrency(targetAmount)}
                        </span>
                      </div>
                    </article>
                  );
                })}
            </div>
          )}
        </section>
      </section>

      <div className={`modal-overlay ${recoverModalOpen ? "active" : ""}`} aria-hidden={!recoverModalOpen}>
        <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="recover-modal-title">
          <div className="modal-header">
            <h2 id="recover-modal-title">누락 문자 반영</h2>
            <button className="close-btn" type="button" onClick={closeRecoverModal} aria-label="닫기">
              ×
            </button>
          </div>

          <form className="recover-form" onSubmit={(event) => void recoverSmsText(event)}>
            <p className="recover-guide">
              단축어가 네트워크 문제로 실패했다면 카드 승인 문자를 그대로 붙여넣어 복구할 수 있어요.
            </p>
            <label className="form-group">
              <span>반영할 항목</span>
              <select value={recoverCardId} onChange={(event) => setRecoverCardId(event.target.value)}>
                <option value="">자동 매칭</option>
                {cards
                  .filter((card) => card.isActive)
                  .map((card) => (
                    <option value={card.id} key={card.id}>
                      {card.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="form-group">
              <span>승인 문자</span>
              <textarea
                className="recover-textarea"
                value={recoverRawText}
                onChange={(event) => setRecoverRawText(event.target.value)}
                placeholder={"[Web발신]\n신한카드(017) 승인 김*셉 12,500원(일시불)05/03 12:30 ..."}
                required
              />
            </label>

            {recoverMessage ? <div className="dashboard-message success">{recoverMessage}</div> : null}
            {recoverError ? <div className="dashboard-message error">{recoverError}</div> : null}

            <div className="modal-actions">
              <button className="secondary-btn" type="button" onClick={closeRecoverModal}>
                닫기
              </button>
              <button className="primary-btn" type="submit" disabled={recoverSaving || !recoverRawText.trim()}>
                {recoverSaving ? "반영 중..." : "문자 반영"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className={`modal-overlay ${cardModalOpen ? "active" : ""}`} aria-hidden={!cardModalOpen}>
        <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="card-modal-title">
          <div className="modal-header">
            <h2 id="card-modal-title">{editingCard ? "항목 설정 변경" : "새 항목 등록"}</h2>
            <button className="close-btn" type="button" onClick={closeCardModal} aria-label="닫기">
              ×
            </button>
          </div>

          <form onSubmit={(event) => void saveCard(event)}>
            <label className="form-group">
              <span>항목명</span>
              <input
                value={form.name}
                onChange={(event) => updateForm("name", event.target.value)}
                placeholder="예: 식비, 의류·잡화"
                required
              />
            </label>

            <label className="form-group">
              <span>기본 사용 한도액 (원)</span>
              <input
                type="number"
                min="0"
                value={form.monthlyLimit}
                onChange={(event) => updateForm("monthlyLimit", event.target.value)}
                required
              />
            </label>

            <label className="form-group">
              <span>추가 한도 (원) - 이번 기간만 적용</span>
              <input
                type="number"
                min="0"
                value={form.additionalLimit}
                onChange={(event) => updateForm("additionalLimit", event.target.value)}
              />
            </label>

            <label className="form-group">
              <span>한도 리셋 주기</span>
              <select value={form.resetCycle} onChange={(event) => updateForm("resetCycle", event.target.value)}>
                <option value="monthly">월별</option>
                <option value="yearly">연간</option>
              </select>
            </label>

            {form.resetCycle === "yearly" ? (
              <label className="form-group">
                <span>리셋 월</span>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={form.resetMonth}
                  onChange={(event) => updateForm("resetMonth", event.target.value)}
                  required
                />
              </label>
            ) : null}

            <label className="form-group">
              <span>한도 리셋 일자</span>
              <input
                type="number"
                min="1"
                max="31"
                value={form.limitResetDay}
                onChange={(event) => updateForm("limitResetDay", event.target.value)}
                required
              />
            </label>

            <label className="form-group">
              <span className="form-label-row">
                SMS 매칭 키워드 (쉼표 구분)
                <button
                  className="inline-config-btn"
                  type="button"
                  onClick={openPerformanceModalFromCurrentForm}
                  disabled={splitKeywords(form.matchKeywords).length === 0}
                >
                  카드별 실적 설정
                </button>
              </span>
              <input
                value={form.matchKeywords}
                onChange={(event) => updateForm("matchKeywords", event.target.value)}
                placeholder="예: 신한(560), 카카오페이"
              />
              <em className="form-hint">
                예산 항목 인식은 그대로 쓰고, 각 키워드별 카드 실적은 오른쪽 설정에서 따로 관리합니다.
              </em>
            </label>

            <label className="form-group">
              <span>추가 알림 대상 (Telegram Chat ID, 쉼표 구분)</span>
              <input
                value={form.sharedChatIds}
                onChange={(event) => updateForm("sharedChatIds", event.target.value)}
                placeholder="예: 8086365289"
              />
              <em className="form-hint">
                이 항목에서만 기본 알림 대상 외에 추가로 보낼 Chat ID입니다.
              </em>
            </label>

            <div className={`card-modal-footer ${editingCard ? "with-manage" : ""}`}>
              {editingCard ? (
                <div className="manage-actions">
                  <button
                    className="secondary-btn"
                    type="button"
                    onClick={() => void setCardActive(editingCard, !editingCard.isActive)}
                  >
                    {editingCard.isActive ? "중지" : "다시 사용"}
                  </button>
                  <button className="danger-btn" type="button" onClick={() => void permanentlyDeleteCard(editingCard)}>
                    삭제
                  </button>
                </div>
              ) : null}

              <div className="modal-actions">
                <button className="secondary-btn" type="button" onClick={closeCardModal}>
                  취소
                </button>
                <button className="primary-btn" type="submit" disabled={saving || !form.name.trim()}>
                  {saving ? "저장중..." : "저장"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div className={`modal-overlay ${performanceModalOpen ? "active" : ""}`} aria-hidden={!performanceModalOpen}>
        <div className="modal-content performance-modal" role="dialog" aria-modal="true" aria-labelledby="performance-modal-title">
          <div className="modal-header">
            <h2 id="performance-modal-title">{performanceModalTitle}</h2>
            <button className="close-btn" type="button" onClick={closePerformanceModal} aria-label="닫기">
              ×
            </button>
          </div>

          <p className="performance-modal-guide">
            예산 항목과 별개로 카드 혜택 실적을 추적합니다. SMS 키워드가 승인 문자에 포함되면 자동 누적되고, 취소 문자는 차감됩니다.
          </p>

          {performanceError ? <div className="dashboard-message error">{performanceError}</div> : null}

          {performanceForms.length === 0 ? (
            <div className="performance-empty">
              먼저 SMS 매칭 키워드를 입력해 주세요. 예: <strong>신한카드(566), 삼성6453</strong>
            </div>
          ) : (
            <div className="performance-form-list">
              {performanceForms.map((item, index) => {
                const draftKey = item.id ?? item.matchKeyword;
                const draft = adjustmentDrafts[draftKey] ?? { amount: "", memo: "" };
                const savedPerformance = item.id ? performances.find((performance) => performance.id === item.id) : null;
                const currentAmount = savedPerformance?.summary?.currentAmount ?? 0;

                return (
                  <section className="performance-form-card" key={`${item.matchKeyword}-${index}`}>
                    <div className="performance-form-head">
                      <div>
                        <strong>{item.matchKeyword}</strong>
                        <span>이 키워드가 들어간 승인 문자를 카드 실적으로 누적합니다.</span>
                      </div>
                      <label className="performance-active-toggle">
                        <input
                          type="checkbox"
                          checked={item.isActive}
                          onChange={(event) => updatePerformanceForm(index, "isActive", event.target.checked)}
                        />
                        사용
                      </label>
                    </div>

                    <div className="performance-form-grid">
                      <label className="form-group performance-field-name">
                        <span>카드명</span>
                        <input value={item.name} onChange={(event) => updatePerformanceForm(index, "name", event.target.value)} />
                      </label>
                      <label className="form-group performance-field-reset">
                        <span>실적 리셋일</span>
                        <input
                          type="number"
                          min="1"
                          max="31"
                          value={item.resetDay}
                          onChange={(event) => updatePerformanceForm(index, "resetDay", event.target.value)}
                        />
                      </label>
                      <label className="form-group performance-field-target">
                        <span>목표실적금액</span>
                        <input
                          type="number"
                          min="0"
                          value={item.targetAmount}
                          onChange={(event) => updatePerformanceForm(index, "targetAmount", event.target.value)}
                        />
                      </label>
                      <label className="form-group performance-field-note">
                        <span>메모</span>
                        <input
                          value={item.note}
                          onChange={(event) => updatePerformanceForm(index, "note", event.target.value)}
                          placeholder="예: 전월 실적 제외 항목 주의"
                        />
                      </label>
                    </div>

                    {item.id ? (
                      <div className="performance-adjust-box">
                        <div className="performance-adjust-current">
                          현재 반영 실적 <strong>{formatCurrency(currentAmount)}</strong>
                        </div>
                        <div className="performance-adjust-form">
                          <input
                            type="number"
                            min="1"
                            value={draft.amount}
                            onChange={(event) => updateAdjustmentDraft(draftKey, "amount", event.target.value)}
                            placeholder="조정 금액"
                          />
                          <input
                            value={draft.memo}
                            onChange={(event) => updateAdjustmentDraft(draftKey, "memo", event.target.value)}
                            placeholder="사유"
                          />
                          <button
                            className="secondary-btn"
                            type="button"
                            onClick={() => void adjustPerformance(item, "subtract")}
                            disabled={!draft.amount || performanceSavingKey === `${item.id}-subtract`}
                          >
                            차감
                          </button>
                          <button
                            className="primary-btn"
                            type="button"
                            onClick={() => void adjustPerformance(item, "add")}
                            disabled={!draft.amount || performanceSavingKey === `${item.id}-add`}
                          >
                            추가
                          </button>
                        </div>
                      </div>
                    ) : null}

                    <div className="performance-form-actions">
                      <button
                        className="primary-btn"
                        type="button"
                        onClick={() => void savePerformance(index)}
                        disabled={performanceSavingKey === (item.id ?? item.matchKeyword)}
                      >
                        {performanceSavingKey === (item.id ?? item.matchKeyword) ? "저장 중..." : item.id ? "설정 저장" : "실적 설정 만들기"}
                      </button>
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className={`modal-overlay ${txModalCard ? "active" : ""}`} aria-hidden={!txModalCard}>
        <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="tx-modal-title">
          <div className="modal-header">
            <h2 id="tx-modal-title">{txModalCard ? `${txModalCard.name} 이번 기간 내역` : "결제 내역"}</h2>
            <button className="close-btn" type="button" onClick={closeTxModal} aria-label="닫기">
              ×
            </button>
          </div>

          <div className="manual-add-form">
            <input
              value={manualMemo}
              onChange={(event) => setManualMemo(event.target.value)}
              placeholder="내용 (예: 현금결제)"
            />
            <input
              type="number"
              min="1"
              value={manualAmount}
              onChange={(event) => setManualAmount(event.target.value)}
              placeholder="금액"
            />
            <label className="manual-cancel-label">
              <input
                type="checkbox"
                checked={manualIsCancel}
                onChange={(event) => setManualIsCancel(event.target.checked)}
              />
              취소
            </label>
            <button className="primary-btn" type="button" onClick={() => void addManualTransaction()} disabled={!manualAmount}>
              추가
            </button>
          </div>

          {txError ? <div className="dashboard-message error">{txError}</div> : null}
          <div className="tx-selection-bar">
            <span>선택한 결제 {selectedTransactionIds.length}건</span>
            <strong>{formatCurrency(selectedNetAmount)}</strong>
          </div>

          <div className="tx-list">
            {txLoading ? (
              <div className="empty-state">불러오는 중...</div>
            ) : transactions.length === 0 ? (
              <div className="empty-state">결제 내역이 없습니다.</div>
            ) : (
              transactionGroups.map((group) => (
                <section className="tx-group" key={group.label}>
                  <div className="tx-group-label">{group.label}</div>
                  {group.items.map((tx) => (
                    <div className={`tx-item ${tx.isExcluded ? "excluded" : ""}`} key={tx.id}>
                      <div className="tx-header">
                        <span className="tx-header-left">
                          <input
                            type="checkbox"
                            checked={selectedTransactionIds.includes(tx.id)}
                            onChange={(event) => toggleTransactionSelection(tx.id, event.target.checked)}
                            aria-label="결제 선택"
                          />
                          {formatDate(tx.approvedAt ?? tx.createdAt)}
                        </span>
                        <div className="tx-actions">
                          <button className="tx-memo-btn" type="button" onClick={() => openMemoModal(tx)}>
                            메모
                          </button>
                          <button className="tx-move-btn" type="button" onClick={() => openMoveModal(tx.id)} disabled={moveTargetOptions.length === 0}>
                            이동
                          </button>
                          <button
                            className={`tx-toggle-btn ${tx.isExcluded ? "restore" : ""}`}
                            type="button"
                            onClick={() => void setExcluded(tx.id, !tx.isExcluded)}
                          >
                            {tx.isExcluded ? "포함하기" : "제외하기"}
                          </button>
                        </div>
                      </div>
                      <div className="tx-body">
                        <div className="tx-raw">
                          {tx.smsMatchedKeyword ? <span className="tx-keyword">SMS {tx.smsMatchedKeyword}</span> : null}
                          {tx.isCancel ? <span className="tx-cancel">[취소] </span> : null}
                          {tx.rawText || "내역 없음"}
                          {tx.memo ? <div className="tx-memo">메모: {tx.memo}</div> : null}
                        </div>
                        <div className={`tx-amount ${tx.isCancel ? "cancel" : ""}`}>
                          {tx.isCancel ? "+" : ""}
                          {formatCurrency(tx.amount)}
                        </div>
                      </div>
                    </div>
                  ))}
                </section>
              ))
            )}
          </div>

          {selectedTransactionIds.length > 0 ? (
            <div className="tx-selection-action-bar">
              <div>
                <span>선택 {selectedTransactionIds.length}건</span>
                <strong>{formatCurrency(selectedNetAmount)}</strong>
              </div>
              <button className="primary-btn" type="button" onClick={openBulkMoveModal} disabled={moveTargetOptions.length === 0}>
                선택 이동
              </button>
            </div>
          ) : null}

          {periodSnapshots.length > 0 ? (
            <section className="snapshot-section" aria-label="지난 기간 요약">
              <h3>지난 기간 요약</h3>
              <div className="snapshot-list">
                {periodSnapshots.map((snapshot) => (
                  <div className="snapshot-item" key={snapshot.id}>
                    <div>
                      <strong>{formatPeriodRange(snapshot.cycleStart, snapshot.cycleEnd)}</strong>
                      <span>
                        한도 {formatCurrency(snapshot.totalLimit)} · 사용 {formatCurrency(snapshot.usedAmount)}
                      </span>
                    </div>
                    {snapshot.additionalLimit > 0 ? <em>추가 {formatCurrency(snapshot.additionalLimit)}</em> : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>

      {moveDraft ? (
        <div className="modal-overlay active" onClick={closeMoveModal}>
          <div className="modal-content move-modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2>예산 항목 이동</h2>
              <button className="close-btn" type="button" onClick={closeMoveModal}>
                ×
              </button>
            </div>
            <div className="move-modal-copy">
              <strong>{moveDraft.currentCardName}</strong>
              <span>
                {moveDraft.transactionIds.length > 1
                  ? `선택한 ${moveDraft.transactionIds.length}건을 다른 예산 항목으로 옮깁니다. 카드 실적은 그대로 유지됩니다.`
                  : "이 결제건만 다른 예산 항목으로 옮깁니다. 카드 실적은 그대로 유지됩니다."}
              </span>
            </div>
            <div className="form-group">
              <span>이동할 예산 항목</span>
              <select value={moveTargetCardId} onChange={(event) => setMoveTargetCardId(event.target.value)}>
                <option value="">예산 항목 선택</option>
                {moveTargetOptions.map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="move-modal-note">
              이동하면 해당 건은 새 예산 항목에 합산되고, 현재 예산에서는 빠집니다.
            </div>
            <div className="modal-actions">
              <button className="secondary-btn" type="button" onClick={closeMoveModal} disabled={moveSaving}>
                취소
              </button>
              <button className="primary-btn" type="button" onClick={() => void moveTransaction()} disabled={!moveTargetCardId || moveSaving}>
                {moveSaving ? "이동 중..." : "이동 완료"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {memoDraft ? (
        <div className="modal-overlay active" onClick={closeMemoModal}>
          <div className="modal-content move-modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2>결제 메모</h2>
              <button className="close-btn" type="button" onClick={closeMemoModal}>
                ×
              </button>
            </div>
            <div className="move-modal-copy">
              <strong>결제 내용</strong>
              <span>{memoDraft.rawText}</span>
            </div>
            <div className="form-group">
              <span>메모</span>
              <textarea
                rows={4}
                value={memoDraft.value}
                onChange={(event) => setMemoDraft((current) => (current ? { ...current, value: event.target.value } : current))}
                placeholder="예: 실제로는 경조사비 지출"
              />
            </div>
            <div className="move-modal-note">최대 300자까지 저장됩니다.</div>
            <div className="modal-actions">
              <button className="secondary-btn" type="button" onClick={closeMemoModal} disabled={memoSaving}>
                취소
              </button>
              <button className="primary-btn" type="button" onClick={() => void saveMemo()} disabled={memoSaving}>
                {memoSaving ? "저장 중..." : "저장"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
