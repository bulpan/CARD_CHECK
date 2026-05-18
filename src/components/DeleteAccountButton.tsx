"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteAccountButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function removeAccount() {
    const firstConfirm = window.confirm("정말 탈퇴할까요? 탈퇴하면 계정 정보와 예산/내역/설정 데이터가 삭제됩니다.");
    if (!firstConfirm) return;

    const secondConfirm = window.confirm("삭제된 데이터는 복구할 수 없습니다. 계속 진행할까요?");
    if (!secondConfirm) return;

    setLoading(true);
    setError(null);

    const response = await fetch("/api/auth/delete-account", {
      method: "DELETE"
    }).catch(() => null);

    if (!response?.ok) {
      setLoading(false);
      setError("탈퇴 처리에 실패했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div className="delete-account-block">
      <button
        className="btn danger settings-small-btn"
        type="button"
        onClick={() => {
          void removeAccount();
        }}
        disabled={loading}
      >
        {loading ? "탈퇴 처리 중..." : "회원 탈퇴"}
      </button>
      {error ? <p className="error-text">{error}</p> : null}
    </div>
  );
}
