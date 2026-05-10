"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

const VISITOR_ID_KEY = "sseum_sseum_visitor_id";

function getVisitorId(): string {
  const stored = window.localStorage.getItem(VISITOR_ID_KEY);
  if (stored) return stored;

  const nextId =
    typeof window.crypto?.randomUUID === "function"
      ? window.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  window.localStorage.setItem(VISITOR_ID_KEY, nextId);
  return nextId;
}

export default function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const query = searchParams.toString();
    const path = query ? `${pathname}?${query}` : pathname;
    const payload = JSON.stringify({
      path,
      referrer: document.referrer || null,
      visitor_id: getVisitorId()
    });

    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/analytics/page-view", new Blob([payload], { type: "application/json" }));
      return;
    }

    void fetch("/api/analytics/page-view", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: payload,
      keepalive: true
    }).catch(() => undefined);
  }, [pathname, searchParams]);

  return null;
}
