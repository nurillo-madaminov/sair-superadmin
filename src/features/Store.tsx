"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Button, cx, Modal } from "@/components/ui";
import { supabase } from "@/data/client";
import { load } from "@/data/load";
import { agencyTab, tripsIn, type AgencyTab, type Data, type TripTab } from "@/domain/model";
import { useI18n } from "./Locale";

export type Ask = { title: string; body: string; yes: string; quick: string[]; example: string; run: (reason: string) => Promise<void>; done: string };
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

/** The fallback check, for when the live connection is down. */
const EVERY = 30_000;
/** A change to any of these can change what waits for Sair. */
const WATCHED = ["agencies", "agency_documents", "trips", "trip_changes", "agency_document_changes"];

/** Forgets a picked item that a decision moved out of its list, so the next one opens. */
const settle = (data: Data, s: Selection): Selection => ({
  ...s,
  agencyId: data.agencies.some((a) => a.id === s.agencyId && agencyTab(a) === s.agencyTab) ? s.agencyId : undefined,
  tripId: tripsIn(data, s.tripTab).some((x) => x.trip.id === s.tripId) ? s.tripId : undefined,
});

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

  const select = useCallback((s: Partial<Selection>) => setSelection((old) => ({ ...old, ...s })), []);

  // Loads can overlap. Only the newest one that has answered is shown.
  const asked = useRef(0), shown = useRef(0);
  const refresh = useCallback(async () => {
    const n = ++asked.current;
    try {
      const next = await load();
      if (n < shown.current) return;
      shown.current = n;
      // Keeps the same object when nothing changed, so an open screen is left alone.
      setData((old) => (old && JSON.stringify(old) === JSON.stringify(next) ? old : next));
      setFailed(false);
      return next;
    } catch (error) {
      console.error(error);
      if (n >= shown.current) setFailed(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const check = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("focus", check);
    const timer = setInterval(check, EVERY);
    // Live: the database says when something changes. Several rows at once make one reload.
    let soon: ReturnType<typeof setTimeout>;
    const changed = () => {
      clearTimeout(soon);
      soon = setTimeout(() => void refresh(), 300);
    };
    const channel = supabase.channel("queue");
    for (const table of WATCHED) channel.on("postgres_changes", { event: "*", schema: "public", table }, changed);
    // Also reloads when the connection comes back, for what was missed meanwhile.
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") changed();
    });
    return () => {
      clearTimeout(soon);
      void supabase.removeChannel(channel);
      window.removeEventListener("focus", check);
      clearInterval(timer);
    };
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
    const next = await refresh();
    if (ok && next) setSelection((old) => settle(next, old));
    setBusy(false);
    return ok;
  };

  if (!data) return waiting(failed, () => void refresh());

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
      <textarea id="why" placeholder={ask.example} value={reason} maxLength={300} onChange={(e) => { setReason(e.target.value); setError(false); }} className="h-24 w-full resize-none rounded-2xl border border-field px-3.5 py-3" />
      <div role="alert" className="my-1.5 min-h-[22px] text-sm font-bold text-danger">{error && t("error.reason")}</div>
      <div className="flex gap-2.5">
        <Button variant="dangerFill" disabled={busy} onClick={yes}>{ask.yes}</Button>
        <Button onClick={onClose}>{t("common.back")}</Button>
      </div>
    </Modal>
  );
}
