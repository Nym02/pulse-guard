"use client";

import { Moon, Sun } from "lucide-react";

const themeKey = "pulseguard-theme";

export function ThemeToggle() {
  function toggleTheme() {
    const dark = document.documentElement.classList.toggle("dark");
    try { localStorage.setItem(themeKey, dark ? "dark" : "light"); } catch { /* Keep the selected theme for this page. */ }
  }

  return (
    <button type="button" onClick={toggleTheme} aria-label="Toggle light and dark mode" className="flex size-10 items-center justify-center rounded-full border border-[#dce8dc] text-[#345c4b] transition hover:bg-[#e7f1e6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-[#39594b] dark:text-[#c7e4ce] dark:hover:bg-[#233d33]">
      <Moon size={17} className="dark:hidden" aria-hidden="true" />
      <Sun size={17} className="hidden dark:block" aria-hidden="true" />
    </button>
  );
}
