import Link from 'next/link';
export default function Landing() {
  return (<>
    <section className="hero">
      <div className="eyebrow" style={{marginBottom:12}}>Central African Copperbelt · DRC · Zambia · Tanzania · South Africa</div>
      <h1>Producer intelligence for <span>copper, cobalt & sulphur</span> traders</h1>
      <p>Who produces cathode and blister, where exactly, who owns it, how much, and whether you can actually buy from them. Mapped plant-by-plant along the Kolwezi–Lubumbashi–Copperbelt corridor by a team that has moved metal on that road since 2013.</p>
      <div style={{display:'flex',gap:12}}>
        <Link href="/register" className="btn">Request access</Link>
        <Link href="/login" className="btn ghost">Sign in</Link>
      </div>
      <p style={{fontSize:13,color:'var(--muted)',marginTop:16}}>Access is granted manually after verification. Traders, refiners, financiers and logistics operators only.</p>
    </section>
    <section className="feat">
      <div className="panel"><h3>59 sites, pinned</h3><p>Every cathode and blister producer in DRC and Zambia with coordinates, owner, process, volume, LME status and a Google Maps link.</p></div>
      <div className="panel"><h3>Market access, not just capacity</h3><p>Each plant is flagged Locked / Partial / Open so you know where spot tonnage exists — the ~12 open-market sellers RSTL works with.</p></div>
      <div className="panel"><h3>Ground truth</h3><p>Confidence ratings on every line. What's verified, what's trade knowledge, what changed hands last month. Updated as we see it on the road.</p></div>
    </section>
  </>);
}
