"use client";

import { useEffect, useState } from "react";

type ThemePreference = "light" | "dark";

const STORAGE_KEY = "sseum_theme";

function getSystemDark() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function applyTheme(preference: ThemePreference) {
  document.documentElement.setAttribute("data-theme", preference);
}

function readInitialTheme(): ThemePreference {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === "light" || raw === "dark") return raw;
  return getSystemDark() ? "dark" : "light";
}

export default function ThemeSwitchButton() {
  const [theme, setTheme] = useState<ThemePreference>("light");
  const isDark = theme === "dark";

  useEffect(() => {
    const initialTheme = readInitialTheme();
    setTheme(initialTheme);
    applyTheme(initialTheme);
  }, []);

  function toggleTheme() {
    const nextTheme: ThemePreference = isDark ? "light" : "dark";
    setTheme(nextTheme);
    window.localStorage.setItem(STORAGE_KEY, nextTheme);
    applyTheme(nextTheme);
  }

  return (
    <button
      type="button"
      className="theme-switch-btn"
      aria-label={isDark ? "라이트 모드로 변경" : "다크 모드로 변경"}
      aria-pressed={isDark}
      onClick={toggleTheme}
    >
      <span className="theme-switch-track" aria-hidden>
        <span className="theme-switch-knob" />
      </span>
      <span className="theme-switch-text">{isDark ? "다크" : "라이트"}</span>
    </button>
  );
}
