import type { Locale } from "@/domain/model";
import en from "./en";
import ru from "./ru";
import uz, { type Dictionary } from "./uz";

export const dictionaries: Record<Locale, Dictionary> = { uz, ru, en };
export type Key = keyof Dictionary;

export function translator(locale: Locale) {
  const dict: Record<string, string> = dictionaries[locale];
  const t = (key: string, values?: Record<string, string | number>) =>
    (dict[key] ?? key).replace(/\{(\w+)\}/g, (all, name) => String(values?.[name] ?? all));
  const tashkent = (at: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent", ...options }).format(new Date(at));
  /** "2027-01-16" → "16-yanvar", "16 января", "16 January". */
  const date = (iso: string) => t("date.format", { day: Number(iso.slice(8, 10)), month: dict["date.months"].split("|")[Number(iso.slice(5, 7)) - 1] });
  /** A moment in time, shown on Tashkent's clock. */
  const when = (at: string) => `${date(tashkent(at, {}))}, ${tashkent(at, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}`;
  const today = () => date(tashkent(new Date().toISOString(), {}));
  const money = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ${t("common.sum")}`;
  return { locale, t, date, when, today, money };
}
