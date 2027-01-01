export type Locale = "uz" | "ru" | "en";
export type Scene = "zomin" | "yurt" | "samarqand" | "buxoro" | "chorvoq" | "amirsoy";

/* Rows as the database returns them. */
export type AgencyRow = { id: string; name: string; phone: string; status: "pending" | "approved" | "rejected" | "suspended"; status_reason: string | null; mark: string; color: string; created_at: string; is_test: boolean; free_trips?: boolean; free_count?: number; photo?: string | null };
export type DocumentRow = { agency_id: string; kind: "licence" | "lease"; path: string; uploaded_at: string };
export type DocumentChangeRow = DocumentRow & { return_reason: string | null };
export type MemberRow = { id: string; agency_id: string; name: string; phone: string; roles: string[]; removed_at: string | null };
export type LocalText = { name?: string; to?: string; about?: string; plan?: string; inc?: string; exc?: string };
export type TripRow = {
  id: string; agency_id: string; short: string; destination: string; scene: string; category: string; days: number; start_time: string; meet: string; from_city?: string; photos: string[];
  from_lat?: number | null; from_lng?: number | null; to_lat?: number | null; to_lng?: number | null;
  route?: [number, number][] | null; route_km?: number | null; route_minutes?: number | null;
  full_refund_days: number; part_refund_percent: number; extra_name: string; extra_price: number;
  text: Record<Locale, LocalText>; status: "draft" | "review" | "live" | "returned"; return_reason: string | null; created_at: string;
  hidden_at?: string | null; hidden_reason?: string | null;
};
export type ChangeRow = { trip_id: string; changes: Partial<TripRow>; return_reason: string | null; created_at: string };
export type DepartureRow = { id: string; agency_id: string; trip_id: string; date: string; capacity: number; price: number; child_price: number; cancelled: boolean };
export type BookingRow = { id: string; agency_id: string; departure_id: string; code: string; name: string; adults: number; children: number; source: string; status: "held" | "confirmed" | "cancelled" | "voided" };
export type PaymentRow = { booking_id: string; amount: number; way: "payme" | "click" | "cash" | "bank"; created_at: string };
export type RefundRow = { booking_id: string; amount: number; status: "pending" | "processing" | "done" };
export type LogRow = { id: number; at: string; action: string; agency_id: string | null; trip_id: string | null; reason: string | null; doc?: "licence" | "lease" | null };

export type Data = {
  agencies: AgencyRow[]; documents: DocumentRow[]; documentChanges: DocumentChangeRow[]; members: MemberRow[]; trips: TripRow[]; changes: ChangeRow[];
  departures: DepartureRow[]; bookings: BookingRow[]; payments: PaymentRow[]; refunds: RefundRow[]; log: LogRow[];
  /** Approvals after which an agency's trips stop being checked. null: every trip is checked. */
  freeAfter: number | null;
};

export type AgencyTab = "pending" | "approved" | "stopped";
export type TripTab = "review" | "live" | "hidden";
export type TripState = "review" | "change" | "live" | "hidden" | "returned";

/** Where a new agency stands on the trips Sair still has to check. null: the rule is off. */
export function trust(data: Data, a: AgencyRow) {
  if (data.freeAfter === null) return null;
  return { free: !!a.free_trips, approved: Math.min(a.free_count ?? 0, data.freeAfter), of: data.freeAfter };
}

export const agencyTab = (a: AgencyRow): AgencyTab => (a.status === "pending" || a.status === "approved" ? a.status : "stopped");

export const documentsOf = (data: Data, agencyId: string) => ({
  licence: data.documents.find((d) => d.agency_id === agencyId && d.kind === "licence"),
  lease: data.documents.find((d) => d.agency_id === agencyId && d.kind === "lease"),
});
export const complete = (data: Data, agencyId: string) => {
  const d = documentsOf(data, agencyId);
  return !!d.licence && !!d.lease;
};

/** A trip's text in one language. Russian and English are optional, so Uzbek stands in for what is empty. */
export function textIn(trip: TripRow, lang: Locale): LocalText {
  const own = trip.text[lang] ?? {}, uz = trip.text.uz ?? {};
  return Object.fromEntries((["name", "to", "about", "plan", "inc", "exc"] as const).map((k) => [k, own[k] || uz[k] || ""]));
}

/** The plan as stored: one line per day, steps joined by " · ", each "06:00 what happens". The app reads it the same way. */
export const programme = (plan: string) =>
  plan.split("\n").filter((line) => line.trim()).map((line) =>
    line.split("·").filter((part) => part.trim()).map((part) => {
      const [, time = "", what = part.trim()] = part.trim().match(/^(\d{1,2}:\d{2})(?:\s+(.*))?$/) ?? [];
      return { time, what: what.trim() };
    }));

/** "Included" and "not included" are typed with commas. A comma inside brackets or a number does not split. */
export const listItems = (text: string) => text.split(/\n|,(?!\d)(?![^()]*\))/).map((x) => x.trim()).filter(Boolean);

/** Replaced documents waiting for Sair. A returned one waits for the agency. */
export const newDocuments = (data: Data, agencyId?: string) =>
  data.documentChanges.filter((d) => !d.return_reason && (!agencyId || d.agency_id === agencyId));

export const changeOf = (data: Data, tripId: string) => data.changes.find((c) => c.trip_id === tripId);

