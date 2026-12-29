"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Gone } from "@/components/Gone";
import { Split } from "@/components/Picker";
import { AgencyAvatar } from "@/components/AgencyAvatar";
import { Button, Card, Chips, cx, Facts, H2, Header, Modal, Note, Pill, type Tone } from "@/components/ui";
import { documentUrl, reviewAgency, reviewDocument, setFreeTrips } from "@/data/actions";
import { agencyTab, complete, documentsOf, newDocuments, tripState, tripsIn, tripTab, trust, type AgencyRow } from "@/domain/model";
import { useI18n } from "@/features/Locale";
import { useStore } from "@/features/Store";

export default function Agencies() {
  const { t, when } = useI18n();
  const { data, selection, select } = useStore();
  const tab = selection.agencyTab;
  const list = data.agencies.filter((a) => agencyTab(a) === tab);
  const agency = selection.agencyId ? list.find((a) => a.id === selection.agencyId) : list[0];
  // The open one stays open: a newcomer sorting above it must not take its place.
  const shownId = agency?.id;
  useEffect(() => {
    if (shownId && !selection.agencyId) select({ agencyId: shownId });
  }, [shownId, selection.agencyId, select]);
  const state = (a: AgencyRow): [string, Tone] => {
    if (a.status === "pending") return complete(data, a.id) ? [t("status.pending"), "amber"] : [t("status.missing"), "pink"];
    if (a.status === "approved") {
      if (newDocuments(data, a.id).length) return [t("status.newDocument"), "amber"];
      const rule = trust(data, a);
      if (!rule) return [t("status.approved"), "mint"];
      return rule.free ? [t("status.free"), "mint"] : [t("agency.count", { n: rule.approved, of: rule.of }), "amber"];
    }
    return [t(`status.${a.status}`), "pink"];
  };
  return (
    <>
      <Header title={t("nav.agencies")} subtitle={t("agencies.subtitle")} />
      <Chips label={t("pay.status")} value={tab} onChange={(id) => select({ agencyTab: id, agencyId: undefined })}
        options={(["pending", "approved", "stopped"] as const).map((id) => ({ id, label: `${t(`agencies.${id}`)} · ${data.agencies.filter((a) => agencyTab(a) === id).length}` }))} />
      <Split empty={t("agencies.empty")} items={list.map((a) => ({
        id: a.id, title: a.name, sub: when(a.created_at), picture: <AgencyAvatar agency={a} />,
        status: state(a)[0], tone: state(a)[1], on: a === agency, pick: () => select({ agencyId: a.id }),
      }))}>
        {agency ? <Detail key={agency.id} agency={agency} state={state(agency)} /> : selection.agencyId && <Gone onNext={() => select({ agencyId: undefined })} />}
      </Split>
    </>
  );
}

