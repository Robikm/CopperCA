'use server';
import { revalidatePath } from 'next/cache';
import { getSession, createAdminClient } from '@/lib/supabase/server';

async function requireAdmin() {
  const { user, isAdmin } = await getSession();
  if (!user || !isAdmin) throw new Error('Not authorised');
  return user;
}

export async function setStatus(formData) {
  const admin = await requireAdmin();
  const id = formData.get('id'); const status = formData.get('status'); const note = formData.get('note') || null;
  if (!['approved','rejected','pending'].includes(status)) throw new Error('bad status');
  const sb = createAdminClient();
  const { error } = await sb.from('profiles').update({ status, admin_note: note, reviewed_at: new Date().toISOString(), reviewed_by: admin.email }).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin');
}

export async function deleteUser(formData) {
  await requireAdmin();
  const id = formData.get('id');
  const sb = createAdminClient();
  const { error } = await sb.auth.admin.deleteUser(id);   // cascades to profiles
  if (error) throw new Error(error.message);
  revalidatePath('/admin');
}
