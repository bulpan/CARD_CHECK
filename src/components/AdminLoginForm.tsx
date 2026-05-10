"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";

type Message = {
  type: "error" | "success";
  text: string;
};

async function readJsonMessage(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => null);
  return typeof data?.message === "string" || typeof data?.error === "string"
    ? data.message ?? data.error
    : fallback;
}

export default function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    if (!response.ok) {
      setMessage({ type: "error", text: await readJsonMessage(response, "어드민 로그인에 실패했어요.") });
      setLoading(false);
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  return (
    <form className="auth-form" onSubmit={(event) => void submit(event)}>
      {message ? <div className={`auth-message ${message.type}`}>{message.text}</div> : null}
      <label className="auth-input-label">
        어드민 이메일
        <input
          className="input"
          type="email"
          autoComplete="email"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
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
        {loading ? "확인 중…" : "어드민 로그인"}
      </button>
    </form>
  );
}
