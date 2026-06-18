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
        {tab === 'variants' && <VariantsPanel muts={muts} />}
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

/* ─── VARIANTS ─── */
function VariantsPanel({ muts }) {
  if (!muts.length) return (
    <div className="panel"><div className="panel-body">
      <div className="variant-card variant-ok"><span className="variant-info" style={{ color: '#00e5a0' }}>✓ Varyant tespit edilmedi — diziler eşleşiyor</span></div>
    </div></div>
  );
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-dot" style={{ background: '#ff4d6a' }} />
        <div className="panel-title">Tespit Edilen Varyantlar</div>
        <div className="panel-subtitle">{muts.length} varyant</div>
      </div>
      <div className="panel-body">
        {muts.map((m, i) => (
          <div key={i} className={`variant-card variant-${m.type.toLowerCase()}`}>
            <div>
              <div className="variant-info" style={{ color: m.type === 'SNP' ? '#ffb020' : m.type === 'DEL' ? '#ff4d6a' : '#3b9eff' }}>
                {m.description}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>
                {m.type === 'SNP' ? 'Single Nucleotide Polymorphism' : m.type === 'DEL' ? 'Delesyon' : 'İnsersiyon'}
              </div>
            </div>
            <span className="variant-tag" style={{
              background: m.type === 'SNP' ? 'rgba(255,176,32,0.1)' : m.type === 'DEL' ? 'rgba(255,77,106,0.1)' : 'rgba(59,158,255,0.1)',
              color: m.type === 'SNP' ? '#ffb020' : m.type === 'DEL' ? '#ff4d6a' : '#3b9eff'
            }}>{m.type}</span>
          </div>
        ))}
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

/* ─── CLINVAR ─── */
function ClinVarPanel({ results, setPubmedQuery }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-dot" style={{ background: '#ffb020' }} />
        <div className="panel-title">ClinVar Eşleştirme</div>
        <div className="panel-subtitle">{results.length} eşleşme</div>
      </div>
      <div className="panel-body">
        {results.map((r, i) => {
          const cv = r.clinvar_match || {};
          const risk = r.risk_level || {};
          return (
            <div key={i} className="disease-card" style={{ borderColor: risk.color ? `${risk.color}30` : 'var(--border)' }}>
              <div className="disease-score" style={{ color: risk.color || 'var(--text2)' }}>
                {risk.composite_score ?? '?'}
              </div>
              <div className="disease-info">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span className="cv-gene" style={{ cursor: 'pointer', borderBottom: '1px dashed var(--text2)' }} onClick={() => setPubmedQuery(cv.gene)}>{cv.gene}</span>
                  <span className="cv-rsid" style={{ color: '#3b9eff', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => setPubmedQuery(cv.rsid)}>{cv.rsid}</span>
                  <span className={`cv-significance ${cv.clinical_significance?.includes('Pathogenic') ? 'cv-pathogenic' : 'cv-risk'}`}>
                    {cv.clinical_significance}
                  </span>
                </div>
                <div className="disease-name">{cv.disease_turkish || cv.disease}</div>
                <div className="disease-meta">
                  CADD:{cv.cadd_score} · REVEL:{cv.revel_score} · SIFT:{cv.sift_prediction} · OMIM:{cv.omim_id}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── RISK ─── */
function RiskPanel({ pred, setPubmedQuery }) {
  const diseases = pred.diseases || [];
  const rc = pred.overall_risk === 'HIGH' ? 'high' : pred.overall_risk === 'MODERATE' ? 'moderate' : 'low';
  const color = pred.overall_risk === 'HIGH' ? '#ff4d6a' : pred.overall_risk === 'MODERATE' ? '#ffb020' : '#00e5a0';

  return (
    <>
      <div className={`risk-gauge ${rc}`}>
        <div className="risk-value" style={{ color }}>{pred.risk_score ?? 0}</div>
        <div className="risk-sublabel">Genel Risk Skoru / 100 — {pred.overall_risk}</div>
        <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4 }}>
          {pred.total_variants_analyzed || 0} varyant analiz edildi · {diseases.length} hastalık bulundu
        </div>
      </div>

      {diseases.map((d, i) => {
        const dc = d.risk_level === 'HIGH' ? '#ff4d6a' : d.risk_level === 'MODERATE' ? '#ffb020' : '#3b9eff';
        return (
          <div key={i} className="disease-card">
            <div className="disease-score" style={{ color: dc }}>{d.risk_score}%</div>
            <div className="disease-info">
              <div className="disease-name">{d.disease_turkish}</div>
              <div className="disease-meta">
                Gen: <span style={{ cursor: 'pointer', color: '#3b9eff', textDecoration: 'underline' }} onClick={() => setPubmedQuery(d.gene)} title="PubMed Ara">{d.gene}</span> · OMIM: {d.omim_id} · {d.variant_count} varyant · {d.significance}
              </div>
              <div className="disease-bar"><div className="disease-bar-fill" style={{ width: `${d.risk_score}%`, background: dc }} /></div>
            </div>
          </div>
        );
      })}

      {pred.recommendations && (
        <div className="panel" style={{ marginTop: 16 }}>
          <div className="panel-header">
            <div className="panel-dot" style={{ background: '#00e5a0' }} />
            <div className="panel-title">Klinik Öneriler</div>
          </div>
          <div className="panel-body">
            {pred.recommendations.map((r, i) => (
              <div key={i} style={{ padding: '6px 0', fontSize: 12, display: 'flex', gap: 8, borderBottom: i < pred.recommendations.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <span style={{ color: '#00e5a0' }}>›</span> {r}
              </div>
            ))}
          </div>
          <div className="panel-footer" style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>
            Model: {pred.model_info?.name} · Doğruluk: {pred.model_info?.accuracy}<br />
            ⚠ {pred.model_info?.note}
          </div>
        </div>
      )}
    </>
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
