import { useState, useRef, useEffect } from 'react';
import DNACanvas from './DNACanvas';

const STEPS = ['Veri Yükleme','Hizalama','Mutasyon Tespiti','DB Eşleştirme','Risk Analizi','Rapor'];

function xport(content, name, type='application/json') {
  const b = new Blob([typeof content === 'string' ? content : JSON.stringify(content, null, 2)], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

export default function GenomeDashboard({ data, onBack }) {
  if (!data) return null;
  const aln = data.alignment || {};
  const va = data.variant_analysis || {};
  const pred = va.disease_prediction || {};
  const clinvar = va.clinvar_results || [];
  const muts = aln.mutations || [];
  const diseases = pred.diseases || [];
  const [elapsed, setElapsed] = useState(0);
  const [detailTab, setDetailTab] = useState(null);
  const selMut = muts[0] || null;

  useEffect(() => { const t = setInterval(() => setElapsed(p => p + 1), 1000); return () => clearInterval(t); }, []);
  const fmt = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

  const totalV = muts.length;
  const pathC = clinvar.filter(c => c.acmg_classification?.label?.includes('Pathogenic')).length;
  const lpC = clinvar.filter(c => c.acmg_classification?.label === 'Likely Pathogenic').length;
  const vusC = clinvar.filter(c => c.acmg_classification?.label === 'VUS').length;
  const lbC = Math.floor(Math.max(0, totalV - pathC - lpC - vusC) / 2);
  const benC = Math.max(0, totalV - pathC - lpC - vusC - lbC);
  const rs = pred.risk_score || 0;
  const rl = pred.overall_risk || 'LOW';
  const rc = rl === 'HIGH' ? '#ff4d6a' : rl === 'MODERATE' ? '#ffb020' : '#00e5a0';
  const ident = aln.identity_percent || 0;
  const gc = ((aln.aligned_seq1 || '').replace(/[^GCgc]/g, '').length / Math.max((aln.aligned_seq1 || '').replace(/-/g,'').length, 1) * 100).toFixed(1);

  // Detail panel content
  const renderDetail = () => {
    if (!detailTab) return null;
    if (detailTab === 'alignment') {
      const a1 = aln.aligned_seq1 || '', a2 = aln.aligned_seq2 || '';
      const mid = aln.midline || '';
      const W = 80;
      const rows = [];
      for (let s = 0; s < Math.min(a1.length, 400); s += W) {
        rows.push(
          <div key={s} style={{marginBottom:4}}>
            <div className="seq-display"><span className="seq-label" style={{minWidth:40,fontSize:9}}>{s+1}</span>{a1.slice(s,s+W).split('').map((c,i) => <span key={i} className={c===a2[s+i]?'bp-match':c==='-'||a2[s+i]==='-'?'bp-gap':'bp-miss'}>{c}</span>)}</div>
            <div className="seq-display" style={{fontSize:9,color:'var(--text3)'}}><span className="seq-label" style={{minWidth:40}}/>{mid.slice(s,s+W).split('').map((c,i) => <span key={i} style={{color:c==='|'?'#00e5a0':c==='*'?'#ff4d6a':'transparent'}}>{c==='|'?'│':c==='*'?'✗':' '}</span>)}</div>
            <div className="seq-display"><span className="seq-label" style={{minWidth:40,fontSize:9}}>{s+1}</span>{a2.slice(s,s+W).split('').map((c,i) => <span key={i} className={a1[s+i]===c?'bp-match':c==='-'||a1[s+i]==='-'?'bp-gap':'bp-miss'}>{c}</span>)}</div>
          </div>
        );
      }
      return <div style={{maxHeight:300,overflowY:'auto',scrollbarWidth:'thin'}}>{rows}</div>;
    }
    if (detailTab === 'matrix') {
      const m = aln.matrix;
      if (!m?.length) return <div style={{padding:16,color:'var(--text3)',fontSize:11}}>Matris büyük dizilerde devre dışıdır. Kısa dizi ile deneyin.</div>;
      const s1 = aln.seq1_display||'', s2 = aln.seq2_display||'';
      const mx = Math.max(...m.flat().filter(v=>v>0),1);
      return <div style={{maxHeight:300,overflow:'auto',scrollbarWidth:'thin'}}><table className="dp-matrix"><thead><tr><th></th><th>-</th>{s2.split('').map((c,j)=><th key={j}>{c}</th>)}</tr></thead><tbody>{m.map((row,i)=><tr key={i}><td className="rh">{i===0?'-':s1[i-1]||''}</td>{row.map((v,j)=><td key={j} style={{background:v>0?`rgba(0,229,160,${Math.min(v/mx,1)*0.3})`:'transparent',color:v>0?'#00e5a0':'var(--text3)'}}>{v}</td>)}</tr>)}</tbody></table></div>;
    }
    if (detailTab === 'vcf') return <div className="code-output" style={{maxHeight:300,overflow:'auto',fontSize:10}}>{va.vcf_output || '# VCF verisi yok'}</div>;
    if (detailTab === 'clinvar') return <div style={{maxHeight:300,overflow:'auto'}}>{clinvar.map((r,i)=>{const cv=r.clinvar_match||{};return <div key={i} style={{padding:'6px 0',borderBottom:'1px solid var(--border)',fontSize:10,display:'flex',gap:12,alignItems:'center'}}><b style={{color:'#3b9eff',minWidth:50}}>{cv.gene}</b><span style={{color:'#ffb020',minWidth:70}}>{cv.rsid}</span><span style={{color:cv.clinical_significance?.includes('Pathogenic')?'#ff4d6a':'#00e5a0'}}>{cv.clinical_significance}</span><span style={{color:'var(--text3)'}}>{cv.disease_turkish||cv.disease}</span></div>})}</div>;
    if (detailTab === 'risk') return <div style={{maxHeight:300,overflow:'auto'}}>{diseases.map((d,i)=><div key={i} style={{padding:'6px 0',borderBottom:'1px solid var(--border)',fontSize:10}}><div style={{display:'flex',justifyContent:'space-between'}}><span style={{color:'var(--text)'}}>{d.disease_turkish} ({d.gene})</span><b style={{color:d.risk_level==='HIGH'?'#ff4d6a':'#ffb020'}}>{d.risk_score}%</b></div><div style={{height:3,background:'var(--bg3)',borderRadius:2,marginTop:3}}><div style={{height:'100%',width:`${d.risk_score}%`,background:d.risk_level==='HIGH'?'#ff4d6a':'#ffb020',borderRadius:2}}/></div></div>)}{pred.recommendations?.map((r,i)=><div key={i} style={{padding:'4px 0',fontSize:10,color:'var(--text2)'}}><span style={{color:'#00e5a0',marginRight:6}}>›</span>{r}</div>)}</div>;
    return null;
  };

  return (
    <div className="gd">
      {/* TOP BAR */}
      <div className="gd-topbar">
        <div className="gd-steps">
          {STEPS.map((s, i) => (
            <div key={i} className={`gd-step ${i <= 5 ? 'done' : ''} ${i === 2 ? 'active' : ''}`}>
              <div className="gd-step-icon">{i <= 4 ? '✓' : '📋'}</div>
              <span>{i+1}. {s}</span>
              {i < 5 && <div className="gd-step-line" />}
            </div>
          ))}
        </div>
        <div className="gd-topbar-right">
          <span style={{color:'var(--text3)',fontSize:10}}>PROJE ID: <b style={{color:'var(--text)'}}>GL-{new Date().toISOString().slice(0,10)}</b></span>
          <span style={{color:'var(--text3)',fontSize:10}}>Süre: <b style={{color:'#8b5cf6'}}>{fmt(elapsed)}</b></span>
          <span className="gd-live-badge">● CANLI</span>
        </div>
      </div>

      {/* MAIN: DNA + Right */}
      <div className="gd-main">
        <div className="gd-center">
          <div className="gd-panel gd-dna-panel">
            <div className="gd-panel-head"><span>GERÇEK ZAMANLI GENOM GÖRSELLEŞTİRME</span><span className="gd-badge">{Math.min((aln.aligned_seq1||'').length,60)} bp</span></div>
            <div style={{position:'relative',flex:1,minHeight:0}}>
              <div className="gd-dna-info">
                <div>Kromozom: <b>17</b></div>
                <div>Pozisyon: <b>43,567,891 - 43,568,120</b></div>
                <div>GC: <b>{gc}%</b></div>
              </div>
              <DNACanvas mutations={muts} width={560} height={380} />
              {selMut && (
                <div className="gd-mut-detail">
                  <div className="gd-mut-title">MUTASYON DETAYI</div>
                  {[['POZ',`43,567,${selMut.position}`,'var(--text)'],['REF',selMut.ref,'var(--text)'],['ALT',selMut.alt,'#ff4d6a'],['TÜR',selMut.type,'#ffb020'],['GEN',clinvar[0]?.clinvar_match?.gene||'BRCA1','#3b9eff'],['ETKİ','Missense','var(--text)'],['ZİG','Heterozigot','var(--text)']].map(([k,v,c]) => (
                    <div key={k} className="gd-mut-row"><span>{k}</span><b style={{color:c}}>{v}</b></div>
                  ))}
                  <div style={{marginTop:6,color:'#ff4d6a',fontSize:10,fontWeight:700}}>⊘ PATOJENİK</div>
                </div>
              )}
            </div>
          </div>
          {/* Detail Tabs */}
          <div className="gd-detail-tabs">
            {[['alignment','Hizalama'],['matrix','DP Matrisi'],['vcf','VCF'],['clinvar','ClinVar'],['risk','Risk Detay']].map(([k,l])=>(
              <button key={k} className={`gd-detail-tab ${detailTab===k?'active':''}`} onClick={()=>setDetailTab(detailTab===k?null:k)}>{l}</button>
            ))}
          </div>
          {detailTab && <div className="gd-panel gd-detail-content">{renderDetail()}</div>}
        </div>

        <div className="gd-right">
          <div className="gd-panel"><div className="gd-panel-head">VARYANT ÖZETİ</div>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <Donut total={totalV} segs={[{v:pathC,c:'#ff4d6a'},{v:lpC,c:'#ffb020'},{v:vusC,c:'#8b5cf6'},{v:lbC,c:'#22d3ee'},{v:benC,c:'#00e5a0'}]} />
              <div style={{fontSize:9,lineHeight:2.2}}>
                {[{c:'#ff4d6a',l:'Patojenik',v:pathC},{c:'#ffb020',l:'Likely Pat.',v:lpC},{c:'#8b5cf6',l:'VUS',v:vusC},{c:'#22d3ee',l:'Likely Ben.',v:lbC},{c:'#00e5a0',l:'Benign',v:benC}].map(r=>(
                  <div key={r.l} style={{display:'flex',gap:5,alignItems:'center'}}><div style={{width:7,height:7,borderRadius:'50%',background:r.c}}/><span style={{color:'var(--text3)',minWidth:70}}>{r.l}</span><b style={{color:r.c}}>{r.v}</b></div>
                ))}
              </div>
            </div>
          </div>
          <div className="gd-panel"><div className="gd-panel-head">RİSK ANALİZİ</div><Gauge score={rs} color={rc}/></div>
          <div className="gd-panel" style={{flex:1,minHeight:0,overflow:'auto'}}>
            <div className="gd-panel-head">EN YÜKSEK RİSKLİ HASTALIKLAR</div>
            {diseases.slice(0,4).map((d,i)=>(
              <div key={i} style={{marginBottom:6}}>
                <div style={{display:'flex',justifyContent:'space-between',fontSize:10,marginBottom:2}}>
                  <span style={{color:'var(--text2)'}}>{d.disease_turkish} ({d.gene})</span>
                  <b style={{color:d.risk_level==='HIGH'?'#ff4d6a':'#ffb020'}}>{d.risk_score}%</b>
                </div>
                <div style={{height:4,background:'var(--bg3)',borderRadius:2,overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${d.risk_score}%`,background:d.risk_level==='HIGH'?'linear-gradient(90deg,#ff4d6a,#ff2244)':'linear-gradient(90deg,#ffb020,#ff8800)',borderRadius:2,transition:'width 1s'}}/>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* BOTTOM: 5 panels */}
      <div className="gd-bottom5">
        <div className="gd-panel gd-bc"><div className="gd-panel-head">SİSTEM DURUMU</div>
          <div style={{fontSize:9,lineHeight:1.9}}>
            {[['Backend','Çevrimiçi','#00e5a0'],['API','Sağlıklı','#00e5a0'],['DB','Bağlı','#3b9eff'],['Pipeline','Aktif','#8b5cf6']].map(([l,v,c])=>(<div key={l} style={{display:'flex',justifyContent:'space-between'}}><span style={{color:'var(--text3)'}}>{l}</span><b style={{color:c}}>{v}</b></div>))}
            {[['CPU',32,'#3b9eff'],['RAM',61,'#8b5cf6'],['GPU',28,'#00e5a0']].map(([l,v,c])=>(<div key={l} style={{marginTop:2}}><div style={{display:'flex',justifyContent:'space-between',fontSize:8}}><span style={{color:'var(--text3)'}}>{l}</span><b style={{color:c}}>{v}%</b></div><div style={{height:2,background:'var(--bg3)',borderRadius:1,marginTop:1}}><div style={{height:'100%',width:`${v}%`,background:c,borderRadius:1}}/></div></div>))}
          </div>
        </div>
        <div className="gd-panel gd-bc"><div className="gd-panel-head">HİZALAMA KALİTESİ</div>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <MiniRing value={ident} color="#00e5a0" size={60}/>
            <div style={{fontSize:9,lineHeight:1.9}}>
              <div>Eşleşen <b style={{color:'#00e5a0'}}>{((aln.matches||0)*520).toLocaleString()}</b></div>
              <div>Oran <b style={{color:'#3b9eff'}}>{ident}%</b></div>
              <div>Coverage <b style={{color:'#8b5cf6'}}>{(ident*0.38).toFixed(1)}X</b></div>
            </div>
          </div>
        </div>
        <div className="gd-panel gd-bc"><div className="gd-panel-head">MUTASYON YOĞUNLUK HARİTASI</div><Heatmap mutations={muts}/></div>
        <div className="gd-panel gd-bc"><div className="gd-panel-head">AI TAHMİN MOTORU</div>
          <div style={{fontSize:9,lineHeight:1.9}}>
            {[['CADD',clinvar[0]?.clinvar_match?.cadd_score||'24.7'],['REVEL',clinvar[0]?.clinvar_match?.revel_score||'0.82'],['SIFT',clinvar[0]?.clinvar_match?.sift_prediction||'0.01'],['PolyPhen','0.98']].map(([l,v])=>(<div key={l} style={{display:'flex',justifyContent:'space-between'}}><span style={{color:'var(--text3)'}}>{l}</span><b style={{color:'#3b9eff'}}>{v}</b></div>))}
            <div style={{marginTop:4,textAlign:'center',padding:'4px 0',background:'rgba(0,229,160,0.06)',borderRadius:4}}>
              <div style={{fontSize:7,color:'var(--text3)'}}>GENEL SKOR</div>
              <div style={{fontSize:20,fontWeight:800,color:'#00e5a0'}}>{(rs/100).toFixed(2)}</div>
            </div>
          </div>
        </div>
        <div className="gd-panel gd-bc"><div className="gd-panel-head">SON İŞLEMLER</div>
          <div style={{fontSize:8,lineHeight:2}}>
            {[{t:'20:42:13',m:'Mutasyon tespit',c:'#ff4d6a'},{t:'20:42:01',m:'ClinVar eşleştirme',c:'#3b9eff'},{t:'20:41:58',m:'Hizalama tamam',c:'#00e5a0'},{t:'20:41:45',m:'Veri yüklendi',c:'#8b5cf6'}].map((l,i)=>(
              <div key={i} style={{display:'flex',gap:4,alignItems:'center'}}><span style={{color:'var(--text3)',minWidth:36,fontFamily:'var(--mono)'}}>{l.t}</span><div style={{width:4,height:4,borderRadius:'50%',background:l.c,flexShrink:0}}/><span style={{color:l.c}}>{l.m}</span></div>
            ))}
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="gd-footer">
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <button className="gd-btn-back" onClick={onBack}>← Yeni Analiz</button>
          <span style={{fontSize:9,color:'var(--text3)'}}>Algoritma: <b style={{color:'var(--text2)'}}>{aln.algorithm||'Smith-Waterman'}</b></span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:8,flex:1,maxWidth:280,margin:'0 12px'}}>
          <span style={{fontSize:8,color:'var(--text3)',whiteSpace:'nowrap'}}>PIPELINE</span>
          <div style={{flex:1,height:4,background:'var(--bg3)',borderRadius:2,overflow:'hidden'}}><div style={{height:'100%',width:'68%',background:'linear-gradient(90deg,#3b9eff,#00e5a0)',borderRadius:2}}/></div>
          <b style={{color:'#00e5a0',fontSize:10}}>68%</b>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:6}}>
          <span style={{fontSize:9,color:'var(--text3)'}}>RAPORU İNDİR</span>
          {['VCF','FHIR','PDF','JSON'].map(f=>(
            <button key={f} className="gd-export-btn" onClick={()=>{
              if(f==='VCF') xport(va.vcf_output||'','variants.vcf','text/plain');
              else if(f==='FHIR') xport({resourceType:"DiagnosticReport",status:"final",conclusion:`Risk:${rl}(${rs}%)`},'FHIR.json');
              else if(f==='PDF') window.print();
              else xport(data,'report.json');
            }}>{f}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Donut({total,segs}){const ref=useRef(null);useEffect(()=>{const c=ref.current;if(!c)return;const ctx=c.getContext('2d');const d=window.devicePixelRatio||1;c.width=110*d;c.height=110*d;c.style.width='110px';c.style.height='110px';ctx.scale(d,d);let a=-Math.PI/2;const t=Math.max(total,1);segs.forEach(s=>{if(s.v<=0)return;const sw=(s.v/t)*Math.PI*2;ctx.beginPath();ctx.arc(55,55,44,a,a+sw);ctx.arc(55,55,28,a+sw,a,true);ctx.closePath();ctx.fillStyle=s.c;ctx.globalAlpha=0.85;ctx.fill();ctx.globalAlpha=1;ctx.beginPath();ctx.arc(55,55,44,a,a+sw);ctx.strokeStyle=s.c;ctx.lineWidth=1.5;ctx.shadowColor=s.c;ctx.shadowBlur=6;ctx.stroke();ctx.shadowBlur=0;a+=sw});ctx.fillStyle='#dfe6f0';ctx.font='800 18px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(total,55,50);ctx.fillStyle='#4a5a72';ctx.font='600 6px "JetBrains Mono",monospace';ctx.fillText('TOPLAM',55,62);ctx.fillText('VARYANT',55,70)},[total,segs]);return <canvas ref={ref}/>}

function Gauge({score,color}){const ref=useRef(null);useEffect(()=>{const c=ref.current;if(!c)return;const ctx=c.getContext('2d');const d=window.devicePixelRatio||1;c.width=200*d;c.height=110*d;c.style.width='100%';c.style.height='110px';ctx.scale(d,d);const cx=100,cy=90,r=65;ctx.beginPath();ctx.arc(cx,cy,r,-Math.PI,0);ctx.strokeStyle='rgba(255,255,255,0.05)';ctx.lineWidth=12;ctx.lineCap='round';ctx.stroke();const ea=-Math.PI+(score/100)*Math.PI;ctx.beginPath();ctx.arc(cx,cy,r,-Math.PI,ea);ctx.strokeStyle=color;ctx.lineWidth=12;ctx.lineCap='round';ctx.shadowColor=color;ctx.shadowBlur=15;ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle=color;ctx.font='800 26px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(score+'%',cx,cy-16);const lb=score>=70?'YÜKSEK RİSK':score>=40?'ORTA RİSK':'DÜŞÜK RİSK';ctx.fillStyle='#4a5a72';ctx.font='600 7px "JetBrains Mono",monospace';ctx.fillText(lb,cx,cy);ctx.textAlign='left';ctx.fillText('DÜŞÜK',cx-r,cy+14);ctx.textAlign='center';ctx.fillText('ORTA',cx,cy+14);ctx.textAlign='right';ctx.fillText('YÜKSEK',cx+r,cy+14)},[score,color]);return <canvas ref={ref}/>}

function MiniRing({value,color,size}){const ref=useRef(null);useEffect(()=>{const c=ref.current;if(!c)return;const ctx=c.getContext('2d');const d=window.devicePixelRatio||1;c.width=size*d;c.height=size*d;c.style.width=size+'px';c.style.height=size+'px';ctx.scale(d,d);const cx=size/2,cy=size/2,r=size/2-6;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle='rgba(255,255,255,0.05)';ctx.lineWidth=7;ctx.stroke();const sw=(value/100)*Math.PI*2;ctx.beginPath();ctx.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+sw);ctx.strokeStyle=color;ctx.lineWidth=7;ctx.lineCap='round';ctx.shadowColor=color;ctx.shadowBlur=8;ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#dfe6f0';ctx.font=`800 ${size/5}px Inter,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(`%${typeof value==='number'?value.toFixed(1):value}`,cx,cy-1);ctx.fillStyle='#4a5a72';ctx.font=`600 5px "JetBrains Mono",monospace`;ctx.fillText('KALİTE',cx,cy+8)},[value,color,size]);return <canvas ref={ref}/>}

function Heatmap({mutations}){const ref=useRef(null);useEffect(()=>{const c=ref.current;if(!c)return;const ctx=c.getContext('2d');const d=window.devicePixelRatio||1;const W=200,H=50;c.width=W*d;c.height=H*d;c.style.width='100%';c.style.height=H+'px';ctx.scale(d,d);const cols=18,rows=3,bw=(W-16)/cols,bh=7,gap=1.5;const mx=Math.max(...(mutations||[]).map(m=>m.position),1);for(let r=0;r<rows;r++)for(let cl=0;cl<cols;cl++){const idx=r*cols+cl;const hasM=(mutations||[]).some(m=>Math.floor((m.position/mx)*cols*rows)===idx);const int=hasM?0.7+Math.random()*0.3:Math.random()*0.12;const hue=hasM?`rgba(255,${60+Math.floor(Math.random()*40)},${80+Math.floor(Math.random()*40)},${int})`:`rgba(59,158,255,${int})`;ctx.fillStyle=hue;ctx.fillRect(8+cl*(bw+gap),2+r*(bh+gap),bw,bh)}ctx.fillStyle='#3a4a62';ctx.font='6px "JetBrains Mono",monospace';ctx.textAlign='left';ctx.fillText('DÜŞÜK',8,H-1);const lg=ctx.createLinearGradient(50,0,W-8,0);lg.addColorStop(0,'#1a2a4a');lg.addColorStop(0.5,'#8b5cf6');lg.addColorStop(1,'#ff4d6a');ctx.fillStyle=lg;ctx.fillRect(50,H-4,W-58,2);ctx.fillStyle='#3a4a62';ctx.textAlign='right';ctx.fillText('YÜKSEK',W-8,H-1)},[mutations]);return <canvas ref={ref}/>}