function Detail({ agency: a, state }: { agency: AgencyRow; state: [string, Tone] }) {
  const { t, when } = useI18n();
  const { data, select, act, ask, busy } = useStore();
  const router = useRouter();
  const [doc, setDoc] = useState<{ name: string; path: string; url: string }>();
  const [docFailed, setDocFailed] = useState(false);
  const full = complete(data, a.id);
  const files = documentsOf(data, a.id);
  const owner = data.members.find((m) => m.agency_id === a.id && !m.removed_at && m.roles.includes("owner"));
  const trips = data.trips.filter((x) => x.agency_id === a.id && tripState(data, x));

  const facts: [string, string][] = [
    [t("agency.owner"), owner?.name ?? "—"],
    [t("agency.phone"), a.phone],
    [t("agency.sent"), when(a.created_at)],
  ];
  if (a.status === "approved") {
    facts.push([t("agency.liveTrips"), String(tripsIn(data, "live").filter((x) => x.trip.agency_id === a.id).length)]);
    const rule = trust(data, a);
    facts.push([t("agency.newTrips"), rule?.free ? t("agency.unchecked") : t("agency.checked") + (rule ? ` · ${t("agency.count", { n: rule.approved, of: rule.of })}` : "")]);
  }

  const open = async (name: string, path: string) => {
    setDocFailed(false);
    try {
      setDoc({ name, path, url: await documentUrl(path) });
    } catch {
      setDocFailed(true);
    }
  };
  // The test is on the status before the decision: the list moves on once it is saved.
  const approve = async () => {
    const done = `${a.name} · ${t(a.status === "suspended" ? "log.agency_reactivated" : "log.agency_approved")}`;
    if (await act(() => reviewAgency(a.id, "approved"), done)) select({ agencyTab: "approved", agencyId: a.id });
  };
  const refuse = (kind: "reject" | "suspend") => () => {
    const status = kind === "reject" ? "rejected" : "suspended";
    ask({
      title: t(`ask.${kind}.title`), body: t(`ask.${kind}.body`, { name: a.name }), yes: t(`agency.${kind}`), quick: t(`ask.${kind}.quick`).split("|"), example: t(`ask.${kind}.example`),
      run: (reason) => reviewAgency(a.id, status, reason), done: `${a.name} · ${t(`log.agency_${status}`)}`,
    });
  };

  return (
    <Card className="p-6">
      <div className="mb-4 flex flex-wrap items-center gap-3.5">
        <AgencyAvatar agency={a} className="size-14 rounded-[18px] text-xl" />
        <h2 className="min-w-0 flex-1 font-display text-[26px] leading-tight font-extrabold tracking-[-0.01em]">{a.name}</h2>
        {a.is_test && <Pill tone="sand">{t("common.test")}</Pill>}
        <Pill tone={state[1]}>{state[0]}</Pill>
      </div>
      <Facts items={facts} />
      <H2 className="mt-6">{t("agency.documents")}</H2>
      <div className="grid gap-3 md:grid-cols-2">
        {([["agency.licence", files.licence], ["agency.lease", files.lease]] as const).map(([key, file]) => (
          <div key={key} className={cx("flex items-center gap-3 rounded-[18px] px-3.5 py-3", file ? "bg-cream" : "bg-pink")}>
            <span className="min-w-0 flex-1">
              <b className="block text-sm">{t(key)}</b>
              <span className="text-[13px] text-muted">{file ? t("agency.uploaded", { date: when(file.uploaded_at) }) : t("agency.notUploaded")}</span>
            </span>
            {file && <Button variant="quiet" className="min-h-11! px-3.5!" aria-label={`${t(key)}: ${t("common.view")}`} onClick={() => open(t(key), file.path)}>{t("common.view")}</Button>}
          </div>
        ))}
      </div>
      <div role="alert" className="text-sm font-bold text-danger">{docFailed && t("error.load")}</div>

      {data.documentChanges.filter((c) => c.agency_id === a.id).map((c) => {
        const title = t(`agency.${c.kind}`);
        if (c.return_reason) return <Note key={c.kind} tone="sand" title={`${title}: ${t("agency.replacementReturned")}`}>{c.return_reason}</Note>;
        const done = (action: string) => `${a.name} · ${t(action)}: ${title}`;
        return (
          <section key={c.kind} aria-label={`${t("agency.replacement")}: ${title}`} className="mt-4 rounded-[18px] bg-amber-light px-4 py-3.5">
            <b className="block">{t("agency.replacement")}: {title}</b>
            <span className="text-sm">{t("agency.uploaded", { date: when(c.uploaded_at) })}. {t("agency.replacementNote")}</span>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <Button variant="quiet" className="min-h-12!" onClick={() => open(`${t("agency.replacement")}: ${title}`, c.path)}>{t("common.view")}</Button>
              <Button variant="primary" disabled={busy} onClick={() => act(() => reviewDocument(a.id, c.kind, true), done("log.document_approved"))}>{t("agency.approve")}</Button>
              <Button variant="danger" disabled={busy} onClick={() => ask({
                title: t("ask.document.title"), body: t("ask.document.body", { name: a.name }), yes: t("trip.return"), quick: t("ask.reject.quick").split("|"), example: t("ask.document.example"),
                run: (reason) => reviewDocument(a.id, c.kind, false, reason), done: done("log.document_returned"),
              })}>{t("trip.return")}</Button>
            </div>
          </section>
        );
      })}

      {a.status === "pending" && !full && <Note tone="amber" title={t("agency.blocked")}>{t("agency.blockedNote")}</Note>}
      {(a.status === "suspended" || a.status === "rejected") && (
        <Note tone="pink" title={t("agency.reason")}>{a.status_reason}{a.status === "suspended" && ` · ${t("agency.hiddenNote")}`}</Note>
      )}

      {a.status === "pending" && (
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Button variant="primary" disabled={busy || !full} onClick={approve}>{t("agency.approve")}</Button>
          <Button variant="danger" disabled={busy} onClick={refuse("reject")}>{t("agency.reject")}</Button>
        </div>
      )}
      {a.status === "approved" && (
        <>
          {data.freeAfter !== null && (
            <div className="mt-5 flex items-center gap-3.5 border-t border-line pt-5">
              <button type="button" role="switch" aria-checked={!!a.free_trips} aria-label={t("agency.free")} disabled={busy}
                onClick={() => act(() => setFreeTrips(a.id, !a.free_trips), `${a.name} · ${t(a.free_trips ? "agency.checked" : "agency.unchecked")}`)}
                className={cx("relative h-[30px] w-[50px] flex-none rounded-full", a.free_trips ? "bg-teal" : "bg-[#cdbfa8]")}>
                <span aria-hidden="true" className={cx("absolute top-[3px] size-6 rounded-full bg-white", a.free_trips ? "left-[23px]" : "left-[3px]")} />
              </button>
              <span>
                <b className="block">{t("agency.free")}</b>
                <span className="text-sm text-muted">{t("agency.freeNote", { n: data.freeAfter })}</span>
              </span>
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-2.5">
            {trips.length > 0 && (
              <Button onClick={() => { select({ tripTab: tripTab(tripState(data, trips[0])!), tripId: trips[0].id }); router.push("/trips"); }}>{t("agency.seeTrips")}</Button>
            )}
            <Button variant="danger" disabled={busy} onClick={refuse("suspend")}>{t("agency.suspend")}</Button>
          </div>
        </>
      )}
      {(a.status === "suspended" || a.status === "rejected") && (
        <div className="mt-6">
          <Button variant="primary" disabled={busy || (a.status === "rejected" && !full)} onClick={approve}>{t(a.status === "suspended" ? "agency.reactivate" : "agency.approveAnyway")}</Button>
        </div>
      )}

      {doc && (
        <Modal label={doc.name} onClose={() => setDoc(undefined)} className="w-[720px]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-[22px] font-extrabold">{doc.name}</h2>
            <Button variant="quiet" onClick={() => setDoc(undefined)}>{t("common.close")}</Button>
          </div>
          {/* The file was uploaded by an applicant: shown as a picture or a PDF, never as a page with scripts. */}
          {/\.pdf$/i.test(doc.path) ? (
            <iframe src={doc.url} title={doc.name} className="h-[60dvh] w-full rounded-2xl border border-line" />
          ) : (
            <img src={doc.url} alt={doc.name} className="max-h-[60dvh] w-full rounded-2xl object-contain" />
          )}
          <a href={doc.url} target="_blank" rel="noreferrer noopener" className="mt-3 inline-block font-bold text-teal">{t("common.view")} ↗</a>
        </Modal>
      )}
    </Card>
  );
}
