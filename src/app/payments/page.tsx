"use client";

import { useState } from "react";
import { Card, Chips, cx, Header, Pill } from "@/components/ui";
import { sums, tickets, ticketState, type Ticket } from "@/domain/model";
import { useI18n } from "@/features/Locale";
import { useStore } from "@/features/Store";

const GRID = "grid grid-cols-[90px_1.2fr_1.7fr_70px_150px_170px] items-center gap-3.5 px-5";

export default function Payments() {
  const { t, money, date } = useI18n();
  const { data } = useStore();
  const [kind, setKind] = useState<"all" | "refunds">("all");
  const [agencyId, setAgencyId] = useState("all");
  const every = tickets(data);
  const mine = every.filter((x) => agencyId === "all" || x.agencyId === agencyId);
  const shown = mine.filter((x) => kind === "all" || ticketState(x) !== "paid");
  const total = sums(mine);
  const trip = (x: Ticket) => [data.agencies.find((a) => a.id === x.agencyId)?.name, data.trips.find((r) => r.id === x.tripId)?.short, x.date && date(x.date)].filter(Boolean).join(" · ");
  const stats = [
    { label: t("pay.paid"), n: money(total.paid), tone: "bg-teal text-white" },
    { label: t("pay.returning"), n: money(total.returning), tone: "bg-amber-light" },
    { label: t("pay.returned"), n: money(total.returned), tone: "bg-mint" },
    { label: t("pay.fee"), n: t("pay.feeUnset"), tone: "bg-pink" },
  ];
  const status = (x: Ticket) => {
    const state = ticketState(x);
    if (state === "paid") return <Pill tone="mint">{t("pay.ok")}</Pill>;
    const amount = state === "returning" ? x.returning : x.returned;
    return (
      <span>
        <Pill tone={state === "returning" ? "amber" : "sand"}>{t(`pay.${state}`)}</Pill>
        {amount !== x.paid && <span className="mt-1 block text-[13px] text-muted">{money(amount)}</span>}
      </span>
    );
  };
  return (
    <>
      <Header title={t("pay.title")} subtitle={t("pay.subtitle")} />
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={cx("rounded-[22px] px-5 py-4", s.tone)}>
            <span className="text-sm">{s.label}</span>
            <b className="mt-1 block font-display text-[26px] leading-tight font-extrabold">{s.n}</b>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 pt-4 pb-3.5">
        <Chips label={t("pay.view")} value={kind} onChange={setKind} options={[{ id: "all", label: t("pay.all") }, { id: "refunds", label: t("pay.refunds") }]} />
        <Chips label={t("nav.agencies")} value={agencyId} onChange={setAgencyId}
          options={[{ id: "all", label: t("pay.allAgencies") }, ...data.agencies.filter((a) => every.some((x) => x.agencyId === a.id)).map((a) => ({ id: a.id, label: a.name }))]} />
      </div>
      <Card className="overflow-x-auto">
        <div role="table" aria-label={t("nav.payments")} className="min-w-[860px]">
          <div role="row" className={cx(GRID, "bg-sand py-3 text-[13px] font-bold text-muted uppercase")}>
            {(["ticket", "client", "trip", "way", "sum", "status"] as const).map((c) => <span key={c} role="columnheader" className={c === "sum" ? "text-right" : ""}>{t(`pay.${c}`)}</span>)}
          </div>
          {shown.map((x) => (
            <div key={x.code} role="row" className={cx(GRID, "min-h-[50px] border-t border-line py-2")}>
              <span role="cell">{x.code}</span>
              <b role="cell">{x.name}</b>
              <span role="cell">{trip(x)}</span>
              <span role="cell">{x.way === "payme" ? "Payme" : "Click"}</span>
              <b role="cell" className="text-right">{money(x.paid)}</b>
              <span role="cell">{status(x)}</span>
            </div>
          ))}
          {!shown.length && <div role="status" className="px-5 py-4 text-muted">{t("pay.empty")}</div>}
        </div>
      </Card>
      <p className="pt-3.5 text-sm text-muted">{t("pay.note")}</p>
    </>
  );
}
