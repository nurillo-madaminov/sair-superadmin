import { supabase } from "./client";

async function call(name: string, args: Record<string, unknown>) {
  const { error } = await supabase.rpc(name, args);
  if (error) throw error;
}

export const reviewAgency = (agency_id: string, status: "approved" | "rejected" | "suspended", reason?: string) =>
  call("review_agency", { agency_id, status, reason: reason ?? null });
export const reviewDocument = (agency_id: string, kind: "licence" | "lease", approve: boolean, reason?: string) =>
  call("review_agency_document", { agency_id, kind, approve, reason: reason ?? null });
export const reviewTrip = (trip_id: string, approve: boolean, reason?: string) => call("review_trip", { trip_id, approve, reason: reason ?? null });
export const setTripHidden = (trip_id: string, hidden: boolean, reason?: string) => call("set_trip_hidden", { trip_id, hidden, reason: reason ?? null });
export const setFreeTrips = (agency_id: string, free: boolean) => call("set_free_trips", { agency_id, free });

/** A link to a private document that stops working after five minutes. */
export async function documentUrl(path: string) {
  const { data, error } = await supabase.storage.from("agency-documents").createSignedUrl(path, 300);
  if (error) throw error;
  return data.signedUrl;
}

export const agencyPhotoUrl = (path: string) => supabase.storage.from("agency-photos").getPublicUrl(path).data.publicUrl;
export const photoUrl = (path: string) => supabase.storage.from("trip-photos").getPublicUrl(path).data.publicUrl;
