import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createClient as createSbClient } from '@supabase/supabase-js';

export function createClient() {
  const store = cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() { return store.getAll(); },
      setAll(list) { try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch {} },
    },
  });
}

// Service-role client: server only, bypasses RLS. Used by admin actions after we verify is_admin.
export function createAdminClient() {
  return createSbClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
}

export async function getSession() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { user: null, profile: null, isAdmin: false };
  const [{ data: profile }, { data: isAdmin }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', user.id).single(),
    sb.rpc('is_admin'),
  ]);
  return { user, profile, isAdmin: !!isAdmin };
}
