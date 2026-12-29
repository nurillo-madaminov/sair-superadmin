"use client";

import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Button, Card } from "@/components/ui";
import { supabase } from "@/data/client";
import { isStaff } from "@/data/load";
import { LanguageSelect, useI18n } from "./Locale";
import { Shell } from "./Shell";
import { StoreProvider } from "./Store";

function Screen({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-[420px] rounded-[28px] p-7">
        <div className="mb-1 font-display text-[40px] leading-none font-extrabold tracking-[-0.05em] text-teal">sair<span className="text-amber">.</span></div>
        <h1 className="mb-4 font-display text-2xl font-extrabold">{t("auth.title")}</h1>
        {children}
        <LanguageSelect className="mt-5 w-full" />
      </Card>
    </main>
  );
}

const international = (raw: string) => {
  const digits = raw.replace(/\D/g, "");
  if (/^998\d{9}$/.test(digits)) return `+${digits}`;
  if (/^\d{9}$/.test(digits)) return `+998${digits}`;
  return null;
};

/** Phone number, then the code from the SMS. */
function SignIn() {
  const { t } = useI18n();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const number = international(phone);
    if (!number) return setError("error.phone");
    setError("");
    setBusy(true);
    if (!sent) {
      const { error } = await supabase.auth.signInWithOtp({ phone: number });
      if (error) setError("error.sms");
      else setSent(true);
    } else {
      // Success is picked up by the session listener, which leaves this screen.
      const { error } = await supabase.auth.verifyOtp({ phone: number, token: code.trim(), type: "sms" });
      if (error) setError("error.badCode");
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="grid gap-3">
      <p className="text-muted">{sent ? t("auth.codeNote", { phone: international(phone) ?? phone }) : t("auth.phoneNote")}</p>
      <label className="grid gap-1 text-sm font-bold">
        {t(sent ? "auth.code" : "auth.phone")}
        {sent ? (
          <input key="code" inputMode="numeric" autoComplete="one-time-code" placeholder={t("auth.codeExample")} autoFocus value={code} onChange={(e) => setCode(e.target.value)} className="h-12 rounded-[14px] border border-field px-3.5 text-base font-normal" />
        ) : (
          <input key="phone" type="tel" autoComplete="tel" autoFocus placeholder="+998 90 123 45 67" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 rounded-[14px] border border-field px-3.5 text-base font-normal" />
        )}
      </label>
      <div role="alert" className="text-sm font-bold text-danger">{error && t(error)}</div>
      <Button type="submit" variant="primary" disabled={busy}>{t(sent ? "auth.signIn" : "auth.sendCode")}</Button>
      {sent && <Button variant="link" onClick={() => { setSent(false); setCode(""); setError(""); }}>{t("auth.changePhone")}</Button>}
    </form>
  );
}

const signOut = () => void supabase.auth.signOut({ scope: "local" });

/** Shows the panel only to Sair staff. This is the screen's check: the database makes its own. */
export function Gate({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [session, setSession] = useState<Session | null>();
  const [staff, setStaff] = useState<boolean>();
  const [failed, setFailed] = useState(false);
  const userId = session?.user.id;

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const check = useCallback(async (id: string) => {
    setFailed(false);
    try {
      setStaff(await isStaff(id));
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    setStaff(undefined);
    if (userId) void check(userId);
  }, [userId, check]);

  const waiting = (error: boolean, retry: () => void) => (
    <Screen>
      {error ? (
        <div className="grid gap-3">
          <p role="alert">{t("error.load")}</p>
          <Button variant="primary" onClick={retry}>{t("common.retry")}</Button>
          <Button variant="link" onClick={signOut}>{t("nav.signOut")}</Button>
        </div>
      ) : (
        <p role="status">{t("common.loading")}</p>
      )}
    </Screen>
  );

  if (session === null) return <Screen><SignIn /></Screen>;
  if (!session || staff === undefined) return waiting(failed, () => userId && void check(userId));
  if (!staff)
    return (
      <Screen>
        <div className="grid gap-3">
          <p role="alert">{t("auth.noAccess")}</p>
          <Button onClick={signOut}>{t("nav.signOut")}</Button>
        </div>
      </Screen>
    );

  return (
    <StoreProvider key={userId} waiting={waiting}>
      <Shell onSignOut={signOut}>{children}</Shell>
    </StoreProvider>
  );
}
