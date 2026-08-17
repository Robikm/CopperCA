import { getSession, createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Dashboard from '@/components/Dashboard';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const { user, profile, isAdmin } = await getSession();
  if (!user) redirect('/login');
  if (!isAdmin && profile?.status !== 'approved') redirect('/pending');
  const sb = createClient();
  const { data: rows, error } = await sb.from('producers').select('*').order('node').order('kt_high', { ascending: false });
  if (error) return <main className="wrap"><div className="err">Could not load data: {error.message}</div></main>;
  return <Dashboard rows={rows || []} isAdmin={isAdmin} />;
}
