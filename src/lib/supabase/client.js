import { createBrowserClient } from '@supabase/ssr';

let client;

/** One browser client for the whole app. It uses the signed-in user's session, so row-level security applies. */
export function getSupabase() {
  if (!client) {
    client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    );
  }
  return client;
}
