"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";

import DeleteAccountButton from "@/components/DeleteAccountButton";

async function readJsonMessage(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => null);
  return typeof data?.message === "string" || typeof data?.error === "string"
    ? data.message ?? data.error
    : fallback;
}

export default function PolicyConsentGate({
  email,
  policyVersion
}: {
  email: string | null;
  policyVersion: string;
}) {
  const router = useRouter();
  const [agree, setAgree] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!agree) {
      setMessage("계속 이용하려면 개정 약관과 개인정보처리방침에 동의해 주세요.");
      return;
    }

    setLoading(true);
    setMessage(null);
    const response = await fetch("/api/me/policy-consent", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ agree: true })
    });

    if (!response.ok) {
      setMessage(await readJsonMessage(response, "동의 저장에 실패했어요."));
      setLoading(false);
      return;
    }

    router.refresh();
  }

  return (
    <div className="auth-page policy-consent-page">
      <section className="auth-card policy-consent-card">
        <div className="landing-eyebrow">개인 운영 베타 전환 안내</div>
        <h1>씀씀이는 초대 기반 개인 베타로 운영됩니다.</h1>
        <p>
          현재 씀씀이는 적극 공개 서비스가 아니라 개인이 운영하는 생활 예산 보조 도구입니다. 카드사·금융기관
          공식 서비스가 아니며, 카드 승인 문자에서 예산 반영에 필요한 최소 정보만 저장합니다.
        </p>
        <div className="policy-summary-list">
          <div>
            <strong>저장 정보</strong>
            <span>이메일, 예산 설정, 금액, 승인 시각, 카드 식별 라벨, 메모, 선택 알림 정보</span>
          </div>
          <div>
            <strong>저장하지 않는 정보</strong>
            <span>SMS 원문 전체, 가맹점명 원문, 카드번호 전체, 카드사 로그인 정보</span>
          </div>
          <div>
            <strong>이용 성격</strong>
            <span>예산 관리 참고용이며 카드 청구액·혜택 실적의 최종 기준은 카드사 공식 정보입니다.</span>
          </div>
        </div>
        <form className="auth-form" onSubmit={(event) => void submit(event)}>
          {message ? <div className="auth-message error">{message}</div> : null}
          <label className="auth-consent-row">
            <input type="checkbox" checked={agree} onChange={(event) => setAgree(event.target.checked)} required />
            <span>
              개정 <Link href="/terms">이용약관</Link>과 <Link href="/privacy">개인정보처리방침</Link>을 확인했고,
              개인 운영 베타 서비스로 계속 이용하는 데 동의합니다.
            </span>
          </label>
          <button className="btn primary auth-main-button" type="submit" disabled={loading}>
            {loading ? "저장 중…" : "동의하고 계속 사용"}
          </button>
        </form>
        <div className="policy-consent-foot">
          <span>{email ?? "현재 계정"} · {policyVersion}</span>
          <DeleteAccountButton />
        </div>
      </section>
    </div>
  );
}
