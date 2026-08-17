import { getSession } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
export default async function Pending() {
  const { user, profile, isAdmin } = await getSession();
  if (!user) redirect('/login');
  if (isAdmin || profile?.status === 'approved') redirect('/dashboard');
  const rejected = profile?.status === 'rejected';
  return (<main className="wrap"><div className="card">
    <h1>{rejected ? 'Access not granted' : 'Pending verification'}</h1>
    <p className="sub">{rejected
      ? 'We were not able to verify this request. If you believe this is a mistake, contact RSTL Africa directly with your company details.'
      : `Thanks ${profile?.full_name || ''}. Your request from ${profile?.company || 'your company'} is in the queue. RSTL reviews every applicant personally — you'll receive an email when access is opened.`}</p>
    <div className="eyebrow">Submitted {profile?.created_at ? new Date(profile.created_at).toLocaleString() : ''}</div>
  </div></main>);
}
