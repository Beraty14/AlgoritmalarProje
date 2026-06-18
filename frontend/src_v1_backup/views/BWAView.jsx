import { useState } from 'react';
import { alignBWA } from '../api';

const SAMPLE_REF = 'ACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGTACGT';

export default function BWAView() {
  const [reference, setReference] = useState(SAMPLE_REF);
  const [query, setQuery] = useState('');
  const [numReads, setNumReads] = useState(5);
  const [readLen, setReadLen] = useState(20);
  const [seedLen, setSeedLen] = useState(6);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const run = async () => {
    setLoading(true); setError(null);
    try {
      const body = { reference: reference.toUpperCase(), num_reads: numReads, read_length: readLen, seed_len: seedLen };
      if (query.trim()) body.query = query.toUpperCase();
      const res = await alignBWA(body);
      setResult(res);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <>
      <div className="grid-2" style={{ gap: 20 }}>
        <div>
          <div className="panel">
            <div className="panel-header">
              <div className="panel-dot" style={{ background: '#3b9eff' }} />
              <div className="panel-title">BWA-MEM Simülasyonu</div>
              <div className="panel-subtitle">BWT + Suffix Array</div>
            </div>
            <div className="panel-body">
              <div className="field">
                <div className="field-label">Referans Genom</div>
                <textarea className="field-input" rows={3} value={reference}
                  onChange={e => setReference(e.target.value.toUpperCase())}
                  style={{ resize: 'vertical', letterSpacing: 1.5 }} />
              </div>
              <div className="field">
                <div className="field-label">Sorgu (boş = otomatik read üret)</div>
                <input className="field-input" value={query} onChange={e => setQuery(e.target.value.toUpperCase())} placeholder="Boş bırakırsan rastgele read üretilir..." />
              </div>
              <div className="grid-3">
                <div className="field">
                  <div className="field-label">Read Sayısı</div>
                  <input className="field-input field-input-sm" type="number" min={1} max={20} value={numReads} onChange={e => setNumReads(+e.target.value)} />
                </div>
                <div className="field">
                  <div className="field-label">Read Uzunluğu</div>
                  <input className="field-input field-input-sm" type="number" min={10} max={50} value={readLen} onChange={e => setReadLen(+e.target.value)} />
                </div>
                <div className="field">
                  <div className="field-label">Seed Boyutu</div>
                  <input className="field-input field-input-sm" type="number" min={3} max={15} value={seedLen} onChange={e => setSeedLen(+e.target.value)} />
                </div>
              </div>
              <button className={`btn btn-primary btn-block ${loading ? 'btn-loading' : ''}`} onClick={run} disabled={loading}>
                {loading ? <><span className="spinner" /> Çalışıyor...</> : '📊 BWA-MEM Çalıştır'}
              </button>
              {error && <div style={{ marginTop: 8, fontSize: 11, color: '#ff4d6a', fontFamily: 'var(--mono)' }}>⚠ {error}</div>}
            </div>
          </div>
        </div>

        <div>
          {result ? (
            <>
              <div className="grid-3" style={{ marginBottom: 16 }}>
                <div className="metric"><div className="metric-value" style={{ color: '#3b9eff' }}>{result.total_reads}</div><div className="metric-label">Toplam Read</div></div>
                <div className="metric"><div className="metric-value" style={{ color: '#00e5a0' }}>{result.mapped_reads}</div><div className="metric-label">Mapped</div></div>
                <div className="metric"><div className="metric-value" style={{ color: '#8b5cf6' }}>{result.mapping_rate}%</div><div className="metric-label">Mapping Rate</div></div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div className="panel-dot" style={{ background: '#8b5cf6' }} />
                  <div className="panel-title">BWT & Pipeline</div>
                </div>
                <div className="panel-body">
                  <div className="field-label">Burrows-Wheeler Transform</div>
                  <div className="code-output" style={{ maxHeight: 60, fontSize: 10, marginBottom: 12 }}>{result.bwt_preview}</div>
                  {(result.pipeline_steps || []).map((s, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, padding: '7px 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none', fontSize: 11 }}>
                      <span style={{ fontFamily: 'var(--mono)', color: '#00e5a0', width: 18 }}>0{s.step}</span>
                      <span style={{ fontWeight: 500, width: 80 }}>{s.name}</span>
                      <span style={{ color: 'var(--text2)' }}>{s.description}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div className="panel-dot" style={{ background: '#3b9eff' }} />
                  <div className="panel-title">SAM Kayıtları</div>
                  <div className="panel-subtitle">{result.sam_records?.length || 0} kayıt</div>
                </div>
                <div className="panel-body">
                  <div className="code-output" style={{ fontSize: 9 }}>
                    {result.sam_header}{'\n'}{(result.sam_records || []).join('\n')}
                  </div>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div className="panel-dot" style={{ background: '#00e5a0' }} />
                  <div className="panel-title">Read Hizalamaları</div>
                </div>
                <div className="panel-body">
                  {(result.alignment_results || []).map((ar, i) => {
                    const best = ar.best_alignment;
                    return (
                      <div key={i} className="disease-card" style={{ marginBottom: 6, borderColor: ar.mapped ? 'rgba(0,229,160,0.15)' : 'rgba(255,77,106,0.15)' }}>
                        <div className="disease-score" style={{ color: ar.mapped ? '#00e5a0' : '#ff4d6a', fontSize: 14 }}>
                          {ar.mapped ? best?.mapq || 0 : '✗'}
                        </div>
                        <div className="disease-info">
                          <div className="disease-name">{ar.read?.name}</div>
                          <div className="disease-meta">
                            {ar.mapped
                              ? `Pos: ${best.ref_start}-${best.ref_end} · MAPQ: ${best.mapq} · CIGAR: ${best.cigar} · Identity: ${best.identity_percent}%`
                              : 'Hizalanamadı'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="panel"><div className="panel-body">
              <div className="empty"><div className="empty-icon">📊</div><div className="empty-text">BWA-MEM sonuçları burada görünecek</div></div>
            </div></div>
          )}
        </div>
      </div>
    </>
  );
}
