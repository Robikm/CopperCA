'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

const METALS = ['Copper cathode','Copper blister/anode','Copper concentrate','Cobalt hydroxide','Cobalt metal','Sulphur','Sulphuric acid','Manganese','Zinc','Lithium','Other'];
const HEARD = ['Referral / colleague','LinkedIn','Web search','Conference / DRC Mining Week','Existing RSTL client','Other'];

export default function Register() {
  const sb = createClient();
  const [f,setF]=useState({full_name:'',email:'',password:'',company:'',job_title:'',country:'',phone:'',whatsapp:'',metals:[],monthly_volume:'',heard_from:'',message:''});
  const [err,setErr]=useState(''); const [done,setDone]=useState(false); const [busy,setBusy]=useState(false);
  const set=(k)=>e=>setF({...f,[k]:e.target.value});
  const toggle=(m)=>setF({...f,metals:f.metals.includes(m)?f.metals.filter(x=>x!==m):[...f.metals,m]});
  async function submit(){
    setErr('');
    if(!f.full_name||!f.email||!f.password||!f.company||!f.country) return setErr('Name, email, password, company and country are required.');
    if(f.password.length<8) return setErr('Password must be at least 8 characters.');
    setBusy(true);
    const { email, password, ...meta } = f;
    const { error } = await sb.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: `${window.location.origin}/auth/callback` } });
    setBusy(false);
    if(error) return setErr(error.message);
    setDone(true);
  }
  if(done) return (<main className="wrap"><div className="card">
    <h1>Request received</h1>
    <p className="sub">Check your inbox to confirm your email. Your account is now <b>pending review</b>. RSTL verifies every applicant personally — expect a reply within 1–2 business days. Once approved you'll be able to sign in and open the dashboard.</p>
    <a href="/login" className="btn">Go to sign in</a>
  </div></main>);
  return (<main className="wrap"><div className="card wide">
    <h1>Request access</h1><p className="sub">Tell us who you are. Access is opened manually after verification.</p>
    <div className="row2">
      <div><label>Full name *</label><input value={f.full_name} onChange={set('full_name')} /></div>
      <div><label>Work email *</label><input type="email" value={f.email} onChange={set('email')} /></div>
    </div>
    <label>Password * (min 8)</label><input type="password" value={f.password} onChange={set('password')} />
    <div className="row2">
      <div><label>Company *</label><input value={f.company} onChange={set('company')} /></div>
      <div><label>Role / title</label><input value={f.job_title} onChange={set('job_title')} placeholder="e.g. Head of Trading" /></div>
    </div>
    <div className="row2">
      <div><label>Country *</label><input value={f.country} onChange={set('country')} /></div>
      <div><label>Monthly volume of interest</label><input value={f.monthly_volume} onChange={set('monthly_volume')} placeholder="e.g. 500–2,000 MT cathode" /></div>
    </div>
    <div className="row2">
      <div><label>Phone</label><input value={f.phone} onChange={set('phone')} placeholder="+..." /></div>
      <div><label>WhatsApp</label><input value={f.whatsapp} onChange={set('whatsapp')} placeholder="+..." /></div>
    </div>
    <label>Metals / products of interest</label>
    <div className="checks">{METALS.map(m=><label key={m}><input type="checkbox" checked={f.metals.includes(m)} onChange={()=>toggle(m)} />{m}</label>)}</div>
    <label>How did you hear about RSTL Africa?</label>
    <select value={f.heard_from} onChange={set('heard_from')}><option value="">—</option>{HEARD.map(h=><option key={h}>{h}</option>)}</select>
    <label>Anything else (what you're looking to buy/sell/move)</label>
    <textarea rows={3} value={f.message} onChange={set('message')} />
    {err && <div className="err">{err}</div>}
    <div style={{marginTop:18}}><button className="btn" onClick={submit} disabled={busy}>{busy?'Submitting…':'Submit request'}</button></div>
    <p style={{fontSize:12,color:'var(--muted)',marginTop:12}}>By submitting you agree that RSTL Africa may contact you to verify your details. We don't share your information.</p>
  </div></main>);
}
