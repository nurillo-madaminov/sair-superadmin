import type { Data } from "@/domain/model";
import { supabase } from "./client";

const PAGE = 1000;

/** Every row of a table: the API returns at most a page at a time. */
async function all<T>(table: string, order: string[], columns = "*"): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    let query = supabase.from(table).select(columns).range(from, from + PAGE - 1);
    for (const column of order) query = query.order(column);
    const { data, error } = await query;
    if (error) throw error;
    rows.push(...(data as T[]));
    if (data.length < PAGE) return rows;
  }
}

export async function load(): Promise<Data> {
  const [agencies, documents, documentChanges, members, trips, changes, departures, bookings, payments, refunds, log, rules] = await Promise.all([
    all<Data["agencies"][number]>("agencies", ["created_at", "id"]),
    all<Data["documents"][number]>("agency_documents", ["agency_id", "kind"]),
    all<Data["documentChanges"][number]>("agency_document_changes", ["agency_id", "kind"]),
    all<Data["members"][number]>("members", ["id"]),
    all<Data["trips"][number]>("trips", ["created_at", "id"]),
    all<Data["changes"][number]>("trip_changes", ["trip_id"]),
    all<Data["departures"][number]>("departures", ["date", "id"]),
    all<Data["bookings"][number]>("bookings", ["id"]),
    all<Data["payments"][number]>("payments", ["id"]),
    all<Data["refunds"][number]>("refunds", ["id"]),
    supabase.from("sair_log").select("*").order("id", { ascending: false }).limit(20),
    supabase.rpc("sair_rules"),
  ]);
  if (log.error) throw log.error;
  if (rules.error) throw rules.error;
  return { agencies, documents, documentChanges, members, trips, changes, departures, bookings, payments, refunds, log: log.data, freeAfter: rules.data?.free_after ?? null };
}

/** Whether the signed-in person is on Sair's staff list. The database checks it again on every request. */
export async function isStaff(userId: string) {
  const { data, error } = await supabase.from("platform_admins").select("user_id").eq("user_id", userId);
  if (error) throw error;
  return data.length > 0;
}
