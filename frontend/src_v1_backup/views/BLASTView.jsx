import { useState } from 'react';
import { searchBLAST } from '../api';

const SAMPLE_DB = [
  'ACGTACGTACGTACGTACGTACGT',
  'TGCATGCATGCATGCATGCATGCA',
  'ACGTACGTAAAACGTACGTACGT',
  'GATTACAGATTACAGATTACAGAT',
  'ACGTACGTTTTACGTACGTACGT',
];

export default function BLASTView() {
  const [query, setQuery] = useState('ACGTACGT');
  const [dbText, setDbText] = useState(SAMPLE_DB.join('\n'));
  const [wordSize, setWordSize] = useState(3);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const run = async () => {
    setLoading(true); setError(null);
    try {
      const database = dbText.split('\n').map(s => s.trim()).filter(Boolean);
      const res = await searchBLAST({ query: query.toUpperCase(), database, word_size: wordSize });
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
              <div className="panel-dot" style={{ background: '#ffb020' }} />
              <div className="panel-title">BLAST Arama</div>
              <div className="panel-subtitle">Seed & Extend</div>
            </div>
            <div className="panel-body">
              <div className="field">
                <div className="field-label">Sorgu Dizisi</div>
                <input className="field-input" value={query} onChange={e => setQuery(e.target.value.toUpperCase())} placeholder="ACGTACGT..." />
              </div>
              <div className="field">
                <div className="field-label">Veritabanı (her satır bir dizi)</div>
                <textarea className="field-input" rows={6} value={dbText} onChange={e => setDbText(e.target.value.toUpperCase())}
                  style={{ resize: 'vertical', letterSpacing: 1.5 }} />
              </div>
              <div className="field">
                <div className="field-label">Seed Boyutu (Word Size)</div>
                <input className="field-input field-input-sm" type="number" min={2} max={11} value={wordSize} onChange={e => setWordSize(+e.target.value)} />
              </div>
              <button className={`btn btn-primary btn-block ${loading ? 'btn-loading' : ''}`} onClick={run} disabled={loading}>
                {loading ? <><span className="spinner" /> Aranıyor...</> : '🔍 BLAST Araması Başlat'}
              </button>
              {error && <div style={{ marginTop: 8, fontSize: 11, color: '#ff4d6a', fontFamily: 'var(--mono)' }}>⚠ {error}</div>}
            </div>
          </div>
        </div>

        <div>
          {result ? (
            <>
              <div className="grid-3" style={{ marginBottom: 16 }}>
                <div className="metric"><div className="metric-value" style={{ color: '#ffb020' }}>{result.total_seeds}</div><div className="metric-label">Seed Sayısı</div></div>
                <div className="metric"><div className="metric-value" style={{ color: '#3b9eff' }}>{result.total_hits}</div><div className="metric-label">Hit Sayısı</div></div>
                <div className="metric"><div className="metric-value" style={{ color: '#00e5a0' }}>{result.results_count}</div><div className="metric-label">Sonuç</div></div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div className="panel-dot" style={{ background: '#00e5a0' }} />
                  <div className="panel-title">Pipeline Adımları</div>
                </div>
                <div className="panel-body">
                  {(result.pipeline_steps || []).map((s, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none', alignItems: 'center' }}>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: '#00e5a0', width: 18 }}>0{s.step}</span>
                      <span style={{ fontSize: 12, fontWeight: 500, width: 90 }}>{s.name}</span>
                      <span style={{ fontSize: 11, color: 'var(--text2)' }}>{s.description}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div className="panel-dot" style={{ background: '#ffb020' }} />
                  <div className="panel-title">Eşleşme Sonuçları</div>
                  <div className="panel-subtitle">{result.results?.length || 0} sonuç</div>
                </div>
                <div className="panel-body">
                  {(result.results || []).length === 0 ? (
                    <div className="empty"><div className="empty-text">Eşleşme bulunamadı</div></div>
                  ) : (result.results || []).map((r, i) => (
                    <div key={i} className="disease-card" style={{ marginBottom: 6 }}>
                      <div className="disease-score" style={{ color: '#00e5a0' }}>{r.score}</div>
                      <div className="disease-info">
                        <div className="disease-name">{r.db_name}</div>
                        <div className="disease-meta">
                          Identity: {r.identity_percent}% · Q[{r.query_start}:{r.query_end}] → T[{r.target_start}:{r.target_end}] · {r.length}bp
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="panel"><div className="panel-body">
              <div className="empty"><div className="empty-icon">🔍</div><div className="empty-text">Arama sonuçları burada görünecek</div></div>
            </div></div>
          )}
        </div>
      </div>
    </>
  );
}
