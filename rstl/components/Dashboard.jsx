'use client';
import { useEffect, useMemo, useRef, useState } from 'react';

const NODE_X = {"Kolwezi":110,"Fungurume":330,"Kambove":500,"Likasi":610,"Kipoi":700,"Lubumbashi":840,"Sakania":990,"North-Western":1110,"Zambia Copperbelt":1200,"Central Zambia":1330};
const TIER_COL = {Major:"#C97D2C",Mid:"#D9B24A",Small:"#3FA184",Blister:"#4F86C6",Project:"#9B7BB8",NotCathode:"#666"};
const TIER_LBL = {Major:"Major",Mid:"Mid-tier",Small:"Small",Blister:"Blister/anode",Project:"Project",NotCathode:"Not cathode"};
const KAMBOVE_REGION = ["Kambove","Likasi","Kipoi","Fungurume"];
const nodeOrder = Object.keys(NODE_X);
const mid = r => (Number(r.kt_low)+Number(r.kt_high))/2;
const gm = r => `https://www.google.com/maps?q=${r.lat},${r.lng}`;
const ktLabel = r => Number(r.kt_high)===0 ? '—' : (Number(r.kt_low)===Number(r.kt_high) ? r.kt_low : `${r.kt_low}–${r.kt_high}`);

export default function Dashboard({ rows, isAdmin }) {
  const [q,setQ]=useState(''); const [country,setCountry]=useState(''); const [tier,setTier]=useState(''); const [node,setNode]=useState('');
  const [access,setAccess]=useState(''); const [product,setProduct]=useState(''); const [openOnly,setOpenOnly]=useState(false); const [kambove,setKambove]=useState(false);
  const [sortK,setSortK]=useState('node'); const [sortDir,setSortDir]=useState(1); const [hl,setHl]=useState(null);
  const mapRef=useRef(null); const markersRef=useRef({}); const leafletRef=useRef(null);

  const val=(r,k)=>{ if(k==='kt')return mid(r); if(k==='node')return nodeOrder.indexOf(r.node)*1000+(r.country==='Zambia'?500:0)-mid(r); if(k==='conf')return r.confidence; return String(r[k]||'').toLowerCase(); };
  const list = useMemo(()=> rows.filter(r=>
      (!q||[r.name,r.owner,r.node,r.note,r.process].join(' ').toLowerCase().includes(q.toLowerCase()))&&
      (!country||r.country===country)&&(!tier||r.tier===tier)&&(!node||r.node===node)&&(!access||r.access===access)&&(!product||r.product===product)&&
      (!openOnly||r.access==='Open')&&(!kambove||KAMBOVE_REGION.includes(r.node)))
    .sort((a,b)=>{const x=val(a,sortK),y=val(b,sortK);return (x>y?1:x<y?-1:0)*sortDir;}), [rows,q,country,tier,node,access,product,openOnly,kambove,sortK,sortDir]);
  const shown = useMemo(()=>new Set(list.map(r=>r.id)),[list]);

  const stats = useMemo(()=>({
    drc: rows.filter(r=>r.country==='DRC'&&['Major','Mid','Small'].includes(r.tier)).length,
    zm: rows.filter(r=>r.country==='Zambia'&&['Major','Mid','Small'].includes(r.tier)).length,
    bl: rows.filter(r=>r.tier==='Blister').length,
    openN: rows.filter(r=>r.access==='Open').length,
    openKt: Math.round(rows.filter(r=>r.access==='Open').reduce((a,r)=>a+mid(r),0)/10)*10,
  }),[rows]);

  // Leaflet map
  useEffect(()=>{ let cancelled=false;
    import('leaflet').then(L=>{ if(cancelled||mapRef.current) return;
      leafletRef.current=L;
      const map=L.map('map',{scrollWheelZoom:false}).setView([-11.6,26.9],7); mapRef.current=map;
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap',maxZoom:18}).addTo(map);
      rows.forEach(r=>{ const m=L.circleMarker([r.lat,r.lng],{radius:Math.max(5,Math.sqrt(Math.max(mid(r),1))*1.3),color:'#15181C',weight:1,fillColor:TIER_COL[r.tier],fillOpacity:.9}).addTo(map);
        m.bindPopup(`<b>${r.name}</b><br>${r.owner||''}<br>${r.process||''}<br>${r.product} · ${ktLabel(r)} kt/yr · ${TIER_LBL[r.tier]} · ${r.access}<br><a href="${gm(r)}" target="_blank" rel="noopener">Open in Google Maps ↗</a>`);
        m.on('click',()=>setHl(r.id)); markersRef.current[r.id]=m; });
    });
    return ()=>{cancelled=true;};
  },[rows]);
  useEffect(()=>{ Object.entries(markersRef.current).forEach(([id,m])=>m.setStyle({opacity:shown.has(+id)?1:.15,fillOpacity:shown.has(+id)?.9:.12})); },[shown]);
  useEffect(()=>{ const map=mapRef.current; if(!map) return; if(kambove) map.fitBounds([[-11.15,26.2],[-10.55,27.2]]); else map.setView([-11.6,26.9],7); },[kambove]);
  function focus(id){ setHl(id); const r=rows.find(x=>x.id===id); const map=mapRef.current; if(r&&map){ map.setView([r.lat,r.lng],10); markersRef.current[id]?.openPopup(); } document.querySelector(`tr[data-id="${id}"]`)?.scrollIntoView({block:'nearest',behavior:'smooth'}); }
  function sortBy(k){ if(sortK===k) setSortDir(-sortDir); else { setSortK(k); setSortDir(1);} }
  function reset(){ setQ('');setCountry('');setTier('');setNode('');setAccess('');setProduct('');setOpenOnly(false);setKambove(false); }
  function csv(){ const h=["Name","Owner","Country","Node","Lat","Lng","Product","Process","kt low","kt high","LME","Tier","Access","Confidence","Note","Google Maps"];
    const esc=v=>`"${String(v??'').replace(/"/g,'""')}"`;
    const body=list.map(r=>[r.name,r.owner,r.country,r.node,r.lat,r.lng,r.product,r.process,r.kt_low,r.kt_high,r.lme,TIER_LBL[r.tier],r.access,r.confidence,r.note,gm(r)].map(esc).join(',')).join('\n');
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([h.join(',')+'\n'+body],{type:'text/csv'})); a.download='rstl_copperbelt_producers.csv'; a.click(); }

  // corridor strip
  const strip = useMemo(()=>{ const per={}; rows.forEach(r=>{(per[r.node]=per[r.node]||[]).push(r);}); const out=[];
    Object.entries(per).forEach(([n,arr])=>{ const x0=NODE_X[n]??1350; const k=arr.length; arr.sort((a,b)=>mid(b)-mid(a));
      arr.forEach((r,j)=>{ const rad=Math.max(4,Math.sqrt(Math.max(mid(r),1))*1.6); const spread=Math.min(90,k*16); const dx=(j-(k-1)/2)*(spread/Math.max(k-1,1)); const dy=(j%2?-1:1)*(20+((j*23)%50)); out.push({r,x:x0+dx,y:150+dy,rad}); }); });
    return out; },[rows]);

  return (<main className="wrap" style={{display:'grid',gap:20}}>
    <header style={{display:'flex',justifyContent:'space-between',alignItems:'flex-end',gap:24,flexWrap:'wrap'}}>
      <div><div className="eyebrow" style={{marginBottom:8}}>RSTL Africa · Copperbelt corridor intelligence</div>
        <h1 style={{fontSize:40,lineHeight:1,textTransform:'uppercase'}}>Copper cathode & <span style={{color:'var(--copper)'}}>blister</span> producers — DRC & Zambia</h1></div>
      <div className="stats">
        <div className="stat"><b>{stats.drc}</b><small>DRC cathode plants</small></div>
        <div className="stat"><b>{stats.zm}</b><small>Zambia cathode plants</small></div>
        <div className="stat"><b>{stats.bl}</b><small>blister / anode</small></div>
        <div className="stat"><b>{stats.openN}</b><small>open-market sellers</small></div>
        <div className="stat"><b>~{stats.openKt} kt</b><small>open pool / yr</small></div>
      </div>
    </header>

    <section className="panel">
      <h2>Corridor strip <small>Kolwezi → Fungurume → Kambove → Likasi → Lubumbashi → Kasumbalesa → Zambian Copperbelt. Circle size = est. kt/yr. Click to locate.</small></h2>
      <svg id="corridor" viewBox="0 0 1400 260" xmlns="http://www.w3.org/2000/svg">
        <line x1="60" y1="150" x2="1370" y2="150" stroke="#3a4249" strokeWidth="2"/>
        <line x1="1040" y1="60" x2="1040" y2="240" stroke="#3a4249" strokeDasharray="4 4"/><text x="1046" y="72">ZAMBIA →</text><text x="990" y="72" textAnchor="end">← DRC</text>
        {Object.entries(NODE_X).map(([n,x])=><g className="node" key={n}><line x1={x} y1="142" x2={x} y2="158" stroke="#7a838b"/><text x={x} y="245" textAnchor="middle">{n.toUpperCase()}</text></g>)}
        {strip.map(({r,x,y,rad})=><g key={r.id} className={'plant'+(shown.has(r.id)?'':' dim')} onClick={()=>focus(r.id)}><title>{r.name} — {ktLabel(r)} kt</title><circle cx={x} cy={y} r={rad} fill={TIER_COL[r.tier]} fillOpacity=".85" stroke="#15181C" strokeWidth="1.5"/></g>)}
      </svg>
      <div className="legend">
        <span><i style={{background:'var(--copper)'}}/>Major (offtake locked)</span><span><i style={{background:'var(--amber)'}}/>Mid-tier</span><span><i style={{background:'var(--malachite)'}}/>Small tier (open market)</span>
        <span><i style={{background:'var(--blue)'}}/>Blister / anode smelter</span><span><i style={{background:'var(--violet)'}}/>Project / restart</span><span><i style={{background:'#666'}}/>Not metal (ore / concentrate)</span>
      </div>
    </section>

    <section className="grid2">
      <div className="panel"><h2>Map <small>each pin links to Google Maps</small></h2><div id="map"/><div className="foot">Coordinates are plant-site approximations (~1–3 km).</div></div>
      <div className="panel"><h2>How to read this <small>trader's notes</small></h2>
        <p style={{margin:'0 0 10px'}}>DRC cathode is almost entirely SX-EW from oxide/tailings feed, 99.99% Cu, mostly non-LME brands. Zambian cathode is largely electro-refined from smelter anode, LME-grade, concentrated in Mopani and KCM.</p>
        <p style={{margin:'0 0 10px'}}><b>Market access</b> is the field that matters. <span className="acc-Locked">Locked</span> = parent markets it. <span className="acc-Partial">Partial</span> = some spot tonnage reaches traders. <span className="acc-Open">Open</span> = sells FOT plant / Lubumbashi–Kolwezi warehouse, cash-against-documents, discount to LME.</p>
        <p style={{margin:'0 0 10px'}}><b>Blister/anode:</b> the big smelters are locked to owners/China. Tradeable blister comes from the Chinese blast-furnace cluster around Lubumbashi and Likasi — off-grade 95–98% Cu, priced LME minus TC/RC and penalties.</p>
        <p style={{margin:'0 0 10px'}}><b>Policy:</b> DRC banned copper/cobalt concentrate exports on 29 Jun 2026; cathode, blister and metal remain free.</p>
        <p style={{margin:0}}><b>Confidence</b> ●●● verified from company/exchange data · ●●○ consistent with trade knowledge · ●○○ likely changed; confirm before quoting.</p>
      </div>
    </section>

    <section className="panel">
      <h2>All producers by mine <small>{list.length} of {rows.length} shown</small></h2>
      <div className="filters">
        <input placeholder="Search name, owner, node, note…" value={q} onChange={e=>setQ(e.target.value)} />
        <select value={country} onChange={e=>setCountry(e.target.value)}><option value="">Country: all</option><option>DRC</option><option>Zambia</option></select>
        <select value={tier} onChange={e=>setTier(e.target.value)}><option value="">Tier: all</option>{Object.entries(TIER_LBL).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
        <select value={node} onChange={e=>setNode(e.target.value)}><option value="">Node: all</option>{[...new Set(rows.map(r=>r.node))].map(n=><option key={n}>{n}</option>)}</select>
        <select value={access} onChange={e=>setAccess(e.target.value)}><option value="">Access: all</option><option>Open</option><option>Partial</option><option>Locked</option><option>None</option></select>
        <select value={product} onChange={e=>setProduct(e.target.value)}><option value="">Product: all</option>{[...new Set(rows.map(r=>r.product))].map(p=><option key={p}>{p}</option>)}</select>
        <span className={'chip'+(openOnly?' on':'')} onClick={()=>setOpenOnly(!openOnly)}>Open-market pool only</span>
        <span className={'chip'+(kambove?' on':'')} onClick={()=>setKambove(!kambove)}>Kambove region</span>
        <button className="btn ghost small" onClick={reset}>Reset</button>
        <button className="btn ghost small" onClick={csv}>Download CSV</button>
      </div>
      <div className="tablewrap"><table style={{minWidth:1180}}>
        <thead><tr>
          {[['name','Mine / plant'],['owner','Owner / operator'],['country','Country'],['node','Node'],['product','Product'],['process','Process'],['kt','Est. kt Cu/yr'],['lme','LME brand'],['tier','Tier'],['access','Market access'],['conf','Conf.']].map(([k,l])=><th key={k} className={sortK===k?'sorted':''} onClick={()=>sortBy(k)}>{l}</th>)}
          <th>Note</th><th>Map</th>
        </tr></thead>
        <tbody>{list.map(r=><tr key={r.id} data-id={r.id} className={hl===r.id?'hl':''} onClick={()=>focus(r.id)}>
          <td className="name">{r.name}<small>{Number(r.lat).toFixed(3)}, {Number(r.lng).toFixed(3)}</small></td>
          <td>{r.owner}</td><td>{r.country}</td><td>{r.node}</td><td className="mono" style={{whiteSpace:'nowrap'}}>{r.product}</td><td>{r.process}</td>
          <td className="mono">{ktLabel(r)}</td><td>{r.lme}</td>
          <td><span className={'tag '+r.tier}>{TIER_LBL[r.tier]}</span></td>
          <td className={'acc-'+r.access}>{r.access}</td>
          <td className="conf">{[1,2,3].map(i=><i key={i} className={r.confidence>=i?'on':''}/>)}</td>
          <td className="note">{r.note}</td>
          <td style={{whiteSpace:'nowrap'}}><a href={gm(r)} target="_blank" rel="noopener" onClick={e=>e.stopPropagation()}>Google Maps ↗</a></td>
        </tr>)}</tbody>
      </table></div>
      <div className="foot">Figures are nameplate or recent run-rate estimates for the stated product (kt Cu/yr). Ownership as understood Aug 2026. {isAdmin && 'Admin: edit rows in Supabase → Table editor → producers.'}</div>
    </section>
  </main>);
}
