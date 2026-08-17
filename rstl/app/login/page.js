'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function Login() {
  const sb = createClient(); const router = useRouter();
  const [email,setEmail]=useState(''); const [pw,setPw]=useState(''); const [err,setErr]=useState(''); const [busy,setBusy]=useState(false);
  async function submit(){ setBusy(true); setErr('');
    const { error } = await sb.auth.signInWithPassword({ email, password: pw });
    setBusy(false);
    if (error) return setErr(error.message);
    router.push('/dashboard'); router.refresh();
  }
  return (<main className="wrap"><div className="card">
    <h1>Sign in</h1><p className="sub">Verified counterparties only.</p>
    <label>Email</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} />
    <label>Password</label><input type="password" value={pw} onChange={e=>setPw(e.target.value)} onKeyDown={e=>e.key==='Enter'&&submit()} />
    {err && <div className="err">{err}</div>}
    <div style={{marginTop:18,display:'flex',gap:12,alignItems:'center'}}>
      <button className="btn" onClick={submit} disabled={busy}>{busy?'…':'Sign in'}</button>
      <Link href="/register" style={{fontSize:13}}>No account? Request access</Link>
    </div>
  </div></main>);
}
