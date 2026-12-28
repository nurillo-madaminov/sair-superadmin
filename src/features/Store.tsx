"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Button, cx, Modal } from "@/components/ui";
import { load } from "@/data/load";
import type { AgencyTab, Data, TripTab } from "@/domain/model";
import { useI18n } from "./Locale";

export type Ask = { title: string; body: string; yes: string; quick: string[]; run: (reason: string) => Promise<void>; done: string };
type Selection = { agencyTab: AgencyTab; agencyId?: string; tripTab: TripTab; tripId?: string };

type Store = {
  data: Data;
  selection: Selection;
  select: (s: Partial<Selection>) => void;
  busy: boolean;
  /** Runs a decision, reloads and reports it. */
  act: (run: () => Promise<void>, done: string) => Promise<boolean>;
  ask: (a: Ask) => void;
};

const Context = createContext<Store | null>(null);
export const useStore = () => useContext(Context)!;

const errorKey = (error: unknown) => {
  const message = (error as { message?: string } | null)?.message ?? "";
  return ["error.notAllowed", "error.reason", "error.documents"].includes(message) ? message : "error.action";
};

export function StoreProvider({ children, waiting }: { children: ReactNode; waiting: (failed: boolean, retry: () => void) => ReactNode }) {
  const { t } = useI18n();
  const [data, setData] = useState<Data>();
  const [failed, setFailed] = useState(false);
  const [selection, setSelection] = useState<Selection>({ agencyTab: "pending", tripTab: "review" });
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<Ask>();
  const [toast, setToast] = useState<{ text: string; bad: boolean }>();

  const refresh = useCallback(async () => {
    try {
      setData(await load());
      setFailed(false);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const focus = () => void refresh();
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const act: Store["act"] = async (run, done) => {
    setBusy(true);
    setToast(undefined);
    let ok = true;
    try {
      await run();
      setToast({ text: done, bad: false });
    } catch (error) {
      console.error(error);
      setToast({ text: t(errorKey(error)), bad: true });
      ok = false;
    }
    // Reload either way: a refusal usually means someone else already decided.
    await refresh();
    setBusy(false);
    return ok;
  };

  if (!data) return waiting(failed, () => void refresh());
  const select = (s: Partial<Selection>) => setSelection((old) => ({ ...old, ...s }));

  return (
    <Context.Provider value={{ data, selection, select, busy, act, ask: setAsking }}>
      {children}
      {asking && <AskDialog ask={asking} onClose={() => setAsking(undefined)} busy={busy} act={act} />}
      {failed && <div role="alert" className="fixed top-3 left-1/2 z-30 -translate-x-1/2 rounded-2xl bg-pink px-4 py-2 font-bold">{t("error.load")}</div>}
      {toast && (
        <div role={toast.bad ? "alert" : "status"} className={cx("fixed bottom-7 left-1/2 z-30 flex w-max max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-3 rounded-[20px] px-4 py-3 shadow-xl", toast.bad ? "bg-danger text-white" : "bg-ink text-cream")}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(undefined)} aria-label={t("common.close")} className="size-8 rounded-[10px] text-lg">×</button>
        </div>
      )}
    </Context.Provider>
  );
}

/** A refusal needs a reason, which the agency reads. */
function AskDialog({ ask, onClose, busy, act }: { ask: Ask; onClose: () => void; busy: boolean; act: Store["act"] }) {
  const { t } = useI18n();
  const [reason, setReason] = useState("");
  const [error, setError] = useState(false);
  const yes = async () => {
    const why = reason.trim();
    if (!why) return setError(true);
    await act(() => ask.run(why), ask.done);
    onClose();
  };
  return (
    <Modal label={ask.title} onClose={onClose}>
      <h2 className="font-display text-2xl leading-tight font-extrabold">{ask.title}</h2>
      <p className="mt-1.5 text-muted">{ask.body}</p>
      <div className="my-4 flex flex-wrap gap-2">
        {ask.quick.map((q) => (
          <button key={q} type="button" aria-pressed={reason === q} onClick={() => { setReason(q); setError(false); }}
            className={cx("min-h-11 rounded-[22px] border px-4 font-bold", reason === q ? "border-ink bg-ink text-cream" : "border-line bg-white")}>{q}</button>
        ))}
      </div>
      <label htmlFor="why" className="mb-1.5 block text-sm font-bold">{t("ask.reason")}</label>
      <textarea id="why" value={reason} maxLength={300} onChange={(e) => { setReason(e.target.value); setError(false); }} className="h-24 w-full resize-none rounded-2xl border border-field px-3.5 py-3" />
      <div role="alert" className="my-1.5 min-h-[22px] text-sm font-bold text-danger">{error && t("error.reason")}</div>
      <div className="flex gap-2.5">
        <Button variant="dangerFill" disabled={busy} onClick={yes}>{ask.yes}</Button>
        <Button onClick={onClose}>{t("common.back")}</Button>
      </div>
    </Modal>
  );
}
