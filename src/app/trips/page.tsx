"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Gone } from "@/components/Gone";
import { Split } from "@/components/Picker";
import { TripScene } from "@/components/Scene";
import { TripMap } from "@/components/TripMap";
import { Items, Programme } from "@/components/TripText";
import { AgencyAvatar } from "@/components/AgencyAvatar";
import { Button, Card, Chips, Facts, H2, Header, Note, Pill, type Tone } from "@/components/ui";
import { photoUrl, reviewTrip, setTripHidden } from "@/data/actions";
import { agencyTab, changeOf, diff, road, roadChange, sold, textIn, tripsIn, trust, type Diff, type Locale, type Scene, type TripRow, type TripState } from "@/domain/model";
import { useI18n } from "@/features/Locale";
import { useStore } from "@/features/Store";

const TONES: Record<TripState, Tone> = { review: "amber", change: "amber", live: "mint", hidden: "pink", returned: "sand" };

export default function Trips() {
  const { t, when } = useI18n();
  const { data, selection, select } = useStore();
  const tab = selection.tripTab;
  const list = tripsIn(data, tab);
  const picked = selection.tripId ? list.find((x) => x.trip.id === selection.tripId) : list[0];
  // The open one stays open: a newcomer sorting above it must not take its place.
  const shownId = picked?.trip.id;
  useEffect(() => {
    if (shownId && !selection.tripId) select({ tripId: shownId });
  }, [shownId, selection.tripId, select]);
  return (
    <>
      <Header title={t("nav.trips")} subtitle={data.freeAfter === null ? t("trips.subtitle") : t("trips.subtitleFree", { n: data.freeAfter })} />
      <Chips label={t("pay.status")} value={tab} onChange={(id) => select({ tripTab: id, tripId: undefined })}
        options={(["review", "live", "hidden"] as const).map((id) => ({ id, label: `${t(`trips.${id}`)} · ${tripsIn(data, id).length}` }))} />
      <Split empty={t("trips.empty")} items={list.map(({ trip, state }) => ({
        id: trip.id, title: trip.text.uz.name ?? trip.short, sub: `${data.agencies.find((a) => a.id === trip.agency_id)?.name} · ${when(changeOf(data, trip.id)?.created_at ?? trip.created_at)}`,
        picture: <TripScene scene={trip.scene as Scene} className="size-13" />, status: t(`trip.${state}`), tone: TONES[state], on: trip === picked?.trip, pick: () => select({ tripId: trip.id }),
      }))}>
        {picked ? <Detail key={picked.trip.id} trip={picked.trip} state={picked.state} /> : selection.tripId && <Gone onNext={() => select({ tripId: undefined })} />}
      </Split>
    </>
  );
}

