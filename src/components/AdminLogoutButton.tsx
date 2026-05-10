"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminLogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <button className="btn admin-logout-btn" type="button" onClick={() => void logout()} disabled={loading}>
      {loading ? "로그아웃 중" : "로그아웃"}
    </button>
  );
}
