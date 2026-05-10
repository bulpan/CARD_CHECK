"use client";

export default function AppNavControls() {
  function goBack() {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    window.location.href = "/app";
  }

  return (
    <div className="app-nav-controls" aria-label="앱 화면 조작">
      <button className="btn app-nav-btn" type="button" onClick={goBack}>
        이전
      </button>
      <button className="btn app-nav-btn icon-only" type="button" title="새로고침" aria-label="새로고침" onClick={() => window.location.reload()}>
        <svg className="refresh-icon" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M16.2 10a6.2 6.2 0 1 1-1.82-4.38" />
          <path d="M16.2 4.2v3.96h-3.96" />
        </svg>
      </button>
    </div>
  );
}
