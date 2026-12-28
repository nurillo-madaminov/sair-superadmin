"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Locale } from "@/domain/model";
import { translator } from "@/i18n";

const KEY = "sair-superadmin-locale";
const Context = createContext<{ locale: Locale; setLocale: (l: Locale) => void }>({ locale: "uz", setLocale: () => {} });

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setState] = useState<Locale>("uz");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "ru" || saved === "en") setState(saved);
    } catch {
      // Private browsing.
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const value = useMemo(() => ({
    locale,
    setLocale: (l: Locale) => {
      setState(l);
      try {
        localStorage.setItem(KEY, l);
      } catch {
        // Private browsing.
      }
    },
  }), [locale]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useI18n() {
  const { locale, setLocale } = useContext(Context);
  return useMemo(() => ({ ...translator(locale), setLocale }), [locale, setLocale]);
}

export function LanguageSelect({ className }: { className?: string }) {
  const { t, locale, setLocale } = useI18n();
  return (
    <select aria-label={t("nav.language")} value={locale} onChange={(e) => setLocale(e.target.value as Locale)} className={`h-10 rounded-xl border border-line bg-white px-2 text-sm text-ink ${className ?? ""}`}>
      <option value="uz">Oʻzbekcha</option>
      <option value="ru">Русский</option>
      <option value="en">English</option>
    </select>
  );
}