/** null: a draft, which is the agency's own business. */
export function tripState(data: Data, t: TripRow): TripState | null {
  if (t.status === "draft") return null;
  if (t.hidden_at) return "hidden";
  if (t.status !== "live") return t.status;
  const change = changeOf(data, t.id);
  // A returned change waits for the agency, not for Sair.
  return change && !change.return_reason ? "change" : "live";
}

export const tripTab = (state: TripState): TripTab =>
  state === "review" || state === "change" ? "review" : state === "live" ? "live" : "hidden";

export const tripsIn = (data: Data, tab: TripTab) =>
  data.trips.flatMap((trip) => {
    const state = tripState(data, trip);
    return state && tripTab(state) === tab ? [{ trip, state }] : [];
  });

/** What waits for Sair, oldest first. */
export function queue(data: Data) {
  const agencies = data.agencies.filter((a) => a.status === "pending").map((a) => ({ kind: "agency" as const, id: a.id, at: a.created_at, agency: a }));
  const trips = tripsIn(data, "review").map(({ trip, state }) => ({
    kind: state === "change" ? ("change" as const) : ("trip" as const),
    id: trip.id,
    at: state === "change" ? changeOf(data, trip.id)!.created_at : trip.created_at,
    trip,
    agency: data.agencies.find((a) => a.id === trip.agency_id)!,
  }));
  const documents = newDocuments(data).map((document) => ({
    kind: "document" as const,
    id: `${document.agency_id}-${document.kind}`,
    at: document.uploaded_at,
    document,
    agency: data.agencies.find((a) => a.id === document.agency_id)!,
  }));
  return [...agencies, ...trips, ...documents].sort((a, b) => a.at.localeCompare(b.at));
}

const MAP_FIELDS = ["from_lat", "from_lng", "to_lat", "to_lng", "route", "route_km", "route_minutes"];

export type Road = { from: [number, number] | null; to: [number, number] | null; line: [number, number][]; km: number | null; minutes: number | null };

/** What there is to draw on a map. null: the trip has no points. */
export function road(trip: TripRow): Road | null {
  const point = (lat?: number | null, lng?: number | null): [number, number] | null => (lat == null || lng == null ? null : [lat, lng]);
  const from = point(trip.from_lat, trip.from_lng), to = point(trip.to_lat, trip.to_lng);
  return from || to ? { from, to, line: trip.route ?? [], km: trip.route_km ?? null, minutes: trip.route_minutes ?? null } : null;
}

/** The map as it is and as a waiting change would leave it. null: the change leaves the map alone. */
export function roadChange(trip: TripRow, changes: Partial<TripRow>) {
  return MAP_FIELDS.some((f) => f in changes) ? { before: road(trip), after: road({ ...trip, ...changes }) } : null;
}

export type Diff = { field: string; lang?: Locale; from: unknown; to: unknown };

/** The fields a waiting change would alter, text split by language. */
export function diff(trip: TripRow, changes: Partial<TripRow>): Diff[] {
  return Object.entries(changes).flatMap(([field, to]) => {
    // "short" follows the name and "destination" follows "short": neither is something to judge.
    if (field === "short" || field === "destination") return [];
    // The map is shown as a map, not as numbers.
    if (MAP_FIELDS.includes(field)) return [];
    if (field !== "text") return [{ field, from: trip[field as keyof TripRow], to }];
    const next = to as TripRow["text"];
    return (["uz", "ru", "en"] as const).flatMap((lang) =>
      (["name", "to", "about", "plan", "inc", "exc"] as const).flatMap((part) => {
        const from = trip.text[lang]?.[part] ?? "", after = next[lang]?.[part] ?? "";
        return from === after ? [] : [{ field: part, lang, from, to: after }];
      }),
    );
  });
}

/** Seats sold on a trip's dates. */
export function sold(data: Data, tripId: string) {
  const dates = new Set(data.departures.filter((d) => d.trip_id === tripId).map((d) => d.id));
  return data.bookings.filter((b) => b.status === "confirmed" && dates.has(b.departure_id)).reduce((n, b) => n + b.adults + b.children, 0);
}

export type Ticket = { code: string; name: string; agencyId: string; tripId: string | undefined; date: string | undefined; way: "payme" | "click"; paid: number; returning: number; returned: number; at: string };

/** Money that went through Sair: one line per ticket. Cash and bank money taken by agencies stays out. */
export function tickets(data: Data): Ticket[] {
  return data.bookings.flatMap((b) => {
    if (b.source !== "sair") return [];
    const online = data.payments.filter((p) => p.booking_id === b.id && (p.way === "payme" || p.way === "click"));
    const paid = online.reduce((n, p) => n + p.amount, 0);
    if (paid <= 0) return [];
    const back = (done: boolean) => data.refunds.filter((r) => r.booking_id === b.id && (r.status === "done") === done).reduce((n, r) => n + r.amount, 0);
    const departure = data.departures.find((d) => d.id === b.departure_id);
    const last = online.map((p) => p.created_at).sort().at(-1)!;
    return [{ code: b.code, name: b.name, agencyId: b.agency_id, tripId: departure?.trip_id, date: departure?.date, way: online[0].way as "payme" | "click", paid, returning: back(false), returned: back(true), at: last }];
  }).sort((a, b) => b.at.localeCompare(a.at));
}

export const ticketState = (t: Ticket) => (t.returning > 0 ? "returning" : t.returned > 0 ? "returned" : "paid");

export function sums(list: Ticket[]) {
  const total = (pick: (t: Ticket) => number) => list.reduce((n, t) => n + pick(t), 0);
  return { paid: total((t) => t.paid), returning: total((t) => t.returning), returned: total((t) => t.returned) };
}
