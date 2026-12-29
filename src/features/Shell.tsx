"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "@/components/ui";
import { newDocuments, tripsIn } from "@/domain/model";
import { LanguageSelect, useI18n } from "./Locale";
import { useStore } from "./Store";

const ICONS = {
  today: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></>,
  agencies: <path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6" />,
  trips: <path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" />,
  payments: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18M7 15h3" /></>,
};

export function Shell({ children, onSignOut }: { children: ReactNode; onSignOut: () => void }) {
  const { t } = useI18n();
  const { data } = useStore();
  const path = usePathname();
  const menu = [
    { href: "/", icon: "today", label: t("nav.today"), n: 0 },
    { href: "/agencies", icon: "agencies", label: t("nav.agencies"), n: data.agencies.filter((a) => a.status === "pending").length + newDocuments(data).length },
    { href: "/trips", icon: "trips", label: t("nav.trips"), n: tripsIn(data, "review").length },
    { href: "/payments", icon: "payments", label: t("nav.payments"), n: 0 },
  ] as const;
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="m-3 flex flex-col rounded-[28px] bg-ink p-3.5 text-cream lg:sticky lg:top-4 lg:my-4 lg:mr-0 lg:ml-4 lg:h-[calc(100dvh-32px)] lg:w-[236px] lg:flex-none lg:pt-5">
        <div className="flex items-end gap-2 px-2.5 pb-3 lg:pb-5">
          <span className="font-display text-[34px] leading-none font-extrabold tracking-[-0.05em]">sair<span className="text-amber">.</span></span>
          <span className="mb-1 rounded-lg bg-amber px-2 py-0.5 text-xs font-bold text-ink">Admin</span>
        </div>
        <nav aria-label={t("nav.main")} className="flex gap-1 overflow-x-auto lg:flex-col">
          {menu.map((m) => (
            <Link key={m.href} href={m.href} aria-current={path === m.href ? "page" : undefined}
              className={cx("flex min-h-12 flex-none items-center gap-3 rounded-2xl px-3 focus-visible:outline-amber!", path === m.href ? "bg-cream font-bold text-ink" : "font-medium")}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONS[m.icon]}</svg>
              <span className="flex-1">{m.label}</span>
              {m.n > 0 && <span className="min-w-6 rounded-xl bg-amber px-1.5 py-0.5 text-center text-[13px] font-bold text-ink">{m.n}</span>}
            </Link>
          ))}
        </nav>
        <div className="mt-3 flex items-center gap-2 lg:mt-auto lg:flex-col lg:items-stretch">
          <LanguageSelect />
          <button type="button" onClick={onSignOut} className="min-h-11 rounded-2xl px-3 text-left font-bold focus-visible:outline-amber!">{t("nav.signOut")}</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 pb-24 lg:px-8">{children}</main>
    </div>
  );
}
