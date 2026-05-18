"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";

type Message = {
  type: "success" | "error";
  text: string;
};

async function readJsonMessage(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => null);
  return typeof data?.message === "string" || typeof data?.error === "string"
    ? data.message ?? data.error
    : fallback;
}

export function LoginForm({ initialMessage }: { initialMessage?: Message | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<Message | null>(initialMessage ?? null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      setMessage({ type: "error", text: await readJsonMessage(response, "로그인에 실패했어요.") });
      setLoading(false);
      return;
    }

    router.push("/app");
    router.refresh();
  }

  return (
    <form className="auth-form" onSubmit={(event) => void submit(event)}>
      {message ? <div className={`auth-message ${message.type}`}>{message.text}</div> : null}
      <label className="auth-input-label">
        이메일
        <input
          className="input"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label className="auth-input-label">
        비밀번호
        <input
          className="input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>
      <button className="btn primary auth-main-button" type="submit" disabled={loading}>
        {loading ? "로그인 중…" : "로그인"}
      </button>
      <div className="auth-link-row">
        <Link href="/signup">이메일로 가입하기</Link>
        <Link href="/forgot-password">비밀번호 재설정</Link>
      </div>
    </form>
  );
}

export function SignupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    if (password !== passwordConfirm) {
      setMessage({ type: "error", text: "비밀번호 확인이 일치하지 않아요." });
      return;
    }
    if (!privacyConsent) {
      setMessage({ type: "error", text: "개인정보 최소 수집 안내에 동의해 주세요." });
      return;
    }

    setLoading(true);
    const response = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, name, password, invite_code: inviteCode, privacy_consent: privacyConsent })
    });

    if (!response.ok) {
      setMessage({ type: "error", text: await readJsonMessage(response, "가입에 실패했어요.") });
      setLoading(false);
      return;
    }

    router.push("/app");
    router.refresh();
    setLoading(false);
  }

  return (
    <form className="auth-form" onSubmit={(event) => void submit(event)}>
      {message ? <div className={`auth-message ${message.type}`}>{message.text}</div> : null}
      <label className="auth-input-label">
        이메일
        <input
          className="input"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label className="auth-input-label">
        이름 또는 닉네임
        <input
          className="input"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="선택 입력"
        />
      </label>
      <label className="auth-input-label">
        초대코드
        <input
          className="input"
          type="text"
          autoComplete="off"
          value={inviteCode}
          onChange={(event) => setInviteCode(event.target.value)}
          placeholder="초대받은 코드가 있을 때만 가입할 수 있어요"
          required
        />
      </label>
      <label className="auth-input-label">
        비밀번호
        <input
          className="input"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>
      <label className="auth-input-label">
        비밀번호 확인
        <input
          className="input"
          type="password"
          autoComplete="new-password"
          value={passwordConfirm}
          onChange={(event) => setPasswordConfirm(event.target.value)}
          required
        />
      </label>
      <label className="auth-consent-row">
        <input
          type="checkbox"
          checked={privacyConsent}
          onChange={(event) => setPrivacyConsent(event.target.checked)}
          required
        />
        <span>
          카드번호 전체나 가맹점 원문 대신, 예산 반영에 필요한 최소 정보만 저장해요.{" "}
          <Link href="/privacy">개인정보처리방침</Link>에 동의합니다.
        </span>
      </label>
      <button className="btn primary auth-main-button" type="submit" disabled={loading}>
        {loading ? "가입 중…" : "가입하고 시작하기"}
      </button>
      <div className="auth-link-row">
        <Link href="/login">이미 계정이 있어요</Link>
      </div>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    const response = await fetch("/api/auth/password-reset/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email })
    });

    setMessage({
      type: response.ok ? "success" : "error",
      text: await readJsonMessage(response, "가입된 이메일이면 비밀번호 재설정 메일을 보냈어요.")
    });
    setLoading(false);
  }

  return (
    <form className="auth-form" onSubmit={(event) => void submit(event)}>
      {message ? <div className={`auth-message ${message.type}`}>{message.text}</div> : null}
      <label className="auth-input-label">
        가입 이메일
        <input
          className="input"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <button className="btn primary auth-main-button" type="submit" disabled={loading}>
        {loading ? "전송 중…" : "재설정 메일 받기"}
      </button>
      <div className="auth-link-row">
        <Link href="/login">로그인으로 돌아가기</Link>
      </div>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    if (password !== passwordConfirm) {
      setMessage({ type: "error", text: "비밀번호 확인이 일치하지 않아요." });
      return;
    }

    setLoading(true);
    const response = await fetch("/api/auth/password-reset/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, password })
    });

    if (!response.ok) {
      setMessage({ type: "error", text: await readJsonMessage(response, "비밀번호 재설정에 실패했어요.") });
      setLoading(false);
      return;
    }

    router.push("/app");
    router.refresh();
  }

  return (
    <form className="auth-form" onSubmit={(event) => void submit(event)}>
      {message ? <div className={`auth-message ${message.type}`}>{message.text}</div> : null}
      <label className="auth-input-label">
        새 비밀번호
        <input
          className="input"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>
      <label className="auth-input-label">
        새 비밀번호 확인
        <input
          className="input"
          type="password"
          autoComplete="new-password"
          value={passwordConfirm}
          onChange={(event) => setPasswordConfirm(event.target.value)}
          required
        />
      </label>
      <button className="btn primary auth-main-button" type="submit" disabled={loading || !token}>
        {loading ? "변경 중…" : "새 비밀번호 설정"}
      </button>
    </form>
  );
}
