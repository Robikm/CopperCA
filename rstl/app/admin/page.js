import { getSession, createAdminClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { setStatus, deleteUser } from './actions';
export const dynamic = 'force-dynamic';

export default async function Admin({ searchParams }) {
  const { user, isAdmin } = await getSession();
  if (!user) redirect('/login');
  if (!isAdmin) redirect('/dashboard');
  const filter = searchParams?.status || 'pending';
  const sb = createAdminClient();
  let qy = sb.from('profiles').select('*').order('created_at', { ascending: false });
  if (filter !== 'all') qy = qy.eq('status', filter);
  const { data: leads } = await qy;
  const { data: counts } = await sb.from('lead_counts').select('*');
  const c = Object.fromEntries((counts||[]).map(x=>[x.status,x.count]));

  return (<main className="wrap" style={{display:'grid',gap:20}}>
    <header style={{display:'flex',justifyContent:'space-between',alignItems:'flex-end',flexWrap:'wrap',gap:16}}>
      <div><div className="eyebrow" style={{marginBottom:8}}>Admin · {user.email}</div><h1 style={{fontSize:36,textTransform:'uppercase'}}>Access requests</h1></div>
      <div className="stats"><div className="stat"><b>{c.pending||0}</b><small>pending</small></div><div className="stat"><b>{c.approved||0}</b><small>approved</small></div><div className="stat"><b>{c.rejected||0}</b><small>rejected</small></div></div>
    </header>
    <div className="filters">{['pending','approved','rejected','all'].map(s=><a key={s} className={'chip'+(filter===s?' on':'')} href={`/admin?status=${s}`}>{s}</a>)}</div>
    <section className="panel">
      {(!leads||leads.length===0) ? <p style={{color:'var(--muted)',margin:0}}>No {filter==='all'?'':filter} requests.</p> :
      <div className="tablewrap"><table style={{minWidth:1100}}>
        <thead><tr><th>Submitted</th><th>Name / email</th><th>Company / role</th><th>Country</th><th>Contact</th><th>Interest</th><th>Message</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{leads.map(l=><tr key={l.id}>
          <td className="mono" style={{whiteSpace:'nowrap'}}>{new Date(l.created_at).toLocaleDateString()}<br/><small style={{color:'var(--muted)'}}>{new Date(l.created_at).toLocaleTimeString()}</small></td>
          <td className="name">{l.full_name||'—'}<small>{l.email}</small></td>
          <td>{l.company||'—'}<br/><small style={{color:'var(--muted)'}}>{l.job_title||''}</small></td>
          <td>{l.country||'—'}</td>
          <td style={{fontSize:12}}>{l.phone && <div>☎ {l.phone}</div>}{l.whatsapp && <div>WA {l.whatsapp}</div>}{!l.phone&&!l.whatsapp&&'—'}</td>
          <td style={{fontSize:12,maxWidth:220}}>{(l.metals||[]).join(', ')||'—'}{l.monthly_volume && <div style={{color:'var(--muted)'}}>{l.monthly_volume}</div>}{l.heard_from && <div style={{color:'var(--muted)'}}>via {l.heard_from}</div>}</td>
          <td className="note">{l.message||'—'}{l.admin_note && <div style={{color:'var(--amber)',marginTop:4}}>note: {l.admin_note}</div>}</td>
          <td><span className={'tag '+l.status}>{l.status}</span>{l.reviewed_at && <div style={{fontSize:11,color:'var(--muted)'}}>{new Date(l.reviewed_at).toLocaleDateString()}</div>}</td>
          <td style={{whiteSpace:'nowrap'}}>
            <form action={setStatus} style={{display:'grid',gap:6}}>
              <input type="hidden" name="id" value={l.id}/>
              <input name="note" placeholder="internal note" defaultValue={l.admin_note||''} style={{width:160,padding:'4px 6px',fontSize:12}}/>
              <div style={{display:'flex',gap:6}}>
                {l.status!=='approved' && <button className="btn small" name="status" value="approved">Approve</button>}
                {l.status!=='rejected' && <button className="btn danger small" name="status" value="rejected">Reject</button>}
                {l.status!=='pending' && <button className="btn ghost small" name="status" value="pending">Reset</button>}
              </div>
            </form>
            <form action={deleteUser} style={{marginTop:6}}><input type="hidden" name="id" value={l.id}/><button className="btn ghost small" style={{color:'var(--red)'}}>Delete user</button></form>
          </td>
        </tr>)}</tbody>
      </table></div>}
    </section>
    <p className="foot">Approving flips the account to <b>approved</b>; the user can sign in and open the dashboard immediately (row-level security in the database enforces this, not just the UI). To edit producer data: Supabase → Table editor → producers. To add another admin: insert their email into <span className="mono">admin_emails</span>.</p>
  </main>);
}
