"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

export default function MobilePublicNav() {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function closeMenu() {
      if (!detailsRef.current) return;
      detailsRef.current.open = false;
    }

    function handlePointerDown(event: PointerEvent) {
      const menu = detailsRef.current;
      if (!menu?.open) return;
      const target = event.target;
      if (target instanceof Node && !menu.contains(target)) closeMenu();
    }

    function handleEscKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeMenu();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscKey);
    };
  }, []);

  function closeMenu() {
    if (!detailsRef.current) return;
    detailsRef.current.open = false;
  }

  return (
    <details ref={detailsRef} className="mobile-public-nav">
      <summary aria-label="메뉴 열기">
        <span>메뉴</span>
        <span aria-hidden>☰</span>
      </summary>
      <div className="mobile-public-nav-layer">
        <Link href="/#how" onClick={closeMenu}>
          동작 방식
        </Link>
        <Link href="/#setup" onClick={closeMenu}>
          설정 가이드
        </Link>
        <Link href="/updates" onClick={closeMenu}>
          UPDATED
        </Link>
        <Link href="/privacy" onClick={closeMenu}>
          개인정보
        </Link>
        <Link className="primary" href="/login" onClick={closeMenu}>
          로그인
        </Link>
      </div>
    </details>
  );
}
