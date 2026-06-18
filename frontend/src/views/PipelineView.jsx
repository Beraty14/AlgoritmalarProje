import { useState } from 'react';
import { useCountUp } from '../hooks/useCountUp';
import PubMedModal from '../components/PubMedModal';
import IGVBrowser from '../components/IGVBrowser';
import DNAViewer3D from '../components/DNAViewer3D';
import MutationChart from '../components/MutationChart';

export default function PipelineView({ data, onBack }) {
  const [tab, setTab] = useState('alignment');
  const [pubmedQuery, setPubmedQuery] = useState(null);

  if (!data) return null;

  const aln = data.alignment || {};
  const va = data.variant_analysis || {};
  const pred = va.disease_prediction || {};
  const clinvar = va.clinvar_results || [];
  const muts = aln.mutations || [];

  const TABS = [
    { id: 'alignment', label: 'Hizalama' },
    { id: 'dna3d', label: '🧬 3D DNA' },
    { id: 'matrix', label: 'DP Matrisi' },
    { id: 'charts', label: '📊 Grafikler' },
    { id: 'variants', label: `Varyantlar (${muts.length})` },
    { id: 'vcf', label: 'VCF' },
    { id: 'igv', label: 'IGV Haritası' },
    { id: 'clinvar', label: `ClinVar (${clinvar.length})` },
    { id: 'risk', label: 'Risk Tahmini' },
  ];

  const exportToFHIR = () => {
    // HL7 FHIR Genomics Reporting Standard
    const fhirReport = {
      resourceType: "DiagnosticReport",
      status: "final",
      category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/v2-0074", code: "GE", display: "Genetics" }] }],
      code: { coding: [{ system: "http://loinc.org", code: "81247-9", display: "Master HL7 Genomics Report" }] },
      subject: { reference: "Patient/GenomLab-Demo" },
      issued: new Date().toISOString(),
      result: clinvar.map(c => ({
        reference: `Observation/${c.clinvar_match?.rsid || c.mutation?.position}`,
        display: `Variant ${c.mutation?.ref}>${c.mutation?.alt} at pos ${c.mutation?.position} - Pathogenicity: ${c.acmg_classification?.label || c.risk_level?.level || "Unknown"}`
      })),
      conclusion: pred.overall_risk ? `Overall Risk: ${pred.overall_risk} - Diseases found: ${pred.disease_count}` : "No significant risk detected."
    };
    
    const blob = new Blob([JSON.stringify(fhirReport, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FHIR_Genomics_Report_${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <>
      <PubMedModal query={pubmedQuery} onClose={() => setPubmedQuery(null)} />
      {/* Top metrics (animated) */}
      <AnimatedMetrics aln={aln} execTime={data.execution_time_ms} metadata={data.metadata} />

      {/* Pipeline stepper */}
      <div className="stepper">
        {['Hizalama', 'Varyant', 'VCF', 'ClinVar', 'ML Risk'].map((s, i) => (
          <span key={i} style={{ display: 'contents' }}>
            <div className="step-dot done">{i + 1}</div>
            {i < 4 && <div className="step-line done" />}
          </span>
        ))}
      </div>

      {/* Tabs */}
      <div className="tabs">
        {TABS.map(t => (
          <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Actions */}
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn btn-sm" style={{ color: 'var(--text3)', borderColor: 'var(--border)' }} onClick={onBack}>
          ← Yeni Analiz
        </button>
        <button 
          onClick={exportToFHIR}
          style={{ background: 'rgba(0, 229, 160, 0.1)', border: '1px solid #00e5a0', color: '#00e5a0', padding: '6px 12px', borderRadius: 'var(--radius)', fontSize: 12, cursor: 'pointer', display: 'flex', gap: 6, alignItems: 'center' }}
        >
          <span>📥</span> FHIR/HL7 Raporu İndir
        </button>
      </div>

      {/* Tab content */}
      <div className="fade-in" key={tab}>
        {tab === 'alignment' && <AlignmentPanel aln={aln} />}
        {tab === 'dna3d' && <DNAViewer3D sequence1={aln.aligned_seq1} sequence2={aln.aligned_seq2} mutations={muts} midline={aln.midline} />}
        {tab === 'matrix' && <MatrixPanel aln={aln} />}
        {tab === 'charts' && <MutationChart mutations={muts} clinvarResults={clinvar} />}
        {tab === 'variants' && <VariantsPanel muts={muts} clinvar={clinvar} />}
        {tab === 'vcf' && <VCFPanel vcf={va.vcf_output} />}
        {tab === 'igv' && <IGVBrowser vcfContent={va.vcf_output} />}
        {tab === 'clinvar' && <ClinVarPanel results={clinvar} setPubmedQuery={setPubmedQuery} />}
        {tab === 'risk' && <RiskPanel pred={pred} setPubmedQuery={setPubmedQuery} />}
      </div>
    </>
  );
}

/* ─── ALIGNMENT ─── */
function AlignmentPanel({ aln }) {
  const a1 = aln.aligned_seq1 || '';
  const a2 = aln.aligned_seq2 || '';
  const WINDOW = 80; // Her satırda gösterilecek karakter sayısı
  const MAX_CHARS = 200; // Bu değerin üstündeyse kısa özet moduna geç

  const renderBP = (c1, c2) => {
    if (c1 === '-' || c2 === '-') return 'bp-gap';
    if (c1 === c2) return 'bp-match';
    return 'bp-miss';
  };

  // Mutasyon pozisyonlarını bul
  const mutPositions = [];
  for (let i = 0; i < a1.length; i++) {
    if (a1[i] !== a2[i]) mutPositions.push(i);
  }

  // Kısa diziler: Eski davranış (hepsini göster, satırlara böl)
  const renderFullAlignment = () => {
    const rows = [];
    for (let start = 0; start < a1.length; start += WINDOW) {
      const end = Math.min(start + WINDOW, a1.length);
      const chunk1 = a1.slice(start, end);
      const chunk2 = a2.slice(start, end);
      const midChunk = (aln.midline || '').slice(start, end);
      rows.push(
        <div key={start} style={{ marginBottom: 6 }}>
          <div className="seq-display">
            <span className="seq-label" style={{ minWidth: 60, fontSize: 10 }}>{start + 1}</span>
            {chunk1.split('').map((c, i) => <span key={i} className={renderBP(c, chunk2[i])}>{c}</span>)}
          </div>
          <div className="seq-display" style={{ fontSize: 10, color: 'var(--text3)' }}>
            <span className="seq-label" style={{ minWidth: 60 }} />
            {midChunk.split('').map((c, i) => (
              <span key={i} style={{ color: c === '|' ? '#00e5a0' : c === '*' ? '#ff4d6a' : 'transparent', letterSpacing: 2 }}>
                {c === '|' ? '│' : c === '*' ? '✗' : ' '}
              </span>
            ))}
          </div>
          <div className="seq-display">
            <span className="seq-label" style={{ minWidth: 60, fontSize: 10 }}>{start + 1}</span>
            {chunk2.split('').map((c, i) => <span key={i} className={renderBP(chunk1[i], c)}>{c}</span>)}
          </div>
        </div>
      );
    }
    return rows;
  };

  // Uzun diziler: Sadece mutasyon bölgelerini göster
  const renderMutationWindows = () => {
    if (mutPositions.length === 0) {
      return <div style={{ padding: 20, color: '#00e5a0', fontSize: 14 }}>✔ Hiçbir mutasyon tespit edilmedi. Diziler %100 eşleşiyor.</div>;
    }

    // Mutasyonları gruplara ayır (yakın olanları birleştir)
    const groups = [];
    let currentGroup = [mutPositions[0]];
    for (let i = 1; i < mutPositions.length; i++) {
      if (mutPositions[i] - mutPositions[i - 1] < 30) {
        currentGroup.push(mutPositions[i]);
      } else {
        groups.push(currentGroup);
        currentGroup = [mutPositions[i]];
      }
    }
    groups.push(currentGroup);

    return groups.map((group, gi) => {
      const center = group[Math.floor(group.length / 2)];
      const windowStart = Math.max(0, center - 40);
      const windowEnd = Math.min(a1.length, center + 40);
      const chunk1 = a1.slice(windowStart, windowEnd);
      const chunk2 = a2.slice(windowStart, windowEnd);
      const midChunk = (aln.midline || '').slice(windowStart, windowEnd);

      return (
        <div key={gi} style={{ marginBottom: 16, padding: 12, background: 'rgba(255,77,106,0.05)', borderRadius: 'var(--radius)', border: '1px solid rgba(255,77,106,0.15)' }}>
          <div style={{ fontSize: 11, color: '#ff4d6a', marginBottom: 8, fontWeight: 600 }}>
            🎯 Mutasyon Bölgesi {gi + 1} — Pozisyon {windowStart + 1}–{windowEnd} ({group.length} varyant)
          </div>
          <div className="seq-display">
            <span className="seq-label" style={{ minWidth: 60, fontSize: 10 }}>Sorgu</span>
            {chunk1.split('').map((c, i) => <span key={i} className={renderBP(c, chunk2[i])}>{c}</span>)}
          </div>
          <div className="seq-display" style={{ fontSize: 10, color: 'var(--text3)' }}>
            <span className="seq-label" style={{ minWidth: 60 }} />
            {midChunk.split('').map((c, i) => (
              <span key={i} style={{ color: c === '|' ? '#00e5a0' : c === '*' ? '#ff4d6a' : 'transparent', letterSpacing: 2 }}>
                {c === '|' ? '│' : c === '*' ? '✗' : ' '}
              </span>
            ))}
          </div>
          <div className="seq-display">
            <span className="seq-label" style={{ minWidth: 60, fontSize: 10 }}>Ref</span>
            {chunk2.split('').map((c, i) => <span key={i} className={renderBP(chunk1[i], c)}>{c}</span>)}
          </div>
        </div>
      );
    });
  };

  const isLong = a1.length > MAX_CHARS;

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-dot" style={{ background: '#00e5a0' }} />
        <div className="panel-title">Hizalama Sonucu — {aln.algorithm}</div>
        <div className="panel-subtitle">{aln.type}</div>
      </div>
      <div className="panel-body">
        {isLong && (
          <div style={{ marginBottom: 16, padding: 12, background: 'rgba(59,158,255,0.08)', borderRadius: 'var(--radius)', border: '1px solid rgba(59,158,255,0.2)', display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ fontSize: 12, color: 'var(--text2)' }}>
              <strong style={{ color: '#3b9eff' }}>📊 Hizalama Özeti:</strong> {a1.length.toLocaleString()} bp dizilendi
            </div>
            <div style={{ fontSize: 12, color: '#00e5a0' }}>✔ Eşleşme: {aln.matches}</div>
            <div style={{ fontSize: 12, color: '#ff4d6a' }}>✗ Mismatch: {aln.mismatches}</div>
            <div style={{ fontSize: 12, color: '#ffb020' }}>◻ Gap: {aln.gaps}</div>
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>
              Kimlik: {((aln.matches / a1.length) * 100).toFixed(1)}% · Aşağıda sadece mutasyon bölgeleri gösterilmektedir.
            </div>
          </div>
        )}

        {isLong ? renderMutationWindows() : renderFullAlignment()}

        <div style={{ display: 'flex', gap: 20, marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)', flexWrap: 'wrap' }}>
          {[
            { color: 'rgba(0,229,160,0.25)', label: `Eşleşme (${aln.matches})` },
            { color: 'rgba(255,77,106,0.25)', label: `Mismatch (${aln.mismatches})` },
            { color: 'rgba(255,176,32,0.25)', label: `Gap (${aln.gaps})` },
          ].map((l, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text2)' }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: l.color }} />
              {l.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── MATRIX ─── */
function MatrixPanel({ aln }) {
  const m = aln.matrix;
  if (!m?.length) {
    return (
      <div className="empty">
        <div className="empty-icon">📊</div>
        <div className="empty-text" style={{ fontSize: 16, color: 'var(--text)' }}>Endüstriyel Mod: Matris Gösterimi Devre Dışı</div>
        <div style={{ marginTop: 12, fontSize: 12, color: 'var(--text3)', maxWidth: 400, lineHeight: 1.5 }}>
          Gerçek genomik dizilimlerde (örn. 2000 x 2000) oluşan 4 milyon hücrelik Dynamic Programming (DP) matrisleri RAM'de çok fazla yer kaplar ve tarayıcıyı kilitler. Bu yüzden C/C++ optimize edilmiş gerçek hayat hizalama motorları (BWA, Biopython C-bindings) matrisi hesaplar ancak ekrana çizmez. Matrisi görmek için kısa dizilerle "Simülasyon Modu"nu kullanın.
        </div>
      </div>
    );
  }
  const s1 = aln.seq1_display || '';
  const s2 = aln.seq2_display || '';
  const mx = Math.max(...m.flat().filter(v => v > 0), 1);
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-dot" style={{ background: '#8b5cf6' }} />
        <div className="panel-title">Dynamic Programming Matrisi</div>
        <div className="panel-subtitle">{aln.complexity?.time}</div>
      </div>
      <div className="panel-body">
        <div className="matrix-wrap">
          <table className="dp-matrix">
            <thead>
              <tr><th></th><th>-</th>{s2.split('').map((c, j) => <th key={j}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {m.map((row, i) => (
                <tr key={i}>
                  <td className="rh">{i === 0 ? '-' : s1[i - 1] || ''}</td>
                  {row.map((v, j) => (
                    <td key={j} style={{
                      background: v > 0 ? `rgba(0,229,160,${Math.min(v / mx, 1) * 0.3})` : 'transparent',
                      color: v > 0 ? '#00e5a0' : 'var(--text3)'
                    }}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── VARIANTS (Figma Table Design) ─── */
function VariantsPanel({ muts, clinvar }) {
  if (!muts.length) return (
    <div className="panel"><div className="panel-body">
      <div className="variant-card variant-ok"><span className="variant-info" style={{ color: '#00e5a0' }}>✓ Varyant tespit edilmedi — diziler eşleşiyor</span></div>
    </div></div>
  );

  // Enrich mutations with ClinVar data
  const enriched = muts.map((m, i) => {
    const cv = (clinvar || [])[i]?.clinvar_match || {};
    const rl = (clinvar || [])[i]?.risk_level || {};
    return { ...m, cv, rl };
  });

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-dot" style={{ background: '#ff4d6a' }} />
        <div className="panel-title">Tespit Edilen Varyantlar</div>
        <div className="panel-subtitle">{muts.length} varyant</div>
      </div>
      <div className="panel-body" style={{ padding: 0 }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                {['KONUM', 'rsID', 'REF', 'ALT', 'TİP', 'CADD', 'REVEL', 'DURUM'].map(h => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {enriched.map((row, i) => {
                const status = row.cv?.clinical_significance || (row.type === 'SNP' ? 'Belirsiz' : 'Belirsiz');
                const isPat = status?.includes('Pathogenic') || status?.includes('Patojenik');
                const isLikely = status?.includes('Likely') || status?.includes('Olası');
                return (
                  <tr key={i}>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 11, color: '#94a3b8' }}>{row.cv?.chromosome || `pos:${row.position}`}</td>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 11, color: '#3b9eff' }}>{row.cv?.rsid || '—'}</td>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 12, color: '#94a3b8' }}>{row.ref}</td>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 12, color: '#ff4d6a' }}>{row.alt}</td>
                    <td><span style={{ background: 'rgba(59,158,255,0.15)', color: '#3b9eff', fontSize: 10, padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>{row.type}</span></td>
                    <td style={{ color: (row.cv?.cadd_score || 0) > 25 ? '#ff4d6a' : '#ffb020', fontSize: 12, fontFamily: 'var(--mono)' }}>{row.cv?.cadd_score ?? '—'}</td>
                    <td style={{ color: (row.cv?.revel_score || 0) > 0.8 ? '#ff4d6a' : '#ffb020', fontSize: 12, fontFamily: 'var(--mono)' }}>{row.cv?.revel_score ?? '—'}</td>
                    <td><span style={{
                      background: isPat ? 'rgba(255,77,106,0.15)' : isLikely ? 'rgba(255,176,32,0.15)' : 'rgba(148,163,184,0.15)',
                      color: isPat ? '#ff4d6a' : isLikely ? '#ffb020' : '#94a3b8',
                      fontSize: 10, padding: '2px 7px', borderRadius: 4, fontWeight: 600,
                    }}>{isPat ? 'Patojenik' : isLikely ? 'Olası Pat.' : 'Belirsiz'}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── VCF ─── */
function VCFPanel({ vcf }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-dot" style={{ background: '#3b9eff' }} />
        <div className="panel-title">VCF Çıktısı</div>
        <div className="panel-subtitle">Variant Call Format v4.3</div>
      </div>
      <div className="panel-body">
        <div className="code-output">{vcf || '# Veri yok'}</div>
      </div>
    </div>
  );
}

/* ─── CLINVAR (Figma Score Bars) ─── */
function ClinVarPanel({ results, setPubmedQuery }) {
  if (!results.length) return (
    <div className="panel"><div className="panel-body" style={{ color: 'var(--text3)', textAlign: 'center', padding: 30 }}>ClinVar eşleşmesi bulunamadı.</div></div>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {results.map((r, i) => {
        const cv = r.clinvar_match || {};
        const risk = r.risk_level || {};
        const isPat = cv.clinical_significance?.includes('Pathogenic');
        const scores = [
          { label: 'CADD', value: cv.cadd_score || 0, max: 50, color: '#ff4d6a' },
          { label: 'REVEL', value: (cv.revel_score || 0) * 50, max: 50, color: '#ffb020', display: cv.revel_score },
          { label: 'SIFT', value: (1 - (cv.sift_score || 0)) * 50, max: 50, color: '#8b5cf6', display: cv.sift_score },
        ];
        return (
          <div key={i} className="panel" style={{ marginBottom: 0 }}>
            <div className="panel-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <div style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>{cv.disease_turkish || cv.disease || 'Bilinmeyen'}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4, alignItems: 'center' }}>
                    <span style={{ color: '#00e5a0', fontSize: 11, fontFamily: 'var(--mono)', cursor: 'pointer' }} onClick={() => setPubmedQuery(cv.gene)}>{cv.gene}</span>
                    <span style={{ color: '#94a3b8', fontSize: 11 }}>·</span>
                    <span style={{ color: '#3b9eff', fontSize: 11, fontFamily: 'var(--mono)', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => setPubmedQuery(cv.rsid)}>{cv.rsid}</span>
                    {cv.omim_id && <span style={{ color: '#94a3b8', fontSize: 10, fontFamily: 'var(--mono)' }}>OMIM:{cv.omim_id}</span>}
                  </div>
                </div>
                <span style={{
                  background: isPat ? 'rgba(255,77,106,0.15)' : 'rgba(255,176,32,0.15)',
                  color: isPat ? '#ff4d6a' : '#ffb020',
                  fontSize: 11, padding: '4px 10px', borderRadius: 6, fontWeight: 600,
                }}>{cv.clinical_significance || 'Belirsiz'}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                {scores.map(s => (
                  <div key={s.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ color: '#94a3b8', fontSize: 10, fontWeight: 600 }}>{s.label}</span>
                      <span style={{ color: s.color, fontSize: 10, fontFamily: 'var(--mono)' }}>{s.display ?? s.value}</span>
                    </div>
                    <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ width: `${(s.value / s.max) * 100}%`, height: '100%', background: s.color, borderRadius: 2, boxShadow: `0 0 6px ${s.color}60` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── RISK (Figma SVG Gauge) ─── */
function RiskPanel({ pred, setPubmedQuery }) {
  const diseases = pred.diseases || [];
  const rc = pred.overall_risk === 'HIGH' ? 'high' : pred.overall_risk === 'MODERATE' ? 'moderate' : 'low';
  const color = pred.overall_risk === 'HIGH' ? '#ff4d6a' : pred.overall_risk === 'MODERATE' ? '#ffb020' : '#00e5a0';
  const riskPct = Math.min((pred.risk_score || 0) / 100, 1);
  const riskLabel = pred.overall_risk === 'HIGH' ? 'YÜKSEK RİSK' : pred.overall_risk === 'MODERATE' ? 'ORTA RİSK' : 'DÜŞÜK RİSK';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
      {/* SVG Gauge */}
      <div className="panel" style={{ marginBottom: 0 }}>
        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 24 }}>
          <div style={{ color: '#fff', fontWeight: 600, fontSize: 13, marginBottom: 16, alignSelf: 'flex-start' }}>Genel Risk Skoru</div>
          <div style={{ position: 'relative', width: 200, height: 120 }}>
            <svg viewBox="0 0 200 120" width={200} height={120}>
              <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={14} strokeLinecap="round" />
              <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="url(#riskGrad)" strokeWidth={14} strokeLinecap="round"
                strokeDasharray={`${riskPct * 251} 251`} />
              <defs>
                <linearGradient id="riskGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#00e5a0" />
                  <stop offset="50%" stopColor="#ffb020" />
                  <stop offset="100%" stopColor="#ff4d6a" />
                </linearGradient>
              </defs>
              <text x="100" y="95" textAnchor="middle" fill={color} fontSize="28" fontWeight="700" fontFamily="JetBrains Mono, monospace">{pred.risk_score ?? 0}%</text>
              <text x="100" y="112" textAnchor="middle" fill="#94a3b8" fontSize="10">{riskLabel}</text>
            </svg>
          </div>
          <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 8 }}>
            {pred.total_variants_analyzed || 0} varyant · {diseases.length} hastalık
          </div>
        </div>
      </div>

      {/* AI Recommendations */}
      <div className="panel" style={{ marginBottom: 0 }}>
        <div className="panel-body" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
            <span>🤖</span>
            <span style={{ color: '#8b5cf6', fontWeight: 600, fontSize: 13 }}>Klinik Öneriler</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(pred.recommendations || []).map((rec, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <span style={{ color: '#8b5cf6', fontSize: 13, lineHeight: 1.4, flexShrink: 0 }}>▸</span>
                <span style={{ color: '#94a3b8', fontSize: 12, lineHeight: 1.5 }}>{rec}</span>
              </div>
            ))}
          </div>
          {pred.model_info && (
            <div style={{ marginTop: 14, paddingTop: 10, borderTop: '1px solid var(--border)', fontSize: 10, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>
              Model: {pred.model_info.name} · {pred.model_info.accuracy}<br />
              ⚠ {pred.model_info.note}
            </div>
          )}
        </div>
      </div>

      {/* Top risk diseases - full width */}
      {diseases.length > 0 && (
        <div className="panel" style={{ gridColumn: '1 / -1', marginBottom: 0 }}>
          <div className="panel-header">
            <div className="panel-dot" style={{ background: '#ff4d6a' }} />
            <div className="panel-title">Yüksek Riskli Hastalıklar</div>
          </div>
          <div className="panel-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {diseases.map((d, i) => {
                const dc = d.risk_level === 'HIGH' ? '#ff4d6a' : d.risk_level === 'MODERATE' ? '#ffb020' : '#3b9eff';
                return (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ color: '#fff', fontSize: 12 }}>
                        {d.disease_turkish} — <span style={{ color: '#3b9eff', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => setPubmedQuery(d.gene)}>{d.gene}</span>
                      </span>
                      <span style={{ color: dc, fontSize: 12, fontFamily: 'var(--mono)', fontWeight: 700 }}>{d.risk_score}%</span>
                    </div>
                    <div style={{ height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{
                        width: `${d.risk_score}%`, height: '100%',
                        background: `linear-gradient(90deg, ${dc}80, ${dc})`,
                        borderRadius: 3, boxShadow: `0 0 8px ${dc}50`,
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AnimatedMetrics({ aln, execTime, metadata }) {
  const score = useCountUp(aln.score || 0, 1000);
  const identity = useCountUp(aln.identity_percent || 0, 1200);
  const mutations = useCountUp(aln.mutation_count || 0, 1400);
  const time = useCountUp(execTime || 0, 800);

  return (
    <>
      {metadata && (
        <div style={{ marginBottom: 16, padding: '12px 16px', background: 'var(--bg2)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', display: 'flex', gap: 24, fontSize: 12 }}>
          <div><span style={{ color: 'var(--text3)' }}>Test Edilen Gen:</span> <span style={{ fontWeight: 600, color: '#3b9eff' }}>{metadata.reference_name}</span></div>
          <div><span style={{ color: 'var(--text3)' }}>Hizalama Motoru:</span> <span style={{ fontWeight: 600 }}>{metadata.algorithm}</span></div>
          <div><span style={{ color: 'var(--text3)' }}>Veri Modu:</span> <span style={{ fontWeight: 600, color: metadata.real_mode ? '#00e5a0' : '#ffb020' }}>{metadata.real_mode ? 'Gerçek Veri (NCBI/ClinVar)' : 'Simülasyon'}</span></div>
        </div>
      )}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="metric">
          <div className="metric-value" style={{ color: '#00e5a0' }}>{score}</div>
          <div className="metric-label">Hizalama Skoru</div>
        </div>
        <div className="metric">
          <div className="metric-value" style={{ color: '#3b9eff' }}>{identity}%</div>
          <div className="metric-label">Kimlik Oranı</div>
        </div>
        <div className="metric">
          <div className="metric-value" style={{ color: '#ff4d6a' }}>{mutations}</div>
          <div className="metric-label">Toplam Varyant</div>
        </div>
        <div className="metric">
          <div className="metric-value" style={{ color: '#8b5cf6' }}>{time}ms</div>
          <div className="metric-label">Çalışma Süresi</div>
        </div>
      </div>
    </>
  );
}
