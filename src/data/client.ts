import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

// Its own storage key, so signing in here never touches an agency sign-in on the same computer.
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: "sair-superadmin" } });
