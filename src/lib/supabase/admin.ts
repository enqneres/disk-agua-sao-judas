import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Cliente com service_role: ignora a RLS. Use SOMENTE em código de servidor
 * (Server Actions / Route Handlers / Server Components) e sempre após validar a entrada.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase não configurado (variáveis de ambiente ausentes).");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
