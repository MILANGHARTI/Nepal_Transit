import "server-only";

import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const serverConfigSchema = z.object({
  url: z.string().url(),
  serviceRoleKey: z.string().min(20),
});

export function createSupabaseAdmin() {
  const config = serverConfigSchema.safeParse({
    url: process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
  if (!config.success) {
    throw new Error("Hosted Native Route writes are not configured.");
  }
  return createClient(config.data.url, config.data.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
