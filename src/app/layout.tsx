import "./globals.css";

import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import { Suspense } from "react";

import { getCurrentUser } from "@/server/auth";
import AppNavControls from "@/components/AppNavControls";
import MobilePublicNav from "@/components/MobilePublicNav";
import PageViewTracker from "@/components/PageViewTracker";
import ThemeSwitchButton from "@/components/ThemeSwitchButton";

const appUrl = process.env.APP_URL || "https://card.carrera74.com";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "씀씀이",
  applicationName: "씀씀이",
  description: "식비·쇼핑·생활비처럼 내가 정한 항목별 예산을 자동으로 모으고, 필요할 때만 알림을 받는 서비스",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }]
  },
  appleWebApp: {
    capable: true,
    title: "씀씀이",
    statusBarStyle: "default"
  },
  formatDetection: {
    telephone: false
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2f6f5e"
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const loggedIn = Boolean(user);
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const brandHref = loggedIn ? "/app" : "/";

  return (
    <html lang="ko" suppressHydrationWarning>
      <body>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(() => {
  try {
    const key = "sseum_theme";
    const value = localStorage.getItem(key);
    const root = document.documentElement;
    if (value === "dark" || value === "light") {
      root.setAttribute("data-theme", value);
    } else {
      root.removeAttribute("data-theme");
    }
  } catch {}
})();`
          }}
        />
        <Suspense fallback={null}>
          <PageViewTracker />
        </Suspense>
        {adsenseClient ? (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        ) : null}
        <main>
          <header className="topbar">
            <Link className="brand" href={brandHref}>
              <span className="brand-badge" aria-hidden />
              씀씀이
            </Link>
            <div className="topbar-actions">
              {loggedIn ? (
                <nav className="nav">
                  <AppNavControls />
                </nav>
              ) : (
                <>
                  <nav className="nav public-nav-desktop">
                    <Link className="btn" href="/#how">
                      동작 방식
                    </Link>
                    <Link className="btn" href="/#setup">
                      설정 가이드
                    </Link>
                    <Link className="btn" href="/updates">
                      UPDATED
                    </Link>
                    <Link className="btn" href="/privacy">
                      개인정보
                    </Link>
                    <Link className="btn primary" href="/login">
                      로그인
                    </Link>
                  </nav>
                  <MobilePublicNav />
                </>
              )}
              <ThemeSwitchButton />
            </div>
          </header>
          {children}
          {loggedIn ? null : (
            <footer className="footer">
              <Link href="/terms">이용약관</Link>
              <Link href="/privacy">개인정보처리방침</Link>
            </footer>
          )}
        </main>
      </body>
    </html>
  );
}
