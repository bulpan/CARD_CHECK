"use client";

import { useRouter } from "next/navigation";

export default function SignOutButton() {
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/");
    router.refresh();
  }

  return (
    <button
      className="btn danger settings-small-btn"
      type="button"
      onClick={() => {
        void signOut();
      }}
    >
      로그아웃
    </button>
  );
}
