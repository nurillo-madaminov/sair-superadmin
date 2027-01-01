import assert from "node:assert/strict";
import { test } from "node:test";
import { complete, diff, road, roadChange, queue, sold, sums, tickets, tripsIn, tripState, trust, textIn, listItems, programme, newDocuments, type Data, type TripRow } from "../src/domain/model";
import { dictionaries } from "../src/i18n";

const trip = (id: string, over: Partial<TripRow> = {}): TripRow => ({
  id, agency_id: "a", short: id, destination: id, scene: "zomin", category: "mountain", days: 1, start_time: "07:00", meet: "Chilonzor", photos: [],
  full_refund_days: 7, part_refund_percent: 50, extra_name: "", extra_price: 0,
  text: { uz: { name: id }, ru: { name: id }, en: { name: id } }, status: "live", return_reason: null, created_at: "2027-01-02", ...over,
});
const data: Data = {
  agencies: [{ id: "a", name: "A", phone: "", status: "pending", status_reason: null, mark: "A", color: "#000000", created_at: "2027-01-03", is_test: true }],
  documents: [{ agency_id: "a", kind: "licence", path: "a/l.pdf", uploaded_at: "" }],
  members: [], documentChanges: [], log: [], freeAfter: null,
  trips: [trip("draft", { status: "draft" }), trip("new", { status: "review" }), trip("sale"), trip("changed"), trip("sentBack"), trip("hid", { hidden_at: "2027-01-01" })],
  changes: [
    { trip_id: "changed", changes: { meet: "Olmazor" }, return_reason: null, created_at: "2027-01-01" },
    { trip_id: "sentBack", changes: { meet: "Olmazor" }, return_reason: "no", created_at: "2027-01-01" },
  ],
  departures: [{ id: "d", agency_id: "a", trip_id: "sale", date: "2027-02-01", capacity: 10, price: 100, child_price: 50, cancelled: false }],
  bookings: [
    { id: "online", agency_id: "a", departure_id: "d", code: "SA-1", name: "x", adults: 2, children: 1, source: "sair", status: "confirmed" },
    { id: "office", agency_id: "a", departure_id: "d", code: "SA-2", name: "y", adults: 1, children: 0, source: "office", status: "confirmed" },
    { id: "gone", agency_id: "a", departure_id: "d", code: "SA-3", name: "z", adults: 1, children: 0, source: "sair", status: "cancelled" },
  ],
  payments: [
    { booking_id: "online", amount: 250, way: "payme", created_at: "2027-01-01" },
    { booking_id: "office", amount: 100, way: "payme", created_at: "2027-01-01" },
    { booking_id: "gone", amount: 100, way: "click", created_at: "2027-01-02" },
  ],
  refunds: [{ booking_id: "gone", amount: 50, status: "done" }],
};

test("a trip is where Sair needs to see it", () => {
  assert.deepEqual(data.trips.map((t) => tripState(data, t)), [null, "review", "live", "change", "live", "hidden"]);
  assert.deepEqual(tripsIn(data, "review").map((x) => x.trip.id), ["new", "changed"]);
});
test("the queue is oldest first", () => assert.deepEqual(queue(data).map((q) => q.id), ["changed", "new", "a"]));
test("both documents are needed", () => assert.equal(complete(data, "a"), false));
test("a change lists only what differs, text by language", () => {
  const t = data.trips[2];
  assert.deepEqual(diff(t, { short: "new name", text: { ...t.text, ru: { name: "другое", about: "новое" } } }), [{ field: "name", lang: "ru", from: "sale", to: "другое" }, { field: "about", lang: "ru", from: "", to: "новое" }]);
});
test("seats sold counts confirmed bookings", () => assert.equal(sold(data, "sale"), 4));
test("only money paid through Sair is shown", () => {
  const list = tickets(data);
  assert.deepEqual(list.map((t) => t.code), ["SA-3", "SA-1"]);
  assert.deepEqual(sums(list), { paid: 350, returning: 0, returned: 50 });
});
test("every language has every text", () => {
  for (const [lang, dict] of Object.entries(dictionaries)) {
    assert.deepEqual(Object.keys(dict).sort(), Object.keys(dictionaries.uz).sort(), lang);
    assert.equal(dict["date.months"].split("|").length, 12);
  }
});
test("the three-trip rule shows only when it is on", () => {
  const a = { ...data.agencies[0], free_count: 2 };
  assert.equal(trust(data, a), null);
  assert.deepEqual(trust({ ...data, freeAfter: 3 }, a), { free: false, approved: 2, of: 3 });
});
test("Uzbek stands in for a missing translation", () => {
  const t = trip("x", { text: { uz: { name: "Zomin", inc: "Avtobus" }, ru: { name: "Зомин", inc: "" }, en: {} } });
  assert.equal(textIn(t, "ru").name, "Зомин");
  assert.equal(textIn(t, "ru").inc, "Avtobus");
  assert.equal(textIn(t, "en").name, "Zomin");
});
test("the plan reads as days and steps, the lists as items", () => {
  assert.deepEqual(programme("04:00 Yig'ilish · 04:30 Yo'l - shahar\n10:00 Trek · Dam"), [
    [{ time: "04:00", what: "Yig'ilish" }, { time: "04:30", what: "Yo'l - shahar" }],
    [{ time: "10:00", what: "Trek" }, { time: "", what: "Dam" }],
  ]);
  assert.deepEqual(programme(""), []);
  assert.deepEqual(listItems("Transport, Ovqat (nonushta, tushlik), 1,5 litr suv,"), ["Transport", "Ovqat (nonushta, tushlik)", "1,5 litr suv"]);
});
test("a replaced document waits for Sair until it is returned", () => {
  const change = { agency_id: "a", kind: "lease" as const, path: "a/new.pdf", uploaded_at: "2027-01-04", return_reason: null };
  const waiting = { ...data, documentChanges: [change, { ...change, kind: "licence" as const, return_reason: "no" }] };
  assert.deepEqual(newDocuments(waiting, "a").map((d) => d.kind), ["lease"]);
  assert.equal(queue(waiting).at(-1)!.kind, "document");
});
test("a changed start or destination is listed", () => {
  const t = data.trips[2];
  assert.deepEqual(diff(t, { from_city: "samarkand", text: { ...t.text, uz: { ...t.text.uz, to: "Zomin" } } }).map((d) => d.field), ["from_city", "to"]);
});
test("map points are drawn, not listed as numbers", () => {
  const t = trip("m", { from_lat: 41.3, from_lng: 69.2, to_lat: 39.9, to_lng: 68.4, route: [[41.3, 69.2], [39.9, 68.4]], route_km: 190, route_minutes: 200 });
  const changes = { to_lat: 40, route: null, route_km: null, route_minutes: null };
  assert.deepEqual(diff(t, changes), []);
  assert.deepEqual(roadChange(t, changes)?.after, { from: [41.3, 69.2], to: [40, 68.4], line: [], km: null, minutes: null });
  assert.equal(roadChange(t, { meet: "x" }), null);
  assert.equal(road(trip("none")), null);
});
