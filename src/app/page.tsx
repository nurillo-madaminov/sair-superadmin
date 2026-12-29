"use client";

import { useRouter } from "next/navigation";
import { AgencyAvatar } from "@/components/AgencyAvatar";
import { Card, cx, H2, Header } from "@/components/ui";
import { agencyTab, complete, queue, tripsIn, tripState, tripTab, type AgencyTab, type TripTab } from "@/domain/model";
import { useI18n } from "@/features/Locale";
import { useStore } from "@/features/Store";

export default function Today() {
  const { t, when, today } = useI18n();
  const { data, select } = useStore();
  const router = useRouter();
  const waiting = queue(data);
  const agencies = (tab: AgencyTab, agencyId?: string) => () => { select({ agencyTab: tab, agencyId }); router.push("/agencies"); };
  const trips = (tab: TripTab, tripId?: string) => () => { select({ tripTab: tab, tripId }); router.push("/trips"); };
  const stats = [
    { label: t("today.applications"), n: data.agencies.filter((a) => agencyTab(a) === "pending").length, go: agencies("pending"), tone: "bg-teal text-white" },
    { label: t("today.tripsToCheck"), n: tripsIn(data, "review").length, go: trips("review"), tone: "bg-amber-light" },
    { label: t("today.activeAgencies"), n: data.agencies.filter((a) => agencyTab(a) === "approved").length, go: agencies("approved"), tone: "bg-mint" },
    { label: t("today.liveTrips"), n: tripsIn(data, "live").length, go: trips("live"), tone: "bg-pink" },
  ];
  const subject = (agencyId: string | null, tripId: string | null) => {
    const agency = data.agencies.find((a) => a.id === agencyId)?.name;
    const trip = data.trips.find((x) => x.id === tripId)?.short;
    return [agency, trip].filter(Boolean).join(": ");
  };
  return (
    <>
      <Header title={`${t("nav.today")}, ${today()}`} subtitle={t("today.subtitle")} />
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {stats.map((s) => (
          <button key={s.label} type="button" onClick={s.go} className={cx("rounded-[22px] px-5 py-4 text-left", s.tone)}>
            <span className="text-sm">{s.label}</span>
            <b className="mt-1 block font-display text-[32px] leading-tight font-extrabold">{s.n}</b>
          </button>
        ))}
      </div>
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[1.35fr_1fr]">
        <Card className="p-5">
          <H2>{t("today.queue")}</H2>
          <div className="grid gap-2.5">
            {waiting.map((w) => (
              <button key={`${w.kind}-${w.id}`} type="button" onClick={w.kind === "agency" ? agencies("pending", w.id) : w.kind === "document" ? agencies(agencyTab(w.agency), w.agency.id) : trips(tripTab(tripState(data, w.trip)!), w.id)}
                className="flex w-full items-center gap-3.5 rounded-[18px] bg-cream p-3 text-left">
                <AgencyAvatar agency={w.agency} />
                <span className="min-w-0 flex-1">
                  <b className="block">{w.kind === "agency" ? w.agency.name : w.kind === "document" ? t(`agency.${w.document.kind}`) : w.trip.text.uz.name}</b>
                  <span className="text-sm text-muted">{w.kind === "agency" ? when(w.at) + (complete(data, w.id) ? "" : ` · ${t("queue.missing")}`) : `${w.agency.name} · ${when(w.at)}`}</span>
                </span>
                <span className="rounded-[10px] bg-white px-2.5 py-1 text-[13px] font-bold">{t(`queue.${w.kind}`)}</span>
              </button>
            ))}
            {!waiting.length && <div role="status" className="rounded-[18px] bg-mint p-4 font-bold">{t("today.done")}</div>}
          </div>
        </Card>
        <Card className="p-5">
          <H2>{t("today.recent")}</H2>
          {data.log.slice(0, 8).map((l) => (
            <div key={l.id} className="border-t border-line py-3">
              <b className="block">{subject(l.agency_id, l.trip_id)} · {t(`log.${l.action}`)}{l.doc && `: ${t(`agency.${l.doc}`)}`}</b>
              <span className="text-sm text-muted">{when(l.at)}{l.reason && ` · ${l.reason}`}</span>
            </div>
          ))}
          {!data.log.length && <p className="text-muted">{t("today.noDecisions")}</p>}
        </Card>
      </div>
    </>
  );
}
