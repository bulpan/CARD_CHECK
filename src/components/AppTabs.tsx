"use client";

import Link from "next/link";
import { useState } from "react";

import CardPanel from "@/components/CardPanel";
import DeleteAccountButton from "@/components/DeleteAccountButton";
import IntegrationPanel from "@/components/IntegrationPanel";
import SignOutButton from "@/components/SignOutButton";
import SupportPanel from "@/components/SupportPanel";
import TelegramPanel from "@/components/TelegramPanel";

type ActiveTab = "budget" | "settings";

export default function AppTabs() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("budget");

  return (
    <>
      <div className="app-tabs-row">
        <div className="app-tabs" role="tablist" aria-label="씀씀이 메뉴">
          <button
            className={activeTab === "budget" ? "active" : ""}
            type="button"
            role="tab"
            aria-selected={activeTab === "budget"}
            onClick={() => setActiveTab("budget")}
          >
            예산관리
          </button>
          <button
            className={activeTab === "settings" ? "active" : ""}
            type="button"
            role="tab"
            aria-selected={activeTab === "settings"}
            onClick={() => setActiveTab("settings")}
          >
            설정
          </button>
        </div>
        <Link className="updated-link-btn" href="/updates">
          UPDATED
        </Link>
      </div>

      <div className="app-tab-panels">
        <div role="tabpanel" hidden={activeTab !== "budget"}>
          <CardPanel />
        </div>

        <div role="tabpanel" hidden={activeTab !== "settings"}>
          <section className="settings-tab">
            <div className="settings-stack">
              <IntegrationPanel />
              <TelegramPanel />
              <SupportPanel />
              <section className="settings-section account-panel">
                <div className="settings-section-head">
                  <div>
                    <div className="integration-eyebrow">계정</div>
                    <h2>로그인 세션</h2>
                    <p>로그아웃 또는 회원 탈퇴를 진행할 수 있습니다. 회원 탈퇴 시 계정과 데이터가 함께 삭제됩니다.</p>
                  </div>
                </div>
                <div className="account-actions">
                  <SignOutButton />
                  <DeleteAccountButton />
                </div>
              </section>
            </div>
          </section>
        </div>
      </div>
      <section className="app-contact-panel" aria-label="문의 안내">
        <strong>카카오톡채널 문의</strong>
        <a href="https://invite.kakao.com/tc/AF3v8MEeOT" target="_blank" rel="noopener noreferrer">
          https://invite.kakao.com/tc/AF3v8MEeOT
        </a>
      </section>
    </>
  );
}