function Detail({ trip, state }: { trip: TripRow; state: TripState }) {
  const { t, date, money, locale } = useI18n();
  const { data, select, act, ask, busy } = useStore();
  const router = useRouter();
  const [lang, setLang] = useState<Locale>(locale);
  const agency = data.agencies.find((a) => a.id === trip.agency_id)!;
  const change = changeOf(data, trip.id);
  const text = textIn(trip, lang);
  // Says so when what is shown is the Uzbek text standing in.
  const untranslated = lang !== "uz" && !(["name", "to", "about", "plan", "inc", "exc"] as const).some((k) => trip.text[lang]?.[k]);
  const name = trip.text.uz.name ?? trip.short;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(new Date());
  const dates = data.departures.filter((d) => d.trip_id === trip.id && !d.cancelled && d.date >= today);
  const price = (d: (typeof dates)[number]) => `${money(d.price)}, ${t("trip.childPrice", { price: money(d.child_price) })}`;
  const rule = (days: number, percent: number) => t("trip.cancelRule", { days, percent });
  const waits = state === "review" || state === "change";
  const standing = trust(data, agency);
  const map = road(trip);
  // Says so if the agency edits what is being read, so nobody approves words they have not seen.
  const version = JSON.stringify([trip.text, trip.photos, trip.meet, trip.full_refund_days, trip.part_refund_percent, trip.extra_name, trip.extra_price, trip.from_city, map, change?.changes, dates]);
  const [seen, setSeen] = useState(version);

  const moved = state === "change" && change ? roadChange(trip, change.changes) : null;
  const day = (n: number) => t("trip.day", { n });
  const facts: [string, ReactNode][] = [
    [t("trip.from"), t(`city.${trip.from_city ?? "tashkent"}`)],
    [t("trip.to"), text.to || "—"],
    [t("trip.dates"), dates.length ? dates.map((d) => date(d.date)).join(", ") : t("trip.noDates")],
    [t("trip.startTime"), trip.start_time.slice(0, 5)],
    [t("trip.price"), dates.length ? [...new Set(dates.map(price))].join("\n") : "—"],
    [t("trip.seats"), dates.length ? [...new Set(dates.map((d) => d.capacity))].join(", ") : "—"],
    [t("trip.days"), String(trip.days)],
    [t("trip.category"), t(`category.${trip.category}`)],
    [t("trip.meet"), trip.meet],
    [t("trip.about"), text.about || "—"],
    [t("trip.plan"), <Programme key="plan" plan={text.plan ?? ""} day={day} />],
    [t("trip.inc"), <Items key="inc" text={text.inc ?? ""} />],
    [t("trip.exc"), <Items key="exc" text={text.exc ?? ""} />],
    [t("trip.cancellation"), rule(trip.full_refund_days, trip.part_refund_percent)],
  ];
  if (map) facts.splice(2, 0, [t("trip.map"), <TripMap key="map" road={map} />]);
  if (trip.extra_name) facts.push([t("trip.extra"), `${trip.extra_name}, ${money(trip.extra_price)}`]);
  if (state !== "review") facts.push([t("trip.sold"), t("trip.soldN", { n: sold(data, trip.id) })]);

  const changes = state === "change" && change ? diff(trip, change.changes) : [];
  // The cancellation terms read better as one sentence than as two numbers.
  const terms = changes.filter((c) => c.field === "full_refund_days" || c.field === "part_refund_percent");
  const rows = changes.filter((c) => !terms.includes(c) && c.field !== "photos");
  if (terms.length && change) {
    rows.push({ field: "cancellation", from: rule(trip.full_refund_days, trip.part_refund_percent), to: rule(change.changes.full_refund_days ?? trip.full_refund_days, change.changes.part_refund_percent ?? trip.part_refund_percent) });
  }
  const newPhotos = changes.some((c) => c.field === "photos") ? change!.changes.photos! : null;
  const label = (c: Diff) => {
    const key = { from_city: "from", full_refund_days: "cancellation", part_refund_percent: "cancellation", extra_name: "extra" }[c.field] ?? c.field;
    return t(`trip.${key}`) + (c.lang ? ` (${c.lang.toUpperCase()})` : "");
  };
  const value = (c: Diff, v: unknown): ReactNode => {
    if (c.field === "plan") return <Programme plan={String(v || "")} day={day} />;
    if (c.field === "inc" || c.field === "exc") return <Items text={String(v || "")} />;
    if (c.field === "from_city") return t(`city.${v}`);
    return c.field === "category" ? t(`category.${v}`) : String(v || "—");
  };
  // Schedules and lists are too tall to strike through: old and new sit side by side under headings.
  const long = (c: Diff) => c.field === "plan" || c.field === "inc" || c.field === "exc";

  const approve = () => act(() => reviewTrip(trip.id, true), `${agency.name}: ${name} · ${t(state === "change" ? "log.change_approved" : "log.trip_approved")}`);
  const giveBack = () => ask({
    title: t(state === "change" ? "ask.returnChange.title" : "ask.return.title"), body: t("ask.return.body", { name: agency.name }), yes: t("trip.return"), quick: t("ask.return.quick").split("|"), example: t("ask.return.example"),
    run: (reason) => reviewTrip(trip.id, false, reason), done: `${agency.name}: ${name} · ${t(state === "change" ? "log.change_returned" : "log.trip_returned")}`,
  });
  const hide = () => ask({
    title: t("ask.hide.title"), body: t("ask.hide.body") + (standing ? ` ${t("ask.hide.again")}` : ""), yes: t("trip.hide"), quick: t("ask.hide.quick").split("|"), example: t("ask.hide.example"),
    run: (reason) => setTripHidden(trip.id, true, reason), done: `${agency.name}: ${name} · ${t("log.trip_hidden")}`,
  });

  return (
    <Card className="overflow-hidden">
      <Photos photos={trip.photos} scene={trip.scene as Scene} />
      <div className="px-6 pt-5 pb-6">
        <div className="flex items-center gap-3">
          <h2 className="min-w-0 flex-1 font-display text-[26px] leading-tight font-extrabold tracking-[-0.01em]">{text.name || name}</h2>
          <Pill tone={TONES[state]}>{t(`trip.${state}`)}</Pill>
        </div>
        <button type="button" className="mt-1.5 mb-2.5 flex min-h-11 items-center gap-2.5 font-bold text-teal"
          onClick={() => { select({ agencyTab: agencyTab(agency), agencyId: agency.id }); router.push("/agencies"); }}>
          <AgencyAvatar agency={agency} className="size-[30px] rounded-[10px] text-xs" />
          {agency.name}
          {standing && <span className="font-normal text-muted">· {standing.free ? t("status.free") : t("agency.count", { n: standing.approved, of: standing.of })}</span>}
        </button>

        {state === "change" && (
          <>
            <H2 className="mt-2">{t("trip.changes")}</H2>
            <div className="grid gap-2.5">
              {rows.map((c) => long(c) ? (
                <div key={`${c.field}-${c.lang}`} className="rounded-[18px] bg-cream px-3.5 py-3">
                  <span className="text-sm text-muted">{label(c)}</span>
                  <div className="mt-2 grid gap-4 md:grid-cols-2">
                    <div className="text-muted"><b className="mb-1 block text-sm">{t("trip.before")}</b>{value(c, c.from)}</div>
                    <div className="rounded-[14px] bg-white p-3"><b className="mb-1 block text-sm">{t("trip.after")}</b>{value(c, c.to)}</div>
                  </div>
                </div>
              ) : (
                <div key={`${c.field}-${c.lang}`} className="grid gap-x-3 gap-y-1 rounded-[18px] bg-cream px-3.5 py-3 md:grid-cols-[150px_1fr_20px_1fr] md:items-center">
                  <span className="text-sm text-muted">{label(c)}</span>
                  <s className="whitespace-pre-line text-muted">{value(c, c.from)}</s>
                  <span aria-hidden="true">→</span>
                  <b className="whitespace-pre-line">{value(c, c.to)}</b>
                </div>
              ))}
              {moved && (
                <div className="rounded-[18px] bg-cream px-3.5 py-3">
                  <span className="text-sm text-muted">{t("trip.map")}</span>
                  <div className="mt-2 grid gap-4 md:grid-cols-2">
                    <div className="text-muted"><b className="mb-1 block text-sm">{t("trip.before")}</b>{moved.before ? <TripMap road={moved.before} /> : t("map.none")}</div>
                    <div className="rounded-[14px] bg-white p-3"><b className="mb-1 block text-sm">{t("trip.after")}</b>{moved.after ? <TripMap road={moved.after} /> : t("map.none")}</div>
                  </div>
                </div>
              )}
            </div>
            {newPhotos && (
              <div className="mt-3">
                <b className="mb-2 block text-sm">{t("trip.photos")}</b>
                <Photos photos={newPhotos} scene={trip.scene as Scene} />
              </div>
            )}
            <H2 className="mt-6">{t("trip.current")}</H2>
          </>
        )}
        <div className="mb-3.5">
          <Chips label={t("nav.language")} value={lang} onChange={setLang} options={[{ id: "uz", label: "Oʻzbekcha" }, { id: "ru", label: "Русский" }, { id: "en", label: "English" }]} />
        </div>
        {untranslated && <p className="mb-3 text-sm text-muted">{t("trip.untranslated")}</p>}
        <Facts items={facts} />

        {state === "hidden" && <Note tone="pink" title={t("agency.reason")}>{trip.hidden_reason}</Note>}
        {state === "returned" && <Note tone="pink" title={t("agency.reason")}>{trip.return_reason}</Note>}
        {state === "live" && change?.return_reason && <Note tone="sand" title={t("trip.changeReturned")}>{change.return_reason}</Note>}
        {state === "change" && <Note tone="mint" title={t("trip.oldOnSale")}>{t("trip.oldOnSaleNote")}</Note>}
        {agency.status === "suspended" && <Note tone="pink" title={t("status.suspended")}>{t("trip.suspended")}</Note>}

        {version !== seen && (
          <Note tone="amber" title={t("live.edited")}>
            <Button variant="quiet" className="mt-2" onClick={() => setSeen(version)}>{t("live.seen")}</Button>
          </Note>
        )}

        {waits && (
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button variant="primary" disabled={busy || version !== seen} onClick={approve}>{t("trip.approve")}</Button>
            <Button variant="danger" disabled={busy} onClick={giveBack}>{t("trip.return")}</Button>
          </div>
        )}
        {(state === "live" || state === "change") && (
          <div className="mt-4"><Button variant="danger" disabled={busy} onClick={hide}>{t("trip.hide")}</Button></div>
        )}
        {state === "hidden" && (
          <div className="mt-6">
            <Button variant="primary" disabled={busy || agency.status !== "approved"} onClick={() => act(() => setTripHidden(trip.id, false), `${agency.name}: ${name} · ${t("log.trip_shown")}`)}>{t("trip.show")}</Button>
            {agency.status !== "approved" && <p className="mt-2 text-sm text-muted">{t("trip.showBlocked")}</p>}
          </div>
        )}
      </div>
    </Card>
  );
}

/** Every photo, since each one is something to judge. A drawing stands in when there are none. */
function Photos({ photos, scene }: { photos: string[]; scene: Scene }) {
  const { t } = useI18n();
  if (!photos.length) {
    return (
      <div className="flex items-center gap-3 p-4 pb-0">
        <TripScene scene={scene} className="h-24 w-44" />
        <span className="text-sm text-muted">{t("trip.noPhotos")}</span>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-2.5 p-4 pb-0 md:grid-cols-3">
      {photos.map((p, i) => (
        <a key={p} href={photoUrl(p)} target="_blank" rel="noreferrer noopener" className="block h-32 overflow-hidden rounded-2xl bg-sand">
          <img src={photoUrl(p)} alt={`${t("trip.photos")} ${i + 1}`} className="size-full object-cover" />
        </a>
      ))}
    </div>
  );
}
